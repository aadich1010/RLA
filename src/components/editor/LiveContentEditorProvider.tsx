"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Check,
  ExternalLink,
  Eye,
  ListChecks,
  Loader2,
  LogOut,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import {
  deleteSiteContentOverrideAction,
  memberLogoutAction,
  resetPageContentOverridesAction,
  saveSiteContentOverrideAction,
} from "@/actions/member";
import type { SiteContentOverrideRow } from "@/types";
import {
  applyOverridesToDom,
  EDITOR_UI_ATTR,
  findEditableTargetFromEvent,
  formatTargetLabel,
  getEditableTargetRect,
  normalizePathname,
  writeEditableTargetValue,
  type EditableTarget,
} from "./dom-content-engine";

export interface EditorProfile {
  email: string;
  fullName: string;
  role: string;
}

interface LiveContentEditorContextValue {
  isAuthenticatedEditor: boolean;
  editor: EditorProfile | null;
  isEditMode: boolean;
  setIsEditMode: (next: boolean) => void;
  overrides: SiteContentOverrideRow[];
  logoutEditor: () => Promise<void>;
}

const LiveContentEditorContext = createContext<LiveContentEditorContextValue>({
  isAuthenticatedEditor: false,
  editor: null,
  isEditMode: false,
  setIsEditMode: () => {},
  overrides: [],
  logoutEditor: async () => {},
});

export function useLiveContentEditor() {
  return useContext(LiveContentEditorContext);
}

const QUICK_NAV_PAGES = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Practice Areas", href: "/services" },
  { label: "Previous Cases", href: "/cases" },
  { label: "Legal Insights", href: "/videos" },
  { label: "Case Tracking", href: "/track-case" },
  { label: "Contact", href: "/contact" },
] as const;

interface HighlightBox {
  top: number;
  left: number;
  width: number;
  height: number;
  label: string;
}

interface LiveContentEditorProviderProps {
  initialOverrides: SiteContentOverrideRow[];
  children: ReactNode;
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function LiveContentEditorProvider({
  initialOverrides,
  children,
}: LiveContentEditorProviderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const normalizedPath = normalizePathname(pathname);

  const [overrides, setOverrides] =
    useState<SiteContentOverrideRow[]>(initialOverrides);
  const [editor, setEditor] = useState<EditorProfile | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);

  const [hoverBox, setHoverBox] = useState<HighlightBox | null>(null);
  const [activeTarget, setActiveTarget] = useState<EditableTarget | null>(null);
  const [activeRect, setActiveRect] = useState<HighlightBox | null>(null);
  const [draftText, setDraftText] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmResetPage, setConfirmResetPage] = useState(false);
  const [isResettingPage, setIsResettingPage] = useState(false);

  const activeTargetRef = useRef<EditableTarget | null>(null);
  const isApplyingRef = useRef(false);
  const hasInitializedEditorRef = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const overridesRef = useRef<SiteContentOverrideRow[]>(overrides);

  useEffect(() => {
    overridesRef.current = overrides;
  }, [overrides]);

  useEffect(() => {
    activeTargetRef.current = activeTarget;
  }, [activeTarget]);

  // 1. Check active Member Editor session via no-store endpoint (keeps public ISR fast)
  useEffect(() => {
    let cancelled = false;

    async function checkSession() {
      try {
        const res = await fetch("/api/member/session", {
          cache: "no-store",
          credentials: "same-origin",
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          active?: boolean;
          editor?: EditorProfile | null;
          overrides?: SiteContentOverrideRow[] | null;
        };
        if (cancelled) return;
        if (data.active && data.editor) {
          setEditor(data.editor);
          if (!hasInitializedEditorRef.current) {
            hasInitializedEditorRef.current = true;
            setIsEditMode(true);
          }
          if (Array.isArray(data.overrides)) {
            setOverrides(data.overrides);
          }
        } else {
          hasInitializedEditorRef.current = false;
          setEditor(null);
          setIsEditMode(false);
        }
      } catch {
        // Ignore transient network errors for non-editor visitors
      }
    }

    void checkSession();
    return () => {
      cancelled = true;
    };
  }, [normalizedPath]);

  // 2. Apply saved overrides to DOM immediately on paint & on route/override changes
  const runDomApply = useCallback(() => {
    if (isApplyingRef.current) return;
    isApplyingRef.current = true;
    try {
      const currentActive = activeTargetRef.current;
      // Do not clobber the element currently being live-typed by the editor
      const filteredOverrides = currentActive
        ? overridesRef.current.filter(
            (row) =>
              !(
                row.page_path === currentActive.pagePath &&
                row.block_key === currentActive.blockKey
              )
          )
        : overridesRef.current;

      applyOverridesToDom(filteredOverrides, normalizedPath);
    } finally {
      isApplyingRef.current = false;
    }
  }, [normalizedPath]);

  useIsomorphicLayoutEffect(() => {
    runDomApply();
  }, [overrides, normalizedPath, runDomApply]);

  // 3. Re-apply overrides whenever dynamic DOM content mounts (dropdowns, modals, search results)
  useEffect(() => {
    if (typeof document === "undefined" || !document.body) return;
    if (overrides.length === 0) return;

    let rafId: number | null = null;
    const observer = new MutationObserver(() => {
      if (isApplyingRef.current) return;
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        runDomApply();
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [overrides.length, runDomApply]);

  // 4. Close active popover cleanly when navigating to another page
  const revertAndCloseEditor = useCallback(() => {
    const current = activeTargetRef.current;
    if (current) {
      const saved = overridesRef.current.find(
        (row) =>
          row.page_path === current.pagePath &&
          row.block_key === current.blockKey
      );
      writeEditableTargetValue(
        current,
        saved ? saved.edited_text : current.originalText
      );
    }
    setActiveTarget(null);
    setActiveRect(null);
    setDraftText("");
  }, []);

  // 5. Interactive hover & click capture when Member Live Edit Mode is active
  useEffect(() => {
    if (!editor || !isEditMode) {
      document.documentElement.removeAttribute("data-rla-live-edit");
      return;
    }

    document.documentElement.setAttribute("data-rla-live-edit", "true");

    const handleMouseMove = (event: MouseEvent) => {
      if (activeTargetRef.current) return;
      const target = findEditableTargetFromEvent(
        event.target,
        event.clientX,
        event.clientY,
        normalizedPath
      );

      if (!target) {
        setHoverBox(null);
        return;
      }

      const rect = getEditableTargetRect(target);
      if (rect.width <= 0 || rect.height <= 0) {
        setHoverBox(null);
        return;
      }

      setHoverBox({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        label: formatTargetLabel(target),
      });
    };

    const handleMouseLeave = () => {
      setHoverBox(null);
    };

    const handleClickCapture = (event: MouseEvent) => {
      // Allow Ctrl/Cmd+Click to bypass editor if desired
      if (event.ctrlKey || event.metaKey) return;

      const target = findEditableTargetFromEvent(
        event.target,
        event.clientX,
        event.clientY,
        normalizedPath
      );

      if (!target) return;

      event.preventDefault();
      event.stopPropagation();

      // If another block was open, revert its unsaved preview first
      if (activeTargetRef.current) {
        const prev = activeTargetRef.current;
        const prevSaved = overridesRef.current.find(
          (row) =>
            row.page_path === prev.pagePath && row.block_key === prev.blockKey
        );
        writeEditableTargetValue(
          prev,
          prevSaved ? prevSaved.edited_text : prev.originalText
        );
      }

      const rect = getEditableTargetRect(target);
      const existingOverride = overridesRef.current.find(
        (row) =>
          row.page_path === target.pagePath &&
          row.block_key === target.blockKey
      );
      const initialValue = existingOverride
        ? existingOverride.edited_text
        : target.currentText || target.originalText;

      setHoverBox(null);
      setActiveTarget(target);
      setActiveRect({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        label: formatTargetLabel(target),
      });
      setDraftText(initialValue);
      setDrawerOpen(false);
    };

    const handleScrollOrResize = () => {
      setHoverBox(null);
      const current = activeTargetRef.current;
      if (current && current.element.isConnected) {
        const rect = getEditableTargetRect(current);
        setActiveRect({
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          label: formatTargetLabel(current),
        });
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && activeTargetRef.current) {
        event.preventDefault();
        revertAndCloseEditor();
      }
    };

    document.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);
    document.addEventListener("click", handleClickCapture, true);
    window.addEventListener("scroll", handleScrollOrResize, { passive: true });
    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.documentElement.removeAttribute("data-rla-live-edit");
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
      document.removeEventListener("click", handleClickCapture, true);
      window.removeEventListener("scroll", handleScrollOrResize);
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [editor, isEditMode, normalizedPath, revertAndCloseEditor]);

  // Focus & select text when the inline editor opens
  useEffect(() => {
    if (activeTarget && textareaRef.current) {
      textareaRef.current.focus();
      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [activeTarget]);

  const handleDraftChange = (nextVal: string) => {
    setDraftText(nextVal);
    if (activeTarget) {
      writeEditableTargetValue(activeTarget, nextVal);
    }
  };

  const handleSaveEdit = async () => {
    if (!activeTarget || isSaving) return;

    setIsSaving(true);
    try {
      const result = await saveSiteContentOverrideAction({
        pagePath: activeTarget.pagePath,
        blockKey: activeTarget.blockKey,
        tagName: activeTarget.tagName,
        originalText: activeTarget.originalText,
        editedText: draftText,
      });

      if (!result.success) {
        toast.error(result.error || "Unable to save text change.");
        return;
      }

      if (result.data?.deleted) {
        setOverrides((prev) =>
          prev.filter(
            (row) =>
              !(
                row.page_path === activeTarget.pagePath &&
                row.block_key === activeTarget.blockKey
              )
          )
        );
        writeEditableTargetValue(activeTarget, activeTarget.originalText);
        toast.success("Restored to original text.");
      } else if (result.data?.override) {
        const savedRow = result.data.override;
        setOverrides((prev) => {
          const rest = prev.filter(
            (row) =>
              !(
                row.page_path === savedRow.page_path &&
                row.block_key === savedRow.block_key
              )
          );
          return [savedRow, ...rest];
        });
        writeEditableTargetValue(activeTarget, savedRow.edited_text);
        toast.success("Content saved & published live.");
      }

      setActiveTarget(null);
      setActiveRect(null);
      setDraftText("");
    } catch {
      toast.error("Network error while saving content.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetActiveBlock = async () => {
    if (!activeTarget || isSaving) return;

    setIsSaving(true);
    try {
      const result = await deleteSiteContentOverrideAction({
        pagePath: activeTarget.pagePath,
        blockKey: activeTarget.blockKey,
      });

      if (!result.success) {
        toast.error(result.error || "Unable to reset this text.");
        return;
      }

      setOverrides((prev) =>
        prev.filter(
          (row) =>
            !(
              row.page_path === activeTarget.pagePath &&
              row.block_key === activeTarget.blockKey
            )
        )
      );
      writeEditableTargetValue(activeTarget, activeTarget.originalText);
      setActiveTarget(null);
      setActiveRect(null);
      setDraftText("");
      toast.success("Text reset to default.");
    } catch {
      toast.error("Network error while resetting text.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteOverrideFromDrawer = async (row: SiteContentOverrideRow) => {
    const result = await deleteSiteContentOverrideAction({
      pagePath: row.page_path,
      blockKey: row.block_key,
    });
    if (!result.success) {
      toast.error(result.error || "Unable to reset item.");
      return;
    }
    setOverrides((prev) =>
      prev.filter(
        (item) =>
          !(
            item.page_path === row.page_path &&
            item.block_key === row.block_key
          )
      )
    );
    toast.success("Default text restored.");
  };

  const handleResetCurrentPage = async () => {
    if (isResettingPage) return;
    setIsResettingPage(true);
    try {
      const result = await resetPageContentOverridesAction(normalizedPath);
      if (!result.success) {
        toast.error(result.error || "Unable to reset page.");
        return;
      }
      setOverrides((prev) =>
        prev.filter((row) => row.page_path !== normalizedPath)
      );
      setConfirmResetPage(false);
      toast.success("All edits on this page have been reset to default.");
    } finally {
      setIsResettingPage(false);
    }
  };

  const logoutEditor = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      revertAndCloseEditor();
      await memberLogoutAction();
      hasInitializedEditorRef.current = false;
      setEditor(null);
      setIsEditMode(false);
      setDrawerOpen(false);
      setHoverBox(null);
      toast.success("Signed out of Live Website Editor.");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, revertAndCloseEditor, router]);

  const handleToggleEditMode = useCallback(
    (next: boolean) => {
      if (!next) {
        revertAndCloseEditor();
        setHoverBox(null);
      }
      setIsEditMode(next);
    },
    [revertAndCloseEditor]
  );

  const pageAndGlobalOverrides = useMemo(
    () =>
      overrides.filter(
        (row) =>
          row.page_path === normalizedPath || row.page_path === "__global__"
      ),
    [overrides, normalizedPath]
  );

  const currentPageOnlyCount = useMemo(
    () => overrides.filter((row) => row.page_path === normalizedPath).length,
    [overrides, normalizedPath]
  );

  const activeHasSavedOverride = useMemo(() => {
    if (!activeTarget) return false;
    return overrides.some(
      (row) =>
        row.page_path === activeTarget.pagePath &&
        row.block_key === activeTarget.blockKey
    );
  }, [activeTarget, overrides]);

  // Smart viewport clamping for the anchored inline editor popover
  const popoverStyle = useMemo(() => {
    if (!activeRect || typeof window === "undefined") return undefined;
    const popoverWidth = Math.min(440, window.innerWidth - 24);
    const estimatedHeight = 250;
    const spaceBelow = window.innerHeight - (activeRect.top + activeRect.height);
    const openAbove =
      spaceBelow < estimatedHeight && activeRect.top > estimatedHeight;

    const rawTop = openAbove
      ? Math.max(12, activeRect.top - estimatedHeight - 10)
      : Math.min(
          window.innerHeight - estimatedHeight - 76,
          activeRect.top + activeRect.height + 10
        );
    const clampedTop = Math.max(12, rawTop);
    const clampedLeft = Math.max(
      12,
      Math.min(activeRect.left, window.innerWidth - popoverWidth - 12)
    );

    return {
      top: `${clampedTop}px`,
      left: `${clampedLeft}px`,
      width: `${popoverWidth}px`,
    };
  }, [activeRect]);

  const contextValue = useMemo<LiveContentEditorContextValue>(
    () => ({
      isAuthenticatedEditor: Boolean(editor),
      editor,
      isEditMode,
      setIsEditMode: handleToggleEditMode,
      overrides,
      logoutEditor,
    }),
    [editor, isEditMode, handleToggleEditMode, overrides, logoutEditor]
  );

  return (
    <LiveContentEditorContext.Provider value={contextValue}>
      {children}

      {/* Hover Highlight Box (Visible only when Edit Mode ON) */}
      {editor && isEditMode && hoverBox && !activeTarget && (
        <div
          {...{ [EDITOR_UI_ATTR]: "true" }}
          aria-hidden="true"
          className="pointer-events-none fixed z-[65] rounded-sm border-2 border-dashed border-champagne bg-champagne/10 transition-all duration-75"
          style={{
            top: `${Math.max(0, hoverBox.top - 3)}px`,
            left: `${Math.max(0, hoverBox.left - 4)}px`,
            width: `${hoverBox.width + 8}px`,
            height: `${hoverBox.height + 6}px`,
          }}
        >
          <span className="absolute -top-6 left-0 inline-flex items-center gap-1 whitespace-nowrap rounded-sm border border-champagne/60 bg-midnight px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-champagne shadow-md">
            <Pencil className="h-2.5 w-2.5" />
            {hoverBox.label} &bull; Click to edit
          </span>
        </div>
      )}

      {/* Selected Element Highlight Ring */}
      {editor && isEditMode && activeTarget && activeRect && (
        <div
          {...{ [EDITOR_UI_ATTR]: "true" }}
          aria-hidden="true"
          className="pointer-events-none fixed z-[65] rounded-sm border-2 border-champagne bg-champagne/15 shadow-[0_0_0_4px_rgba(197,160,89,0.2)]"
          style={{
            top: `${Math.max(0, activeRect.top - 3)}px`,
            left: `${Math.max(0, activeRect.left - 4)}px`,
            width: `${activeRect.width + 8}px`,
            height: `${activeRect.height + 6}px`,
          }}
        />
      )}

      {/* Anchored Live WYSIWYG Text Editor Popover */}
      {editor && isEditMode && activeTarget && popoverStyle && (
        <div
          {...{ [EDITOR_UI_ATTR]: "true" }}
          role="dialog"
          aria-label="Edit Website Content"
          style={popoverStyle}
          className="fixed z-[80] overflow-hidden rounded-sm border border-champagne/60 border-t-2 border-t-champagne bg-midnight text-ivory shadow-[0_24px_60px_-12px_rgba(4,9,24,0.95)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-navy/80 px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-sm bg-champagne/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-champagne">
                <Pencil className="h-3 w-3" />
                {formatTargetLabel(activeTarget)}
              </span>
              <span className="truncate text-[10px] uppercase tracking-[0.12em] text-ivory/55">
                {activeTarget.pagePath === "__global__"
                  ? "Global (All Pages)"
                  : activeTarget.pagePath}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {activeTarget.href &&
                !activeTarget.href.startsWith("mailto:") &&
                !activeTarget.href.startsWith("tel:") && (
                  <button
                    type="button"
                    onClick={() => {
                      const dest = activeTarget.href!;
                      revertAndCloseEditor();
                      if (dest.startsWith("http")) {
                        window.open(dest, "_blank", "noopener,noreferrer");
                      } else {
                        router.push(dest);
                      }
                    }}
                    title={`Open link: ${activeTarget.href}`}
                    className="inline-flex items-center gap-1 rounded-sm border border-white/15 px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-ivory/80 transition-colors hover:border-champagne hover:text-champagne hover:!shadow-none"
                  >
                    <span>Open</span>
                    <ExternalLink className="h-2.5 w-2.5" />
                  </button>
                )}
              <button
                type="button"
                onClick={revertAndCloseEditor}
                aria-label="Close editor"
                className="rounded-sm p-1 text-ivory/65 transition-colors hover:bg-white/10 hover:text-ivory hover:!shadow-none"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="p-3.5">
            <textarea
              ref={textareaRef}
              value={draftText}
              onChange={(event) => handleDraftChange(event.target.value)}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                  event.preventDefault();
                  void handleSaveEdit();
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  revertAndCloseEditor();
                }
              }}
              rows={draftText.length > 90 ? 4 : 2}
              placeholder="Type your updated text here..."
              className="block w-full resize-y rounded-sm border border-champagne/40 bg-navy px-3 py-2.5 text-sm leading-relaxed text-ivory placeholder:text-ivory/40 focus:border-champagne focus:outline-none focus:ring-2 focus:ring-champagne/30"
            />

            <div className="mt-2 flex items-center justify-between text-[10px] text-ivory/50">
              <span>Live preview updates as you type</span>
              <span>Ctrl + Enter to save &bull; Esc to cancel</span>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
              <div>
                {activeHasSavedOverride && (
                  <button
                    type="button"
                    onClick={() => void handleResetActiveBlock()}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-red-400/35 px-2.5 py-1.5 text-[11px] font-medium text-red-300 transition-colors hover:border-red-400 hover:bg-red-950/50 hover:!shadow-none disabled:opacity-50"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset Default
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={revertAndCloseEditor}
                  disabled={isSaving}
                  className="rounded-sm border border-white/20 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-ivory/80 transition-colors hover:border-white/40 hover:text-ivory hover:!shadow-none disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveEdit()}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 rounded-sm bg-champagne px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-midnight transition-colors hover:bg-imperial hover:!shadow-none disabled:opacity-60"
                >
                  {isSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  {isSaving ? "Saving..." : "Save & Publish"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-up Saved Edits Manager Drawer */}
      {editor && drawerOpen && (
        <div
          {...{ [EDITOR_UI_ATTR]: "true" }}
          className="fixed bottom-20 left-1/2 z-[75] w-[calc(100vw-24px)] max-w-lg -translate-x-1/2 overflow-hidden rounded-sm border border-champagne/45 bg-midnight text-ivory shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/10 bg-navy px-4 py-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-champagne">
                Published Inline Edits
              </p>
              <p className="text-xs text-ivory/75">
                {pageAndGlobalOverrides.length} active override
                {pageAndGlobalOverrides.length === 1 ? "" : "s"} on{" "}
                <span className="font-semibold text-ivory">{normalizedPath}</span>{" "}
                &amp; global header/footer
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                setConfirmResetPage(false);
              }}
              aria-label="Close edits drawer"
              className="rounded-sm p-1.5 text-ivory/70 hover:bg-white/10 hover:text-ivory hover:!shadow-none"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-72 divide-y divide-white/10 overflow-y-auto px-4">
            {pageAndGlobalOverrides.length === 0 ? (
              <p className="py-6 text-center text-xs text-ivory/60">
                No edits saved on this page yet. Click any heading, paragraph,
                card, button, or text box to edit it live.
              </p>
            ) : (
              pageAndGlobalOverrides.map((row) => (
                <div
                  key={`${row.page_path}::${row.block_key}`}
                  className="flex items-start justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-champagne">
                      <span>{row.tag_name}</span>
                      <span className="text-ivory/35">&bull;</span>
                      <span className="text-ivory/55">
                        {row.page_path === "__global__"
                          ? "Global"
                          : row.page_path}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs font-medium text-ivory">
                      {row.edited_text}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-ivory/45 line-through">
                      {row.original_text}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteOverrideFromDrawer(row)}
                    title="Reset to default text"
                    className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-white/15 px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-ivory/75 transition-colors hover:border-red-400 hover:text-red-300 hover:!shadow-none"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </div>
              ))
            )}
          </div>

          {currentPageOnlyCount > 0 && (
            <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-navy/70 px-4 py-2.5">
              {confirmResetPage ? (
                <>
                  <span className="text-[11px] text-amber-300">
                    Reset all {currentPageOnlyCount} edits on {normalizedPath}?
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmResetPage(false)}
                      className="rounded-sm border border-white/20 px-2.5 py-1 text-[10px] uppercase tracking-wider text-ivory/80 hover:!shadow-none"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleResetCurrentPage()}
                      disabled={isResettingPage}
                      className="inline-flex items-center gap-1 rounded-sm bg-red-700 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white hover:bg-red-600 hover:!shadow-none disabled:opacity-50"
                    >
                      {isResettingPage ? "Resetting..." : "Confirm Reset"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span className="text-[11px] text-ivory/60">
                    All saved changes are immediately visible to all visitors.
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmResetPage(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-red-300 hover:text-red-200 hover:!shadow-none"
                  >
                    <Trash2 className="h-3 w-3" />
                    Reset Page
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Floating Bottom Member Live Editor Toolbar */}
      {editor && (
        <div
          {...{ [EDITOR_UI_ATTR]: "true" }}
          role="region"
          aria-label="Member Live Website Editor Controls"
          className="fixed bottom-4 left-1/2 z-[70] flex max-w-[calc(100vw-20px)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-sm border border-champagne/50 bg-midnight/95 px-3 py-2 text-ivory shadow-[0_18px_45px_-12px_rgba(4,9,24,0.9)] backdrop-blur-md sm:flex-nowrap sm:gap-2.5 sm:px-4"
        >
          {/* Status Indicator */}
          <div className="flex items-center gap-2 pr-1">
            <span
              className={`h-2 w-2 rounded-full ${
                isEditMode
                  ? "animate-pulse bg-emerald-400"
                  : "bg-champagne/60"
              }`}
              aria-hidden="true"
            />
            <div className="leading-tight">
              <span className="block whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.14em] text-champagne">
                {isEditMode ? "Live Edit Mode" : "Preview Mode"}
              </span>
              <span className="hidden max-w-[140px] truncate text-[10px] text-ivory/65 md:block">
                {editor.fullName || editor.email}
              </span>
            </div>
          </div>

          <span
            aria-hidden="true"
            className="hidden h-6 w-px bg-white/15 sm:block"
          />

          {/* Edit / Preview Mode Toggle */}
          <button
            type="button"
            onClick={() => handleToggleEditMode(!isEditMode)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors hover:!shadow-none ${
              isEditMode
                ? "bg-champagne text-midnight hover:bg-imperial"
                : "border border-champagne/50 bg-navy text-champagne hover:bg-champagne/15"
            }`}
          >
            {isEditMode ? (
              <>
                <Pencil className="h-3 w-3" />
                Editing ON
              </>
            ) : (
              <>
                <Eye className="h-3 w-3" />
                Preview
              </>
            )}
          </button>

          {/* Quick Page Switcher */}
          <select
            aria-label="Jump to website page"
            value={
              QUICK_NAV_PAGES.some((p) => p.href === normalizedPath)
                ? normalizedPath
                : ""
            }
            onChange={(event) => {
              const targetHref = event.target.value;
              if (targetHref) {
                revertAndCloseEditor();
                router.push(targetHref);
              }
            }}
            className="rounded-sm border border-white/20 bg-navy px-2 py-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-ivory focus:border-champagne focus:outline-none"
          >
            {!QUICK_NAV_PAGES.some((p) => p.href === normalizedPath) && (
              <option value="">{normalizedPath}</option>
            )}
            {QUICK_NAV_PAGES.map((page) => (
              <option key={page.href} value={page.href}>
                Go: {page.label}
              </option>
            ))}
          </select>

          {/* Saved Edits Count & Drawer */}
          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors hover:!shadow-none ${
              drawerOpen
                ? "border-champagne bg-champagne/20 text-champagne"
                : "border-white/20 bg-navy/80 text-ivory/85 hover:border-champagne/60 hover:text-champagne"
            }`}
          >
            <ListChecks className="h-3.5 w-3.5 text-champagne" />
            <span>Edits ({pageAndGlobalOverrides.length})</span>
          </button>

          {/* Exit / Sign Out */}
          <button
            type="button"
            onClick={() => void logoutEditor()}
            disabled={isLoggingOut}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-sm border border-red-400/35 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-red-300 transition-colors hover:border-red-400 hover:bg-red-950/60 hover:!shadow-none disabled:opacity-50"
          >
            <LogOut className="h-3 w-3" />
            <span>{isLoggingOut ? "Exiting..." : "Sign Out"}</span>
          </button>
        </div>
      )}
    </LiveContentEditorContext.Provider>
  );
}

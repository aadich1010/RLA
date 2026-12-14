import type { SiteContentOverrideRow } from "@/types";

export const EDITOR_UI_ATTR = "data-rla-editor-ui";

export type EditableTargetKind = "text" | "placeholder";

export interface EditableTarget {
  kind: EditableTargetKind;
  pagePath: string;
  blockKey: string;
  tagName: string;
  element: HTMLElement;
  textNode?: Text;
  originalText: string;
  currentText: string;
  href?: string | null;
}

const textOriginalRawMap = new WeakMap<Text, string>();
const placeholderOriginalMap = new WeakMap<
  HTMLInputElement | HTMLTextAreaElement,
  string
>();

const IGNORED_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "TEMPLATE",
  "SVG",
  "PATH",
  "CIRCLE",
  "RECT",
  "LINE",
  "POLYGON",
  "POLYLINE",
  "ELLIPSE",
  "IFRAME",
  "HEAD",
  "META",
  "LINK",
  "TITLE",
  "BR",
  "HR",
  "IMG",
  "VIDEO",
  "AUDIO",
  "CANVAS",
]);

const EDITABLE_INPUT_TYPES = new Set([
  "",
  "text",
  "email",
  "tel",
  "search",
  "url",
  "number",
]);

const STATIC_ID_REGEX = /^[a-zA-Z][a-zA-Z0-9_-]{1,50}$/;

export function normalizePathname(pathname: string): string {
  const clean = pathname.split("?")[0]?.split("#")[0]?.trim() || "/";
  if (clean.length > 1 && clean.endsWith("/")) {
    return clean.slice(0, -1);
  }
  return clean;
}

export function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function isInsideEditorUi(node: Node | null): boolean {
  if (!node) return true;
  let current: Node | null =
    node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;

  while (current && current.nodeType === Node.ELEMENT_NODE) {
    const el = current as Element;
    if (
      el.getAttribute(EDITOR_UI_ATTR) === "true" ||
      el.hasAttribute("data-sonner-toaster") ||
      el.hasAttribute("data-sonner-toast")
    ) {
      return true;
    }
    current = el.parentElement;
  }
  return false;
}

function isInsideIgnoredTag(node: Node): boolean {
  let current: Element | null =
    node.nodeType === Node.ELEMENT_NODE
      ? (node as Element)
      : node.parentElement;

  while (current) {
    if (IGNORED_TAGS.has(current.tagName.toUpperCase())) {
      return true;
    }
    current = current.parentElement;
  }
  return false;
}

function isEditableFormField(
  el: Element
): el is HTMLInputElement | HTMLTextAreaElement {
  if (el instanceof HTMLTextAreaElement) {
    return !el.disabled && !el.hidden;
  }
  if (el instanceof HTMLInputElement) {
    const inputType = (el.type || "text").toLowerCase();
    return (
      EDITABLE_INPUT_TYPES.has(inputType) &&
      !el.disabled &&
      !el.hidden &&
      el.tabIndex !== -1
    );
  }
  return false;
}

function resolveScopeRoot(
  el: Element,
  pathname: string
): { pagePath: string; root: Element; rootPrefix: string } {
  const header = el.closest("header");
  if (header) {
    return { pagePath: "__global__", root: header, rootPrefix: "header" };
  }

  const footer = el.closest("footer");
  if (footer) {
    return { pagePath: "__global__", root: footer, rootPrefix: "footer" };
  }

  const mobileNav = el.closest('[role="dialog"][aria-label="Mobile Navigation"]');
  if (mobileNav) {
    return {
      pagePath: "__global__",
      root: mobileNav,
      rootPrefix: "mobile-nav",
    };
  }

  const dialog = el.closest('[role="dialog"]');
  if (dialog) {
    return { pagePath: "__global__", root: dialog, rootPrefix: "dialog" };
  }

  const main = el.closest("main");
  if (main) {
    return {
      pagePath: normalizePathname(pathname),
      root: main,
      rootPrefix: "main",
    };
  }

  return {
    pagePath: normalizePathname(pathname),
    root: document.body,
    rootPrefix: "body",
  };
}

function computeElementPath(
  el: Element,
  root: Element,
  rootPrefix: string
): string {
  const segments: string[] = [];
  let current: Element | null = el;

  while (current && current !== root && current !== document.body) {
    const tag = current.tagName.toLowerCase();
    const id = current.id?.trim();

    if (id && STATIC_ID_REGEX.test(id)) {
      segments.unshift(`${tag}#${id}`);
      break;
    }

    const parent: Element | null = current.parentElement;
    let sameTagIndex = 0;
    if (parent) {
      const siblings = parent.children;
      for (let i = 0; i < siblings.length; i += 1) {
        const sibling = siblings[i];
        if (!sibling) continue;
        if (sibling === current) break;
        if (sibling.tagName === current.tagName) {
          sameTagIndex += 1;
        }
      }
    }
    segments.unshift(`${tag}:${sameTagIndex}`);
    current = parent;
  }

  return segments.length > 0 ? `${rootPrefix}>${segments.join(">")}` : rootPrefix;
}

function getDirectMeaningfulTextNodes(el: Element): Text[] {
  const nodes: Text[] = [];
  for (let i = 0; i < el.childNodes.length; i += 1) {
    const child = el.childNodes[i];
    if (child && child.nodeType === Node.TEXT_NODE) {
      const textNode = child as Text;
      const raw = textNode.nodeValue ?? "";
      if (raw.trim().length > 0) {
        nodes.push(textNode);
      }
    }
  }
  return nodes;
}

export function ensureOriginalRecordedForText(textNode: Text): string {
  let originalRaw = textOriginalRawMap.get(textNode);
  if (originalRaw === undefined) {
    originalRaw = textNode.nodeValue ?? "";
    textOriginalRawMap.set(textNode, originalRaw);
  }
  return originalRaw;
}

export function ensureOriginalRecordedForField(
  field: HTMLInputElement | HTMLTextAreaElement
): string {
  let original = placeholderOriginalMap.get(field);
  if (original === undefined) {
    original = field.placeholder ?? "";
    placeholderOriginalMap.set(field, original);
  }
  return original;
}

export function writeEditableTargetValue(
  target: EditableTarget,
  newValue: string
): void {
  if (target.kind === "placeholder") {
    const field = target.element as HTMLInputElement | HTMLTextAreaElement;
    field.placeholder = newValue;
    return;
  }

  if (target.kind === "text" && target.textNode) {
    const originalRaw = ensureOriginalRecordedForText(target.textNode);
    const parent = target.textNode.parentElement;
    const hasInlineSiblings = Boolean(
      parent &&
        Array.from(parent.childNodes).some(
          (n) =>
            n !== target.textNode &&
            (n.nodeType === Node.ELEMENT_NODE ||
              (n.nodeType === Node.TEXT_NODE && (n.nodeValue ?? "").trim().length > 0))
        )
    );

    if (hasInlineSiblings) {
      const lead = /^\s/.test(originalRaw) ? " " : "";
      const trail = /\s$/.test(originalRaw) ? " " : "";
      target.textNode.nodeValue = `${lead}${newValue}${trail}`;
    } else {
      target.textNode.nodeValue = newValue;
    }
  }
}

export function buildEditableTargetFromTextNode(
  textNode: Text,
  pathname: string
): EditableTarget | null {
  const parent = textNode.parentElement;
  if (!parent || isInsideEditorUi(parent) || isInsideIgnoredTag(parent)) {
    return null;
  }

  const originalRaw = ensureOriginalRecordedForText(textNode);
  const originalNormalized = normalizeWhitespace(originalRaw);
  if (!originalNormalized) return null;

  // Skip single punctuation separator spans (e.g. "|" or "•")
  if (/^[|•/·—–-]+$/.test(originalNormalized)) {
    return null;
  }

  const textSiblings = getDirectMeaningfulTextNodes(parent);
  const ordinal = Math.max(0, textSiblings.indexOf(textNode));

  const { pagePath, root, rootPrefix } = resolveScopeRoot(parent, pathname);
  const elementPath = computeElementPath(parent, root, rootPrefix);
  const blockKey = `${elementPath}::t${ordinal}`;

  const anchor = parent.closest("a[href]");

  return {
    kind: "text",
    pagePath,
    blockKey,
    tagName: parent.tagName.toLowerCase(),
    element: parent,
    textNode,
    originalText: originalNormalized,
    currentText: (textNode.nodeValue ?? "").trim(),
    href: anchor?.getAttribute("href") ?? null,
  };
}

export function buildEditableTargetFromField(
  field: HTMLInputElement | HTMLTextAreaElement,
  pathname: string
): EditableTarget | null {
  if (isInsideEditorUi(field)) return null;

  const original = ensureOriginalRecordedForField(field);
  const { pagePath, root, rootPrefix } = resolveScopeRoot(field, pathname);
  const elementPath = computeElementPath(field, root, rootPrefix);
  const blockKey = `${elementPath}::placeholder`;
  const tagName =
    field instanceof HTMLTextAreaElement
      ? "textarea-placeholder"
      : "input-placeholder";

  return {
    kind: "placeholder",
    pagePath,
    blockKey,
    tagName,
    element: field,
    originalText: original,
    currentText: field.placeholder ?? "",
    href: null,
  };
}

export function collectAllEditableTargets(pathname: string): EditableTarget[] {
  if (typeof document === "undefined" || !document.body) return [];

  const targets: EditableTarget[] = [];

  // 1. Collect all meaningful Text nodes via TreeWalker
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        if (!node.nodeValue || node.nodeValue.trim().length === 0) {
          return NodeFilter.FILTER_REJECT;
        }
        const parent = node.parentElement;
        if (!parent || isInsideEditorUi(parent) || isInsideIgnoredTag(parent)) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    }
  );

  let current = walker.nextNode();
  while (current) {
    const target = buildEditableTargetFromTextNode(current as Text, pathname);
    if (target) {
      targets.push(target);
    }
    current = walker.nextNode();
  }

  // 2. Collect all editable input & textarea placeholders
  const fields = document.body.querySelectorAll("input, textarea");
  fields.forEach((el) => {
    if (isEditableFormField(el) && !isInsideEditorUi(el)) {
      const target = buildEditableTargetFromField(el, pathname);
      if (target) {
        targets.push(target);
      }
    }
  });

  return targets;
}

export function applyOverridesToDom(
  overrides: SiteContentOverrideRow[],
  pathname: string
): void {
  if (typeof document === "undefined" || !document.body) return;

  const currentPagePath = normalizePathname(pathname);
  const relevantOverrides = overrides.filter(
    (row) => row.page_path === currentPagePath || row.page_path === "__global__"
  );

  const byKey = new Map<string, SiteContentOverrideRow>();
  const byOriginalFallback = new Map<string, SiteContentOverrideRow[]>();

  for (const row of relevantOverrides) {
    byKey.set(`${row.page_path}||${row.block_key}`, row);
    const fbKey = `${row.page_path}||${row.tag_name}||${normalizeWhitespace(
      row.original_text
    )}`;
    const list = byOriginalFallback.get(fbKey) ?? [];
    list.push(row);
    byOriginalFallback.set(fbKey, list);
  }

  const targets = collectAllEditableTargets(currentPagePath);

  for (const target of targets) {
    const exactMatch = byKey.get(`${target.pagePath}||${target.blockKey}`);
    let matched: SiteContentOverrideRow | undefined = exactMatch;

    if (!matched) {
      const fbKey = `${target.pagePath}||${target.tagName}||${target.originalText}`;
      const candidates = byOriginalFallback.get(fbKey);
      if (candidates && candidates.length === 1) {
        matched = candidates[0];
      }
    }

    if (matched) {
      if (target.currentText !== matched.edited_text) {
        writeEditableTargetValue(target, matched.edited_text);
      }
    } else {
      // Restore original text if an override was deleted / reset
      if (target.kind === "placeholder") {
        const field = target.element as HTMLInputElement | HTMLTextAreaElement;
        if (field.placeholder !== target.originalText) {
          field.placeholder = target.originalText;
        }
      } else if (target.textNode) {
        const originalRaw = ensureOriginalRecordedForText(target.textNode);
        if (target.textNode.nodeValue !== originalRaw) {
          target.textNode.nodeValue = originalRaw;
        }
      }
    }
  }
}

interface CaretPositionCompat {
  offsetNode: Node | null;
  offset: number;
}

function getTextNodeAtPoint(clientX: number, clientY: number): Text | null {
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => CaretPositionCompat | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };

  if (typeof doc.caretPositionFromPoint === "function") {
    const pos = doc.caretPositionFromPoint(clientX, clientY);
    if (pos?.offsetNode && pos.offsetNode.nodeType === Node.TEXT_NODE) {
      const txt = pos.offsetNode as Text;
      if ((txt.nodeValue ?? "").trim().length > 0) {
        return txt;
      }
    }
  } else if (typeof doc.caretRangeFromPoint === "function") {
    const range = doc.caretRangeFromPoint(clientX, clientY);
    if (range?.startContainer && range.startContainer.nodeType === Node.TEXT_NODE) {
      const txt = range.startContainer as Text;
      if ((txt.nodeValue ?? "").trim().length > 0) {
        return txt;
      }
    }
  }

  return null;
}

function findFirstDescendantTextNode(rootEl: Element): Text | null {
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || node.nodeValue.trim().length === 0) {
        return NodeFilter.FILTER_REJECT;
      }
      if (isInsideIgnoredTag(node) || isInsideEditorUi(node)) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  return walker.nextNode() as Text | null;
}

export function findEditableTargetFromEvent(
  eventTarget: EventTarget | null,
  clientX: number,
  clientY: number,
  pathname: string
): EditableTarget | null {
  if (!(eventTarget instanceof Element)) return null;
  if (isInsideEditorUi(eventTarget)) return null;

  // 1. Direct input / textarea field
  if (isEditableFormField(eventTarget)) {
    return buildEditableTargetFromField(eventTarget, pathname);
  }

  // 2. Exact Text node under cursor (great for mixed inline elements like <p>text <strong>bold</strong></p>)
  const caretTextNode = getTextNodeAtPoint(clientX, clientY);
  if (caretTextNode && eventTarget.contains(caretTextNode)) {
    const rect = getTextNodeRect(caretTextNode);
    const pad = 12;
    if (
      rect &&
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    ) {
      const target = buildEditableTargetFromTextNode(caretTextNode, pathname);
      if (target) return target;
    }
  }

  // 3. Direct meaningful text node inside the clicked element
  const directNodes = getDirectMeaningfulTextNodes(eventTarget);
  const firstDirectNode = directNodes[0];
  if (firstDirectNode) {
    const target = buildEditableTargetFromTextNode(firstDirectNode, pathname);
    if (target) return target;
  }

  // 4. Clicked on an interactive wrapper (button/link/label/heading) or SVG icon inside one
  const interactiveContainer = eventTarget.closest(
    "a, button, label, h1, h2, h3, h4, h5, h6, p, li, span"
  );
  if (
    interactiveContainer &&
    !isInsideEditorUi(interactiveContainer) &&
    interactiveContainer.children.length <= 4
  ) {
    const descendantText = findFirstDescendantTextNode(interactiveContainer);
    if (descendantText) {
      return buildEditableTargetFromTextNode(descendantText, pathname);
    }
  }

  return null;
}

function getTextNodeRect(textNode: Text): DOMRect | null {
  try {
    const range = document.createRange();
    range.selectNodeContents(textNode);
    const rect = range.getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      return rect;
    }
  } catch {
    // Ignore invalid range errors
  }
  return null;
}

export function getEditableTargetRect(target: EditableTarget): DOMRect {
  if (target.kind === "text" && target.textNode) {
    const directNodes = getDirectMeaningfulTextNodes(target.element);
    const hasChildElements = Array.from(target.element.children).some(
      (child) => child.tagName.toUpperCase() !== "SVG"
    );
    if (directNodes.length > 1 || hasChildElements) {
      const rangeRect = getTextNodeRect(target.textNode);
      if (rangeRect) return rangeRect;
    }
  }
  return target.element.getBoundingClientRect();
}

export function formatTargetLabel(target: EditableTarget): string {
  switch (target.tagName) {
    case "h1":
      return "Main Heading";
    case "h2":
      return "Section Heading";
    case "h3":
    case "h4":
      return "Card / Sub Heading";
    case "p":
      return "Paragraph Text";
    case "a":
      return "Link Text";
    case "button":
      return "Button Label";
    case "label":
      return "Field Label";
    case "strong":
    case "b":
      return "Highlighted Text";
    case "li":
      return "List Item";
    case "span":
      return "Inline Text";
    case "input-placeholder":
      return "Text Box Placeholder";
    case "textarea-placeholder":
      return "Text Area Placeholder";
    default:
      return target.tagName.toUpperCase();
  }
}

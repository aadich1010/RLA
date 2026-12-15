"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Pencil,
  X,
  Play,
  CheckCircle2,
  Printer,
  Scale,
  Upload,
  Film,
  Trash2,
} from "lucide-react";
import type { LegalVideoRow, PaginatedResult } from "@/types";
import { LEGAL_VIDEO_CATEGORIES } from "@/config/site";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { RowActionMatrix } from "@/components/admin/RowActionMatrix";
import { ProtectedDeleteDialog } from "@/components/admin/ProtectedDeleteDialog";
import {
  extractYouTubeId,
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  isValidYouTubeId,
} from "@/lib/youtube";
import { deleteLegalVideoAction, saveLegalVideoAction } from "@/actions/videos";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  buildSafeVideoStoragePath,
  isSafeHttpUrl,
  LEGAL_VIDEOS_BUCKET,
  validateVideoFileSelection,
} from "@/lib/utils/sanitize";
import { formatShortDate } from "@/lib/utils/format";
import { printDetailSheet } from "@/lib/utils/print";
import { cn } from "@/lib/utils/cn";

interface VideosManagerProps {
  data: PaginatedResult<LegalVideoRow>;
  initialSearch: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function VideosManager({ data, initialSearch }: VideosManagerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [search, setSearch] = useState(initialSearch);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LegalVideoRow | null>(null);
  const [previewTarget, setPreviewTarget] = useState<LegalVideoRow | null>(null);
  const [previewTab, setPreviewTab] = useState<"uploaded" | "youtube">("uploaded");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LegalVideoRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form states (all fields optional — no mandatory asterisks)
  const [title, setTitle] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localVideoPreviewUrl, setLocalVideoPreviewUrl] = useState<string | null>(
    null
  );
  const localPreviewUrlRef = useRef<string | null>(null);
  const [existingVideoUrl, setExistingVideoUrl] = useState<string | null>(null);
  const [existingVideoStoragePath, setExistingVideoStoragePath] = useState<
    string | null
  >(null);
  const [removeUploadedVideo, setRemoveUploadedVideo] = useState(false);
  const [category, setCategory] = useState<string>(LEGAL_VIDEO_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [showLiveEmbed, setShowLiveEmbed] = useState(false);

  const extractedId = extractYouTubeId(youtubeUrl);
  const activeUploadedPreviewUrl =
    localVideoPreviewUrl ??
    (!removeUploadedVideo && isSafeHttpUrl(existingVideoUrl)
      ? existingVideoUrl
      : null);

  function updateSelectedFile(file: File | null) {
    if (localPreviewUrlRef.current) {
      URL.revokeObjectURL(localPreviewUrlRef.current);
      localPreviewUrlRef.current = null;
    }

    setSelectedFile(file);
    if (file) {
      const nextUrl = URL.createObjectURL(file);
      localPreviewUrlRef.current = nextUrl;
      setLocalVideoPreviewUrl(nextUrl);
    } else {
      setLocalVideoPreviewUrl(null);
    }
  }

  useEffect(() => {
    return () => {
      if (localPreviewUrlRef.current) {
        URL.revokeObjectURL(localPreviewUrlRef.current);
        localPreviewUrlRef.current = null;
      }
    };
  }, []);

  function resetFileInput() {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function openCreate() {
    setEditing(null);
    setTitle("");
    setYoutubeUrl("");
    updateSelectedFile(null);
    setExistingVideoUrl(null);
    setExistingVideoStoragePath(null);
    setRemoveUploadedVideo(false);
    setCategory(LEGAL_VIDEO_CATEGORIES[0]);
    setDescription("");
    setIsPublished(true);
    setShowLiveEmbed(false);
    resetFileInput();
    setModalOpen(true);
  }

  function openEdit(row: LegalVideoRow) {
    setEditing(row);
    setTitle(row.title ?? "");
    setYoutubeUrl(row.youtube_url ?? "");
    updateSelectedFile(null);
    setExistingVideoUrl(row.video_url ?? null);
    setExistingVideoStoragePath(row.video_storage_path ?? null);
    setRemoveUploadedVideo(false);
    setCategory(row.category ?? "");
    setDescription(row.description ?? "");
    setIsPublished(row.is_published);
    setShowLiveEmbed(false);
    resetFileInput();
    setModalOpen(true);
  }

  function closeModal() {
    updateSelectedFile(null);
    resetFileInput();
    setModalOpen(false);
  }

  function openPreview(row: LegalVideoRow) {
    setPreviewTarget(row);
    if (isSafeHttpUrl(row.video_url)) {
      setPreviewTab("uploaded");
    } else {
      setPreviewTab("youtube");
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateVideoFileSelection(file);
    if (!validation.valid) {
      toast.error(validation.error);
      resetFileInput();
      return;
    }

    updateSelectedFile(file);
    setRemoveUploadedVideo(false);
  }

  function handleClearVideoFile() {
    if (selectedFile) {
      updateSelectedFile(null);
      resetFileInput();
      return;
    }

    if (existingVideoUrl) {
      setRemoveUploadedVideo(true);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (youtubeUrl.trim().length > 0 && !extractedId) {
      toast.error(
        "Please enter a valid YouTube URL or leave the YouTube URL field blank."
      );
      return;
    }

    const hasExistingUpload = Boolean(
      existingVideoUrl && existingVideoStoragePath && !removeUploadedVideo
    );

    if (
      !title.trim() &&
      !extractedId &&
      !selectedFile &&
      !hasExistingUpload &&
      !description.trim()
    ) {
      toast.error(
        "Please add a YouTube URL, upload a video file, or enter video details before saving."
      );
      return;
    }

    let uploadedVideoUrl: string | undefined;
    let uploadedVideoStoragePath: string | undefined;

    if (selectedFile) {
      const validation = validateVideoFileSelection(selectedFile);
      if (!validation.valid) {
        toast.error(validation.error);
        return;
      }

      setUploading(true);
      try {
        const supabase = createSupabaseBrowserClient();
        const storagePath = buildSafeVideoStoragePath(selectedFile.name);
        const { error: uploadError } = await supabase.storage
          .from(LEGAL_VIDEOS_BUCKET)
          .upload(storagePath, selectedFile, {
            contentType: validation.contentType,
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) {
          toast.error(uploadError.message || "Failed to upload video file.");
          setUploading(false);
          return;
        }

        const { data: publicUrlData } = supabase.storage
          .from(LEGAL_VIDEOS_BUCKET)
          .getPublicUrl(storagePath);

        uploadedVideoUrl = publicUrlData.publicUrl;
        uploadedVideoStoragePath = storagePath;
      } catch (err) {
        toast.error(
          err instanceof Error
            ? err.message
            : "Unable to upload video file right now."
        );
        setUploading(false);
        return;
      } finally {
        setUploading(false);
      }
    }

    setSaving(true);
    const res = await saveLegalVideoAction({
      id: editing?.id,
      title,
      youtubeUrl,
      videoUrl: uploadedVideoUrl,
      videoStoragePath: uploadedVideoStoragePath,
      removeUploadedVideo: !selectedFile && removeUploadedVideo,
      category,
      description,
      isPublished,
    });
    setSaving(false);

    if (!res.success) {
      toast.error(res.error || "Could not save legal video.");
      return;
    }

    toast.success(editing ? "Video updated." : "Legal video published.");
    closeModal();
    router.refresh();
  }

  function printVideo(row: LegalVideoRow) {
    const displayTitle = row.title?.trim() || "Legal Insight Video";
    const sourceSummary =
      row.youtube_video_id && row.video_url
        ? "YouTube & Direct Upload"
        : row.video_url
          ? "Direct Video Upload"
          : row.youtube_video_id
            ? "YouTube Link"
            : "—";

    printDetailSheet({
      documentTitle: `Legal Video - ${displayTitle}`,
      heading: `Legal Insight Video — ${displayTitle}`,
      docketLabel: "Legal Media Library",
      rows: [
        { label: "Video Title", value: displayTitle },
        { label: "Video Source", value: sourceSummary },
        ...(row.youtube_url ? [{ label: "YouTube URL", value: row.youtube_url }] : []),
        ...(row.youtube_video_id
          ? [{ label: "YouTube Video ID", value: row.youtube_video_id }]
          : []),
        ...(row.video_url
          ? [{ label: "Uploaded Video URL", value: row.video_url }]
          : []),
        { label: "Visibility", value: row.is_published ? "Published" : "Draft" },
        { label: "Added On", value: formatShortDate(row.created_at) },
        { label: "Description", value: row.description, preWrap: true },
      ],
    });
  }

  async function handleDelete(verifiedPassword: string) {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteLegalVideoAction(deleteTarget.id, verifiedPassword);
    setDeleting(false);

    if (!res.success) {
      toast.error(res.error || "Failed to delete video.");
      return;
    }

    toast.success("Video moved to Deleted Cases folder.");
    setDeleteTarget(null);
    if (previewTarget?.id === deleteTarget.id) setPreviewTarget(null);
    router.refresh();
  }

  function buildPageHref(page: number) {
    const qs = new URLSearchParams(searchParams.toString());
    if (page > 1) qs.set("page", String(page));
    else qs.delete("page");
    return qs.toString() ? `/admin/videos?${qs.toString()}` : "/admin/videos";
  }

  const columns: DataTableColumn<LegalVideoRow>[] = [
    {
      key: "preview",
      header: "Video",
      render: (row) => {
        const displayTitle = row.title?.trim() || "Legal Insight Video";
        const validYtId = isValidYouTubeId(row.youtube_video_id)
          ? row.youtube_video_id
          : null;
        const uploadedUrl = isSafeHttpUrl(row.video_url) ? row.video_url : null;

        return (
          <div className="flex items-center gap-3.5">
            <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-sm bg-midnight">
              {validYtId ? (
                <Image
                  src={getYouTubeThumbnailUrl(validYtId, "mqdefault")}
                  alt={displayTitle}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              ) : uploadedUrl ? (
                <>
                  <video
                    src={`${uploadedUrl}#t=0.1`}
                    muted
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                  <span className="pointer-events-none absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-midnight/85 text-champagne">
                    <Play className="ml-0.5 h-2.5 w-2.5 fill-current" />
                  </span>
                </>
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-navy text-champagne/75">
                  <Film className="h-5 w-5" aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="max-w-xs truncate font-semibold text-midnight">
                {displayTitle}
              </p>
              <p className="font-data text-xs text-mutedslate">
                {validYtId && uploadedUrl
                  ? `YouTube: ${validYtId} • Uploaded Video`
                  : validYtId
                    ? `YouTube ID: ${validYtId}`
                    : uploadedUrl
                      ? "Direct Video Upload"
                      : "No media attached"}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: "category",
      header: "Category",
      render: (row) => (
        <span className="text-xs font-medium text-midnight">
          {row.category || "—"}
        </span>
      ),
    },
    {
      key: "visibility",
      header: "Status",
      render: (row) => (
        <span
          className={
            row.is_published
              ? "rounded-sm border border-emerald-700/25 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-900"
              : "rounded-sm border border-midnight/15 bg-ivory px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-mutedslate"
          }
        >
          {row.is_published ? "Published" : "Draft"}
        </span>
      ),
    },
    {
      key: "created",
      header: "Added",
      render: (row) => (
        <span className="font-data text-xs text-mutedslate">
          {formatShortDate(row.created_at)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right whitespace-nowrap",
      render: (row) => (
        <RowActionMatrix
          itemLabel={row.title?.trim() || "Legal Insight Video"}
          onPreview={() => openPreview(row)}
          onEdit={() => openEdit(row)}
          onPrint={() => printVideo(row)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];

  const isSubmitting = uploading || saving;
  const previewYoutubeId =
    previewTarget && isValidYouTubeId(previewTarget.youtube_video_id)
      ? previewTarget.youtube_video_id
      : null;
  const previewUploadedUrl =
    previewTarget && isSafeHttpUrl(previewTarget.video_url)
      ? previewTarget.video_url
      : null;

  return (
    <div className="space-y-6">
      <div className="surface-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const qs = new URLSearchParams();
            if (search.trim()) qs.set("search", search.trim());
            startTransition(() => {
              router.push(
                qs.toString() ? `/admin/videos?${qs.toString()}` : "/admin/videos"
              );
            });
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedslate" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search videos..."
              className="form-input py-2 pl-9 text-xs sm:w-64"
            />
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="btn-outline-navy px-4 py-2 text-[11px]"
          >
            Filter
          </button>
        </form>

        <button type="button" onClick={openCreate} className="btn-navy px-5 py-2.5">
          <Plus className="h-4 w-4 text-champagne" />
          Add Legal Video
        </button>
      </div>

      <DataTable
        columns={columns}
        data={data.items}
        rowKey={(row) => row.id}
        emptyState={
          <EmptyState
            title="No Legal Videos Added Yet"
            description="Attach a YouTube link or upload a video file directly to publish legal briefings to /videos."
            action={
              <button type="button" onClick={openCreate} className="btn-navy">
                <Plus className="h-4 w-4 text-champagne" />
                Add First Video
              </button>
            }
          />
        }
      />

      <Pagination
        currentPage={data.page}
        totalPages={data.totalPages}
        buildHref={buildPageHref}
      />

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Manage Legal Video"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-midnight/15 bg-white shadow-editorial-lg">
            <div className="flex items-center justify-between border-b border-midnight/10 bg-midnight px-6 py-4 text-ivory">
              <h2 className="font-serif text-xl font-medium">
                {editing ? "Edit Legal Video" : "Add Legal Insight Video"}
              </h2>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-sm p-1 text-ivory/75 hover:bg-white/10 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-5 p-6">
              {/* Adjacent YouTube URL & Direct Video Upload Row */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="vid-url" className="form-label">
                    YouTube URL
                  </label>
                  <input
                    id="vid-url"
                    type="text"
                    value={youtubeUrl}
                    onChange={(e) => {
                      setYoutubeUrl(e.target.value);
                      setShowLiveEmbed(false);
                    }}
                    placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                    className="form-input font-data"
                  />
                  {youtubeUrl.trim().length > 0 && (
                    <p className="mt-1.5 text-xs">
                      {extractedId ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          Valid YouTube ID:{" "}
                          <code className="font-data">{extractedId}</code>
                        </span>
                      ) : (
                        <span className="text-red-800">
                          Unrecognized YouTube URL format. Supports watch?v=,
                          youtu.be/, embed/, shorts/, and youtube-nocookie.com.
                        </span>
                      )}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="vid-file" className="form-label">
                    Upload Video
                  </label>
                  <input
                    ref={fileInputRef}
                    id="vid-file"
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/ogg,.mp4,.webm,.mov,.ogg,.m4v"
                    onChange={handleFileChange}
                    className="sr-only"
                  />

                  {selectedFile ? (
                    <div className="flex min-h-[46px] items-center justify-between gap-2 rounded-sm border border-champagne/60 bg-ivory/70 px-3 py-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <Film className="h-4 w-4 shrink-0 text-champagne" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-midnight">
                            {selectedFile.name}
                          </p>
                          <p className="font-data text-[11px] text-mutedslate">
                            {formatFileSize(selectedFile.size)}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <label
                          htmlFor="vid-file"
                          className="cursor-pointer rounded-sm border border-midnight/15 bg-white px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-midnight hover:border-champagne hover:bg-champagne/10"
                        >
                          Change
                        </label>
                        <button
                          type="button"
                          onClick={handleClearVideoFile}
                          aria-label="Remove selected video file"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-sm border border-red-900/15 bg-white text-red-800 hover:border-red-400 hover:bg-red-50"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : existingVideoUrl && !removeUploadedVideo ? (
                    <div className="flex min-h-[46px] items-center justify-between gap-2 rounded-sm border border-emerald-700/30 bg-emerald-50/70 px-3 py-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                        <span className="truncate font-semibold text-emerald-950">
                          Uploaded video attached
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <label
                          htmlFor="vid-file"
                          className="cursor-pointer rounded-sm border border-midnight/15 bg-white px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-midnight hover:border-champagne hover:bg-champagne/10"
                        >
                          Replace
                        </label>
                        <button
                          type="button"
                          onClick={handleClearVideoFile}
                          aria-label="Remove uploaded video"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-sm border border-red-900/15 bg-white text-red-800 hover:border-red-400 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label
                      htmlFor="vid-file"
                      className="flex min-h-[46px] cursor-pointer items-center justify-between gap-2 rounded-sm border border-dashed border-midnight/25 bg-ivory/40 px-3.5 py-2.5 text-sm text-midnight transition-colors hover:border-champagne hover:bg-champagne/10"
                    >
                      <span className="inline-flex items-center gap-2 truncate text-xs font-semibold uppercase tracking-[0.1em] text-midnight">
                        <Upload className="h-4 w-4 shrink-0 text-champagne" />
                        Choose Video File
                      </span>
                      <span className="shrink-0 font-data text-[11px] text-mutedslate">
                        Max 50 MB
                      </span>
                    </label>
                  )}

                  <p className="mt-1.5 text-[11px] text-mutedslate">
                    Supports MP4, WebM, MOV, OGG, or M4V files.
                  </p>
                </div>
              </div>

              {/* Direct Uploaded Video Preview */}
              {activeUploadedPreviewUrl && (
                <div className="overflow-hidden rounded-sm border border-midnight/15 bg-midnight">
                  <div className="flex items-center justify-between border-b border-white/10 bg-navy/90 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-champagne">
                    <span className="inline-flex items-center gap-1.5">
                      <Film className="h-3.5 w-3.5" />
                      Uploaded Video Preview
                    </span>
                    {selectedFile && (
                      <span className="font-data text-[10px] font-normal text-ivory/75">
                        {formatFileSize(selectedFile.size)}
                      </span>
                    )}
                  </div>
                  <div className="aspect-video w-full bg-black">
                    <video
                      key={activeUploadedPreviewUrl}
                      src={activeUploadedPreviewUrl}
                      controls
                      preload="metadata"
                      playsInline
                      className="h-full w-full bg-black object-contain"
                    />
                  </div>
                </div>
              )}

              {/* Automatic YouTube Thumbnail & Live Embed Preview */}
              {extractedId && (
                <div className="overflow-hidden rounded-sm border border-midnight/15 bg-midnight">
                  <div className="flex items-center justify-between border-b border-white/10 bg-navy/90 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-champagne">
                    <span>YouTube Preview</span>
                    <span className="font-data text-[10px] font-normal text-ivory/75">
                      ID: {extractedId}
                    </span>
                  </div>
                  <div className="relative aspect-video w-full">
                    {showLiveEmbed ? (
                      <iframe
                        src={getYouTubeEmbedUrl(extractedId)}
                        title="Video embed preview"
                        allowFullScreen
                        className="h-full w-full border-0"
                      />
                    ) : (
                      <div className="relative h-full w-full">
                        <Image
                          src={getYouTubeThumbnailUrl(extractedId, "hqdefault")}
                          alt="Extracted YouTube thumbnail preview"
                          fill
                          sizes="600px"
                          className="object-cover"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-midnight/35">
                          <button
                            type="button"
                            onClick={() => setShowLiveEmbed(true)}
                            className="inline-flex items-center gap-2 rounded-sm bg-champagne px-4 py-2 text-xs font-semibold uppercase tracking-wider text-midnight hover:bg-imperial"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            Preview Embed Player
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="vid-title" className="form-label">
                  Video Title
                </label>
                <input
                  id="vid-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Understanding Article 199 Writ Jurisdiction in Pakistan"
                  className="form-input"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="vid-category" className="form-label">
                    Category
                  </label>
                  <select
                    id="vid-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="form-input"
                  >
                    <option value="">None (Optional)</option>
                    {LEGAL_VIDEO_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="vid-visibility" className="form-label">
                    Visibility
                  </label>
                  <select
                    id="vid-visibility"
                    value={isPublished ? "published" : "draft"}
                    onChange={(e) => setIsPublished(e.target.value === "published")}
                    className="form-input"
                  >
                    <option value="published">Published (Public)</option>
                    <option value="draft">Draft (Hidden)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="vid-desc" className="form-label">
                  Description
                </label>
                <textarea
                  id="vid-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Summary of legal points discussed in this briefing..."
                  className="form-input"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-midnight/10 pt-5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={closeModal}
                  className="btn-outline-navy px-4 py-2.5 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-navy px-6 py-2.5"
                >
                  {uploading
                    ? "Uploading Video..."
                    : saving
                      ? "Saving..."
                      : editing
                        ? "Save Changes"
                        : "Publish Video"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Video Modal */}
      {previewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Preview Legal Video"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-midnight/15 bg-white shadow-editorial-lg">
            <div className="flex items-center justify-between border-b border-midnight/10 bg-midnight px-6 py-4 text-ivory">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/50 bg-navy/90 text-champagne">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
                    Video Preview
                  </p>
                  <h2 className="font-serif text-lg font-medium">
                    {previewTarget.title?.trim() || "Legal Insight Video"}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTarget(null)}
                aria-label="Close preview"
                className="rounded-sm p-1 text-ivory/75 hover:bg-white/10 hover:text-ivory"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-sm">
              {previewUploadedUrl && previewYoutubeId && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewTab("uploaded")}
                    className={cn(
                      "rounded-sm border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition-colors",
                      previewTab === "uploaded"
                        ? "border-midnight bg-midnight text-ivory"
                        : "border-midnight/15 bg-ivory text-midnight hover:border-champagne"
                    )}
                  >
                    Uploaded Video
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab("youtube")}
                    className={cn(
                      "rounded-sm border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition-colors",
                      previewTab === "youtube"
                        ? "border-midnight bg-midnight text-ivory"
                        : "border-midnight/15 bg-ivory text-midnight hover:border-champagne"
                    )}
                  >
                    YouTube Embed
                  </button>
                </div>
              )}

              <div className="aspect-video w-full overflow-hidden rounded-sm border border-midnight/15 bg-midnight">
                {previewUploadedUrl &&
                (previewTab === "uploaded" || !previewYoutubeId) ? (
                  <video
                    key={previewUploadedUrl}
                    src={previewUploadedUrl}
                    controls
                    preload="metadata"
                    playsInline
                    className="h-full w-full bg-black object-contain"
                  />
                ) : previewYoutubeId ? (
                  <iframe
                    src={getYouTubeEmbedUrl(previewYoutubeId)}
                    title={previewTarget.title?.trim() || "Legal Insight Video"}
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-navy text-ivory/60">
                    <Film className="h-8 w-8 text-champagne/70" />
                    <span className="text-xs uppercase tracking-widest">
                      No video file or YouTube link attached
                    </span>
                  </div>
                )}
              </div>

              {previewTarget.description && (
                <p className="whitespace-pre-line text-sm text-mutedslate">
                  {previewTarget.description}
                </p>
              )}

              <div className="flex justify-end gap-2.5 border-t border-midnight/10 pt-4">
                <button
                  type="button"
                  onClick={() => printVideo(previewTarget)}
                  className="btn-outline-navy px-4 py-2 text-[11px]"
                >
                  <Printer className="h-3.5 w-3.5 text-champagne" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = previewTarget;
                    setPreviewTarget(null);
                    openEdit(target);
                  }}
                  className="btn-navy px-5 py-2 text-[11px]"
                >
                  <Pencil className="h-3.5 w-3.5 text-champagne" />
                  Edit Video
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ProtectedDeleteDialog
        open={Boolean(deleteTarget)}
        itemTitle={deleteTarget?.title?.trim() || "Legal Insight Video"}
        itemTypeLabel="Legal Video"
        isLoading={deleting}
        onConfirmDelete={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

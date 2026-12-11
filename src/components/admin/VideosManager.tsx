"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Plus, Search, Pencil, X, Play, CheckCircle2, Printer, Scale } from "lucide-react";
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
} from "@/lib/youtube";
import { deleteLegalVideoAction, saveLegalVideoAction } from "@/actions/videos";
import { formatShortDate } from "@/lib/utils/format";
import { printDetailSheet } from "@/lib/utils/print";

interface VideosManagerProps {
  data: PaginatedResult<LegalVideoRow>;
  initialSearch: string;
}

export function VideosManager({ data, initialSearch }: VideosManagerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(initialSearch);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LegalVideoRow | null>(null);
  const [previewTarget, setPreviewTarget] = useState<LegalVideoRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LegalVideoRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form states
  const [title, setTitle] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [category, setCategory] = useState<string>(LEGAL_VIDEO_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [showLiveEmbed, setShowLiveEmbed] = useState(false);

  const extractedId = extractYouTubeId(youtubeUrl);

  function openCreate() {
    setEditing(null);
    setTitle("");
    setYoutubeUrl("");
    setCategory(LEGAL_VIDEO_CATEGORIES[0]);
    setDescription("");
    setIsPublished(true);
    setShowLiveEmbed(false);
    setModalOpen(true);
  }

  function openEdit(row: LegalVideoRow) {
    setEditing(row);
    setTitle(row.title);
    setYoutubeUrl(row.youtube_url);
    setCategory(row.category || LEGAL_VIDEO_CATEGORIES[0]);
    setDescription(row.description ?? "");
    setIsPublished(row.is_published);
    setShowLiveEmbed(false);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!extractedId) {
      toast.error("Please enter a valid YouTube video URL before saving.");
      return;
    }

    setSaving(true);
    const res = await saveLegalVideoAction({
      id: editing?.id,
      title,
      youtubeUrl,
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
    setModalOpen(false);
    router.refresh();
  }

  function printVideo(row: LegalVideoRow) {
    printDetailSheet({
      documentTitle: `Legal Video - ${row.title}`,
      heading: `Legal Insight Video — ${row.title}`,
      docketLabel: "Legal Media Library",
      rows: [
        { label: "Video Title", value: row.title },
        { label: "Category", value: row.category || "—" },
        { label: "YouTube URL", value: row.youtube_url },
        { label: "YouTube Video ID", value: row.youtube_video_id },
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
      render: (row) => (
        <div className="flex items-center gap-3.5">
          <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-sm bg-midnight">
            <Image
              src={getYouTubeThumbnailUrl(row.youtube_video_id, "mqdefault")}
              alt={row.title}
              fill
              sizes="96px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="max-w-xs truncate font-semibold text-midnight">
              {row.title}
            </p>
            <p className="font-data text-xs text-mutedslate">
              ID: {row.youtube_video_id}
            </p>
          </div>
        </div>
      ),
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
          itemLabel={row.title}
          onPreview={() => setPreviewTarget(row)}
          onEdit={() => openEdit(row)}
          onPrint={() => printVideo(row)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];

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
            description="Paste any valid YouTube link to automatically extract the video ID, preview the embed, and publish to /videos."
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
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-sm p-1 text-ivory/75 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              <div>
                <label htmlFor="vid-url" className="form-label">
                  YouTube URL *
                </label>
                <input
                  id="vid-url"
                  required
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
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Valid YouTube Video ID extracted:{" "}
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

              {/* Automatic Thumbnail & Live Embed Preview */}
              {extractedId && (
                <div className="overflow-hidden rounded-sm border border-midnight/15 bg-midnight">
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
                  Video Title *
                </label>
                <input
                  id="vid-title"
                  required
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
                  onClick={() => setModalOpen(false)}
                  className="btn-outline-navy px-4 py-2.5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !extractedId}
                  className="btn-navy px-6 py-2.5"
                >
                  {saving ? "Saving..." : editing ? "Save Changes" : "Publish Video"}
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
                    {previewTarget.title}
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
              <div className="aspect-video w-full overflow-hidden rounded-sm border border-midnight/15 bg-midnight">
                <iframe
                  src={getYouTubeEmbedUrl(previewTarget.youtube_video_id)}
                  title={previewTarget.title}
                  allowFullScreen
                  className="h-full w-full border-0"
                />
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
        itemTitle={deleteTarget?.title || "Legal Video"}
        itemTypeLabel="Legal Video"
        isLoading={deleting}
        onConfirmDelete={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

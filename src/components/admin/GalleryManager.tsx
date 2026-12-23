import { useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  Images,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  GALLERY_CATEGORIES,
  GALLERY_PHOTOS,
  type GalleryCategory,
} from "@/config/gallery";
import {
  deleteGalleryPhotoApi,
  saveGalleryPhotoApi,
  uploadFileApi,
  type AdminGalleryPhotoItem,
} from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { isSafeHttpUrl } from "@/lib/utils/sanitize";
import { cn } from "@/lib/utils/cn";

interface GalleryManagerProps {
  items: AdminGalleryPhotoItem[];
  onReload: () => Promise<void>;
}

const EDITABLE_CATEGORIES: readonly GalleryCategory[] = [
  "Chambers",
  "Leadership",
  "Counsel",
  "Tribute",
] as const;

const POSITION_PRESETS = [
  { label: "Portrait Top (50% 15%)", value: "50% 15%" },
  { label: "Upper Center (50% 25%)", value: "50% 25%" },
  { label: "Center (50% 50%)", value: "50% 50%" },
  { label: "Lower Center (50% 75%)", value: "50% 75%" },
] as const;

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_IMAGE_EXT = new Set(["jpg", "jpeg", "png", "webp", "gif"]);

function formatTitleFromFilename(fileName: string): string {
  const stem = fileName.replace(/\.[^.]+$/, "");
  const cleaned = stem.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

interface GalleryFormState {
  id?: string;
  title: string;
  subtitle: string;
  category: GalleryCategory;
  src: string;
  objectPosition: string;
  objectFit: "cover" | "contain";
  aspect: "landscape" | "portrait";
  sortOrder: number;
  isPublished: boolean;
}

function createInitialFormState(nextSortOrder: number): GalleryFormState {
  return {
    title: "",
    subtitle: "",
    category: "Chambers",
    src: "",
    objectPosition: "50% 25%",
    objectFit: "cover",
    aspect: "landscape",
    sortOrder: nextSortOrder,
    isPublished: true,
  };
}

export function GalleryManager({ items, onReload }: GalleryManagerProps) {
  const { bumpDataRevision } = useAdminAuth();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<"All" | GalleryCategory>("All");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<GalleryFormState>(() =>
    createInitialFormState(1)
  );
  const [uploadingImage, setUploadingImage] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [saving, setSaving] = useState(false);

  // Action states
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminGalleryPhotoItem | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const [restoringDefaults, setRestoringDefaults] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const nextSortOrder = useMemo(() => {
    const maxOrder = items.reduce(
      (max, item) => Math.max(max, item.sortOrder || 0),
      0
    );
    return maxOrder + 1;
  }, [items]);

  const publishedCount = useMemo(
    () => items.filter((item) => item.isPublished).length,
    [items]
  );
  const hiddenCount = items.length - publishedCount;

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (activeCategory !== "All" && item.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, activeCategory]);

  function openAddModal() {
    setForm(createInitialFormState(nextSortOrder));
    setModalOpen(true);
  }

  function openEditModal(item: AdminGalleryPhotoItem) {
    setForm({
      id: item.id,
      title: item.title,
      subtitle: item.subtitle || "",
      category: item.category,
      src: item.src,
      objectPosition: item.objectPosition || "50% 25%",
      objectFit: item.objectFit === "contain" ? "contain" : "cover",
      aspect: item.aspect === "portrait" ? "portrait" : "landscape",
      sortOrder: item.sortOrder || 1,
      isPublished: item.isPublished,
    });
    setModalOpen(true);
  }

  function closeModal() {
    if (saving || uploadingImage) return;
    setModalOpen(false);
  }

  async function processImageFile(file: File) {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_IMAGE_EXT.has(ext)) {
      toast.error("Please select a JPG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image exceeds the 10 MB maximum upload limit.");
      return;
    }

    if (uploadingImage) return;
    setUploadingImage(true);
    try {
      const res = await uploadFileApi(file, "image");
      if (!res.success || !res.data?.url) {
        toast.error(res.error || "Unable to upload image.");
        return;
      }

      const uploadedUrl = res.data.url;
      setForm((prev) => ({
        ...prev,
        src: uploadedUrl,
        title: prev.title.trim() ? prev.title : formatTitleFromFilename(file.name),
      }));
      toast.success("Image uploaded successfully. Review details and save.");
    } finally {
      setUploadingImage(false);
    }
  }

  function handleFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) {
      void processImageFile(file);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processImageFile(file);
    }
  }

  async function handleSaveSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving || uploadingImage) return;

    const cleanTitle = form.title.trim();
    const cleanSrc = form.src.trim();

    if (!cleanSrc || !isSafeHttpUrl(cleanSrc)) {
      toast.error("Please upload an image or enter a valid image URL/path.");
      return;
    }
    if (!cleanTitle) {
      toast.error("Please enter a photograph title.");
      return;
    }

    setSaving(true);
    try {
      const res = await saveGalleryPhotoApi({
        id: form.id,
        title: cleanTitle,
        subtitle: form.subtitle.trim(),
        category: form.category,
        src: cleanSrc,
        objectPosition: form.objectPosition,
        objectFit: form.objectFit,
        aspect: form.aspect,
        sortOrder: Math.max(1, Number(form.sortOrder) || nextSortOrder),
        isPublished: form.isPublished,
      });

      if (!res.success) {
        toast.error(res.error || "Unable to save gallery photograph.");
        return;
      }

      toast.success(
        form.id
          ? "Gallery photograph updated."
          : "New photograph added to Gallery."
      );
      setModalOpen(false);
      await onReload();
      bumpDataRevision();
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(item: AdminGalleryPhotoItem) {
    if (togglingId) return;
    setTogglingId(item.id);
    const nextState = !item.isPublished;
    try {
      const res = await saveGalleryPhotoApi({
        id: item.id,
        title: item.title,
        subtitle: item.subtitle,
        category: item.category,
        src: item.src,
        objectPosition: item.objectPosition || "50% 25%",
        objectFit: item.objectFit === "contain" ? "contain" : "cover",
        aspect: item.aspect === "portrait" ? "portrait" : "landscape",
        sortOrder: item.sortOrder,
        isPublished: nextState,
      });

      if (!res.success) {
        toast.error(res.error || "Failed to update photo visibility.");
        return;
      }

      toast.success(
        nextState
          ? `"${item.title}" is now visible on the public Gallery.`
          : `"${item.title}" hidden from the public Gallery.`
      );
      await onReload();
      bumpDataRevision();
    } finally {
      setTogglingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    try {
      const res = await deleteGalleryPhotoApi(pendingDelete.id);
      if (!res.success) {
        toast.error(res.error || "Unable to delete gallery photograph.");
        return;
      }

      toast.success(`"${pendingDelete.title}" removed from Gallery.`);
      setPendingDelete(null);
      await onReload();
      bumpDataRevision();
    } finally {
      setDeleting(false);
    }
  }

  async function handleRestoreDefaultPhotos() {
    if (restoringDefaults) return;
    setRestoringDefaults(true);
    let restored = 0;

    for (let i = 0; i < GALLERY_PHOTOS.length; i += 1) {
      const photo = GALLERY_PHOTOS[i];
      if (!photo) continue;
      const res = await saveGalleryPhotoApi({
        id: photo.id,
        title: photo.title,
        subtitle: photo.subtitle,
        category: photo.category,
        src: photo.src,
        objectPosition: photo.objectPosition || "50% 25%",
        objectFit: photo.objectFit === "contain" ? "contain" : "cover",
        aspect: photo.aspect === "portrait" ? "portrait" : "landscape",
        sortOrder: i + 1,
        isPublished: true,
      });
      if (res.success) restored += 1;
    }

    setRestoringDefaults(false);
    if (restored > 0) {
      toast.success(`Restored ${restored} default chambers photographs.`);
      await onReload();
      bumpDataRevision();
    } else {
      toast.error("Unable to restore default gallery photographs.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Action & Stats Bar */}
      <div className="surface-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="editorial-kicker mb-1.5">Chambers Photo Archive</p>
            <h2 className="font-serif text-xl font-medium text-midnight sm:text-2xl">
              Manage Public Gallery Images
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-mutedslate">
              Upload new chambers photographs, edit titles or categories, hide
              drafts, or delete images. Changes sync directly with the public{" "}
              <code className="font-data text-midnight">/gallery</code> page.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/gallery"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline-navy px-4 py-2.5 text-xs"
            >
              View Public Gallery
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={openAddModal}
              className="btn-navy px-5 py-2.5 text-xs"
            >
              <Plus className="h-4 w-4 text-champagne" aria-hidden="true" />
              Add Gallery Photo
            </button>
          </div>
        </div>

        {/* Summary Metrics & Filter Controls */}
        <div className="mt-5 flex flex-col gap-4 border-t border-midnight/10 pt-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-sm border border-midnight/12 bg-ivory px-3 py-1.5 font-data text-xs font-semibold text-midnight">
              <Images className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
              Total: {items.length}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-data text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Published: {publishedCount}
            </span>
            {hiddenCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-amber-200 bg-amber-50 px-3 py-1.5 font-data text-xs font-semibold text-amber-800">
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                Hidden: {hiddenCount}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedslate"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search gallery photos..."
                className="form-input py-2 pl-9 pr-8 text-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-mutedslate hover:text-midnight"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div
              className="flex flex-wrap gap-1.5"
              role="tablist"
              aria-label="Filter gallery by category"
            >
              {GALLERY_CATEGORIES.map((category) => {
                const selected = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveCategory(category)}
                    className={cn(
                      "rounded-sm border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors",
                      selected
                        ? "border-midnight bg-midnight text-champagne"
                        : "border-midnight/15 bg-ivory text-midnight hover:border-champagne"
                    )}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Gallery Grid */}
      {filteredItems.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-sm border border-champagne/40 bg-ivory text-champagne">
            <ImagePlus className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="font-serif text-lg font-medium text-midnight">
            {items.length === 0
              ? "No Gallery Photographs Yet"
              : "No Matching Photographs"}
          </h3>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-mutedslate">
            {items.length === 0
              ? "Upload a new chambers photo or restore the default photography archive."
              : "Try clearing your search text or selecting All categories."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={openAddModal}
              className="btn-navy px-5 py-2.5 text-xs"
            >
              <Plus className="h-4 w-4 text-champagne" />
              Add Gallery Photo
            </button>
            {items.length === 0 && (
              <button
                type="button"
                disabled={restoringDefaults}
                onClick={() => void handleRestoreDefaultPhotos()}
                className="btn-outline-navy px-4 py-2.5 text-xs"
              >
                {restoringDefaults ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5" />
                )}
                Restore Default Photos
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => {
            const isToggling = togglingId === item.id;
            return (
              <article
                key={item.id}
                className={cn(
                  "surface-card flex flex-col overflow-hidden transition-all duration-200",
                  !item.isPublished && "opacity-80"
                )}
              >
                {/* Image Thumbnail */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#07162E]">
                  <img
                    src={item.src}
                    alt={`${item.title} — Rehmat Law Associates Gallery`}
                    width={640}
                    height={480}
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: item.objectPosition || "50% 25%" }}
                    className={cn(
                      "absolute inset-0 h-full w-full",
                      item.objectFit === "contain"
                        ? "object-contain"
                        : "object-cover"
                    )}
                  />
                  <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-sm border border-champagne/45 bg-midnight/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-champagne backdrop-blur-sm">
                      {item.category}
                    </span>
                    <span
                      className={cn(
                        "rounded-sm px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
                        item.isPublished
                          ? "bg-emerald-900/90 text-emerald-100"
                          : "bg-amber-900/90 text-amber-100"
                      )}
                    >
                      {item.isPublished ? "Published" : "Hidden"}
                    </span>
                  </div>
                  <span className="absolute right-3 top-3 rounded-sm bg-midnight/85 px-2 py-0.5 font-data text-[10px] font-semibold text-ivory/90 backdrop-blur-sm">
                    #{item.sortOrder}
                  </span>
                </div>

                {/* Card Details & Actions */}
                <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                  <div>
                    <h3 className="font-serif text-base font-semibold leading-snug text-midnight">
                      {item.title}
                    </h3>
                    {item.subtitle && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-mutedslate">
                        {item.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-midnight/10 pt-3.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1.5 rounded-sm border border-midnight/15 bg-ivory px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-midnight transition-colors hover:border-champagne hover:bg-midnight hover:text-champagne"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>

                      <button
                        type="button"
                        disabled={isToggling}
                        onClick={() => void handleTogglePublish(item)}
                        title={
                          item.isPublished
                            ? "Hide from public gallery"
                            : "Publish to public gallery"
                        }
                        className="inline-flex items-center gap-1.5 rounded-sm border border-midnight/15 bg-white px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-midnight/80 transition-colors hover:border-champagne hover:text-midnight disabled:opacity-50"
                      >
                        {isToggling ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : item.isPublished ? (
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {item.isPublished ? "Hide" : "Show"}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPendingDelete(item)}
                      aria-label={`Delete ${item.title}`}
                      className="inline-flex items-center gap-1 rounded-sm border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-red-800 transition-colors hover:border-red-400 hover:bg-red-800 hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Gallery Photo Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gallery-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/75 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-midnight/15 bg-white shadow-editorial-lg">
            {/* Modal Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-midnight/10 bg-midnight px-6 py-4 text-ivory">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
                  Chambers Gallery CMS
                </p>
                <h3
                  id="gallery-modal-title"
                  className="font-serif text-lg font-medium text-ivory"
                >
                  {form.id ? "Edit Gallery Photograph" : "Add New Gallery Photograph"}
                </h3>
              </div>
              <button
                type="button"
                disabled={saving || uploadingImage}
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-sm p-1.5 text-ivory/70 hover:bg-white/10 hover:text-ivory"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubmit} className="space-y-5 p-6">
              {/* Direct Image Upload Dropzone */}
              <div>
                <label className="form-label">Upload Photograph *</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileInputChange}
                  className="sr-only"
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  onClick={() => !uploadingImage && fileInputRef.current?.click()}
                  className={cn(
                    "flex cursor-pointer flex-col items-center justify-center rounded-sm border-2 border-dashed px-4 py-6 text-center transition-colors",
                    dragActive
                      ? "border-champagne bg-champagne/10"
                      : "border-midnight/20 bg-ivory/60 hover:border-champagne hover:bg-ivory"
                  )}
                >
                  {uploadingImage ? (
                    <>
                      <Loader2 className="h-7 w-7 animate-spin text-champagne" />
                      <p className="mt-2 text-xs font-semibold text-midnight">
                        Uploading photograph...
                      </p>
                    </>
                  ) : (
                    <>
                      <Upload className="h-6 w-6 text-champagne" aria-hidden="true" />
                      <p className="mt-2 text-xs font-semibold text-midnight">
                        Click to choose an image or drag &amp; drop here
                      </p>
                      <p className="mt-0.5 text-[11px] text-mutedslate">
                        Supports JPG, PNG, WebP, or GIF up to 10 MB
                      </p>
                    </>
                  )}
                </div>

                {/* Live Framing Preview */}
                {form.src && isSafeHttpUrl(form.src) && (
                  <div className="mt-4 overflow-hidden rounded-sm border border-midnight/15 bg-[#07162E]">
                    <div className="relative aspect-[4/3] max-h-64 w-full">
                      <img
                        src={form.src}
                        alt={form.title || "Gallery photo preview"}
                        width={640}
                        height={480}
                        style={{ objectPosition: form.objectPosition }}
                        className={cn(
                          "absolute inset-0 h-full w-full",
                          form.objectFit === "contain"
                            ? "object-contain"
                            : "object-cover"
                        )}
                      />
                    </div>
                  </div>
                )}

                {/* Direct URL / Path Input */}
                <div className="mt-3">
                  <label htmlFor="gallery-src" className="form-label">
                    Image Path or URL *
                  </label>
                  <input
                    id="gallery-src"
                    type="text"
                    value={form.src}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, src: e.target.value }))
                    }
                    placeholder="/uploads/images/... or https://..."
                    className="form-input font-data text-xs"
                    required
                  />
                </div>
              </div>

              {/* Title & Subtitle */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="gallery-title" className="form-label">
                    Photograph Title *
                  </label>
                  <input
                    id="gallery-title"
                    type="text"
                    value={form.title}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="e.g., Rehmat Law Associates Chambers, Lahore"
                    maxLength={240}
                    className="form-input"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="gallery-subtitle" className="form-label">
                    Caption / Subtitle
                  </label>
                  <input
                    id="gallery-subtitle"
                    type="text"
                    value={form.subtitle}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, subtitle: e.target.value }))
                    }
                    placeholder="Short description shown beneath the photo"
                    maxLength={400}
                    className="form-input"
                  />
                </div>

                {/* Category & Display Order */}
                <div>
                  <label htmlFor="gallery-category" className="form-label">
                    Category
                  </label>
                  <select
                    id="gallery-category"
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        category: e.target.value as GalleryCategory,
                      }))
                    }
                    className="form-input"
                  >
                    {EDITABLE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="gallery-order" className="form-label">
                    Display Order
                  </label>
                  <input
                    id="gallery-order"
                    type="number"
                    min={1}
                    max={9999}
                    value={form.sortOrder}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        sortOrder: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="form-input font-data"
                  />
                </div>

                {/* Image Fit & Focal Position */}
                <div>
                  <label htmlFor="gallery-fit" className="form-label">
                    Image Framing
                  </label>
                  <select
                    id="gallery-fit"
                    value={form.objectFit}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        objectFit:
                          e.target.value === "contain" ? "contain" : "cover",
                      }))
                    }
                    className="form-input"
                  >
                    <option value="cover">Cover (Fill Card Frame)</option>
                    <option value="contain">Contain (Show Full Image)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="gallery-position" className="form-label">
                    Focus Position
                  </label>
                  <select
                    id="gallery-position"
                    value={form.objectPosition}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        objectPosition: e.target.value,
                      }))
                    }
                    className="form-input"
                  >
                    {POSITION_PRESETS.map((preset) => (
                      <option key={preset.value} value={preset.value}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Publish Checkbox */}
              <label className="flex cursor-pointer items-center gap-2.5 rounded-sm border border-midnight/10 bg-ivory/70 px-4 py-3 text-xs font-medium text-midnight">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      isPublished: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-midnight"
                />
                <span>Publish immediately on the public Gallery page</span>
              </label>

              {/* Modal Footer Buttons */}
              <div className="flex items-center justify-end gap-3 border-t border-midnight/10 pt-4">
                <button
                  type="button"
                  disabled={saving || uploadingImage}
                  onClick={closeModal}
                  className="btn-outline-navy px-5 py-2.5 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="btn-navy px-6 py-2.5 text-xs"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-champagne" />
                      Saving...
                    </>
                  ) : form.id ? (
                    "Save Changes"
                  ) : (
                    "Add to Gallery"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        open={Boolean(pendingDelete)}
        title="Delete Gallery Photograph?"
        description={
          pendingDelete
            ? `Are you sure you want to permanently remove "${pendingDelete.title}" from the Gallery? Uploaded image files will also be cleaned up from server storage.`
            : ""
        }
        confirmLabel="Delete Photo"
        destructive
        isLoading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => !deleting && setPendingDelete(null)}
      />
    </div>
  );
}

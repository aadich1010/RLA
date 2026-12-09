"use client";

import { useRef, useState } from "react";
import { FileText, Upload, X, ExternalLink } from "lucide-react";

interface FileUploaderProps {
  label?: string;
  accept?: string;
  maxSizeMb?: number;
  existingFileUrl?: string | null;
  selectedFile: File | null;
  removeExisting: boolean;
  onFileSelect: (file: File | null) => void;
  onToggleRemoveExisting: (remove: boolean) => void;
}

export function FileUploader({
  label = "Judgment PDF Document",
  accept = "application/pdf,.pdf",
  maxSizeMb = 10,
  existingFileUrl,
  selectedFile,
  removeExisting,
  onFileSelect,
  onToggleRemoveExisting,
}: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [clientError, setClientError] = useState<string | null>(null);

  function handleChange(fileList: FileList | null) {
    setClientError(null);
    const file = fileList?.[0] ?? null;
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setClientError("Only PDF files (.pdf) are accepted.");
      return;
    }

    if (file.size > maxSizeMb * 1024 * 1024) {
      setClientError(`File exceeds maximum allowed size of ${maxSizeMb} MB.`);
      return;
    }

    onToggleRemoveExisting(false);
    onFileSelect(file);
  }

  return (
    <div>
      <label className="form-label">{label}</label>

      {existingFileUrl && !removeExisting && !selectedFile && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-champagne/40 bg-ivory px-4 py-3 text-sm">
          <div className="flex items-center gap-2.5 text-midnight">
            <FileText className="h-4 w-4 text-champagne" />
            <span className="font-medium">Attached Judgment PDF</span>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={existingFileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-midnight underline decoration-champagne underline-offset-4 hover:text-champagne"
            >
              Preview
              <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={() => onToggleRemoveExisting(true)}
              className="text-xs font-semibold uppercase tracking-wider text-red-800 hover:underline"
            >
              Remove PDF
            </button>
          </div>
        </div>
      )}

      {selectedFile ? (
        <div className="flex items-center justify-between gap-3 rounded-sm border border-midnight/20 bg-white px-4 py-3 text-sm">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileText className="h-4 w-4 shrink-0 text-champagne" />
            <div className="min-w-0">
              <p className="truncate font-medium text-midnight">
                {selectedFile.name}
              </p>
              <p className="font-data text-xs text-mutedslate">
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB — Ready for upload
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onFileSelect(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
            aria-label="Clear selected file"
            className="rounded-sm p-1 text-mutedslate hover:bg-ivory hover:text-midnight"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className="flex cursor-pointer flex-col items-center justify-center rounded-sm border border-dashed border-midnight/25 bg-ivory/50 px-5 py-6 text-center transition-colors hover:border-champagne hover:bg-ivory"
        >
          <Upload className="mb-2 h-5 w-5 text-champagne" />
          <p className="text-sm font-medium text-midnight">
            {existingFileUrl && !removeExisting
              ? "Click to replace existing Judgment PDF"
              : "Click to upload Judgment PDF"}
          </p>
          <p className="mt-1 text-xs text-mutedslate">
            PDF format only — Maximum {maxSizeMb} MB (verified server-side)
          </p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={(e) => handleChange(e.target.files)}
        className="sr-only"
      />

      {removeExisting && (
        <p className="mt-2 text-xs text-amber-800">
          Existing PDF will be removed when you save this case.{" "}
          <button
            type="button"
            onClick={() => onToggleRemoveExisting(false)}
            className="font-semibold underline"
          >
            Undo
          </button>
        </p>
      )}

      {clientError && (
        <p className="mt-2 text-xs font-medium text-red-800">{clientError}</p>
      )}
    </div>
  );
}

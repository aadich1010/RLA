"use client";

import { Eye, Pencil, Printer, Trash2 } from "lucide-react";

interface RowActionMatrixProps {
  itemLabel: string;
  onPreview: () => void;
  onEdit: () => void;
  onPrint: () => void;
  onDelete: () => void;
  editLabel?: string;
}

/**
 * Standardized 2x2 icon matrix across all Admin CMS tables:
 * Top row:    [ Preview (Eye) ]   [ Edit (Pencil) ]
 * Bottom row: [ Print (Printer) ] [ Delete (Trash2) ]
 */
export function RowActionMatrix({
  itemLabel,
  onPreview,
  onEdit,
  onPrint,
  onDelete,
  editLabel = "Edit",
}: RowActionMatrixProps) {
  return (
    <div className="inline-grid grid-cols-2 gap-1.5">
      <button
        type="button"
        onClick={onPreview}
        title="Preview"
        aria-label={`Preview ${itemLabel}`}
        className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-midnight/15 bg-ivory text-midnight hover:border-champagne hover:bg-champagne/15 hover:text-midnight"
      >
        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onEdit}
        title={editLabel}
        aria-label={`${editLabel} ${itemLabel}`}
        className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-midnight/15 bg-ivory text-midnight hover:border-champagne hover:bg-champagne/15 hover:text-midnight"
      >
        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onPrint}
        title="Print"
        aria-label={`Print ${itemLabel}`}
        className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-midnight/15 bg-ivory text-midnight hover:border-champagne hover:bg-champagne/15 hover:text-midnight"
      >
        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        title="Delete"
        aria-label={`Delete ${itemLabel}`}
        className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-red-900/15 bg-white text-red-800 hover:border-red-400 hover:bg-red-50"
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

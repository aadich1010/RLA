import Link from "next/link";
import {
  FileDown,
  Landmark,
  Calendar,
  CalendarClock,
  ArrowRight,
  MapPin,
} from "lucide-react";
import type { PastCaseRow } from "@/types";
import { formatShortDate } from "@/lib/utils/format";
import { isSafeHttpUrl } from "@/lib/utils/sanitize";

interface CaseCardProps {
  item: PastCaseRow;
}

export function CaseCard({ item }: CaseCardProps) {
  const hasSafePdf = isSafeHttpUrl(item.pdf_url);
  const displayTitle =
    item.case_title ||
    [item.petitioner_name, item.respondent_name].filter(Boolean).join(" V/s ") ||
    (item.case_number ? `Case ${item.case_number}` : `Case ${item.serial_number}`);

  const hasHearingDates = Boolean(
    item.next_hearing_date || item.current_hearing_date || item.previous_hearing_date
  );

  return (
    <article className="surface-card flex flex-col justify-between p-6 hover:-translate-y-0.5 hover:border-champagne hover:shadow-editorial-lg">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {item.category ? (
            <span className="inline-block rounded-sm border border-champagne/40 bg-ivory px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-midnight">
              {item.category}
            </span>
          ) : (
            <span className="inline-block rounded-sm border border-midnight/10 bg-ivory px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-mutedslate">
              Published Record
            </span>
          )}
          {item.year && (
            <span className="inline-flex items-center gap-1 font-data text-xs font-semibold text-mutedslate">
              <Calendar className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
              {item.year}
            </span>
          )}
        </div>

        <h3 className="font-serif text-xl font-medium leading-snug text-midnight">
          <Link
            href={`/cases/${item.id}`}
            className="transition-colors hover:text-champagne"
          >
            {displayTitle}
          </Link>
        </h3>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-mutedslate">
          {item.court_name && (
            <span className="inline-flex items-center gap-1.5">
              <Landmark className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
              {item.court_name}
            </span>
          )}
          {item.case_number && (
            <span className="font-data font-medium text-midnight/80">
              No. {item.case_number}
            </span>
          )}
          {item.case_for && (
            <span className="inline-flex items-center rounded-sm border border-champagne/40 bg-ivory px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-midnight">
              For: {item.case_for}
            </span>
          )}
          {item.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
              {item.location}
            </span>
          )}
        </div>

        {hasHearingDates && (
          <div className="mt-4 space-y-1 rounded-sm border border-midnight/10 bg-ivory/70 px-3.5 py-2.5 text-xs">
            {item.next_hearing_date && (
              <p className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-medium text-mutedslate">
                  <CalendarClock className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
                  Next Hearing
                </span>
                <span className="font-data font-semibold text-midnight">
                  {formatShortDate(item.next_hearing_date)}
                </span>
              </p>
            )}
            {item.current_hearing_date && (
              <p className="flex items-center justify-between gap-2">
                <span className="text-mutedslate">Current Hearing</span>
                <span className="font-data font-medium text-midnight/85">
                  {formatShortDate(item.current_hearing_date)}
                </span>
              </p>
            )}
            {!item.next_hearing_date && item.previous_hearing_date && (
              <p className="flex items-center justify-between gap-2">
                <span className="text-mutedslate">Previous Hearing</span>
                <span className="font-data font-medium text-midnight/85">
                  {formatShortDate(item.previous_hearing_date)}
                </span>
              </p>
            )}
          </div>
        )}

        {item.summary && (
          <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-mutedslate">
            {item.summary}
          </p>
        )}

        {item.outcome && (
          <div className="mt-4 border-l-2 border-champagne bg-ivory/80 px-3.5 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
              Recorded Disposition
            </p>
            <p className="mt-0.5 text-xs font-medium text-midnight">
              {item.outcome}
            </p>
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-midnight/10 pt-4">
        <Link
          href={`/cases/${item.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-midnight transition-colors hover:text-champagne"
        >
          Case Brief
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>

        {hasSafePdf && item.pdf_url && (
          <a
            href={item.pdf_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-sm border border-midnight/15 bg-ivory px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-midnight transition-colors hover:border-champagne hover:bg-midnight hover:text-ivory"
          >
            <FileDown className="h-3.5 w-3.5 text-champagne" />
            Judgment PDF
          </a>
        )}
      </div>
    </article>
  );
}

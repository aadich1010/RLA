"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import {
  Search,
  Landmark,
  CalendarClock,
  Gavel,
  Clock,
  ShieldAlert,
  CheckCircle2,
  ExternalLink,
  Info,
} from "lucide-react";
import { COURTS } from "@/config/courts";
import { trackCaseLookupSchema, type TrackCaseLookupInput } from "@/lib/validations";
import type { CaseTrackApiResponse } from "@/types";
import { formatDateTime, formatRelativeTime, parseCaseNumberAndYear } from "@/lib/utils/format";

export function CaseTrackerForm() {
  const [result, setResult] = useState<CaseTrackApiResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TrackCaseLookupInput>({
    resolver: zodResolver(trackCaseLookupSchema),
    defaultValues: {
      court: "LHC",
      caseNumber: "",
      year: String(new Date().getFullYear()),
    },
  });

  const caseNumberField = register("caseNumber", {
    onChange: (event) => {
      const value = String(event.target.value ?? "");
      if (/\/\s*(\d{2}|\d{4})\s*$/.test(value)) {
        const parsed = parseCaseNumberAndYear(value);
        setValue("year", parsed.caseYear, { shouldValidate: true });
      }
    },
  });

  async function onSubmit(values: TrackCaseLookupInput) {
    setApiError(null);
    setResult(null);

    try {
      const response = await fetch("/api/track-case", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = (await response.json()) as CaseTrackApiResponse & {
        error?: string;
      };

      if (!response.ok) {
        setApiError(
          payload.error || "Unable to search court records at this time."
        );
        return;
      }

      setResult(payload);
    } catch {
      setApiError("Network error while connecting to the case tracking service.");
    }
  }

  return (
    <div className="space-y-8">
      {/* Search Card */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="surface-card p-6 sm:p-8"
      >
        <div className="mb-6 border-b border-midnight/10 pb-5">
          <p className="editorial-kicker mb-2">Client Matter Lookup</p>
          <h2 className="font-serif text-2xl font-medium text-midnight">
            Search Court Case Status
          </h2>
          <p className="mt-1.5 text-sm text-mutedslate">
            Select the relevant court forum and enter your exact case number and
            institution year to retrieve the latest tracked status.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="tracker-court" className="form-label">
              Court Forum <span className="text-red-800">*</span>
            </label>
            <select
              id="tracker-court"
              className="form-input"
              aria-invalid={Boolean(errors.court)}
              {...register("court")}
            >
              {COURTS.map((court) => (
                <option key={court.code} value={court.code}>
                  {court.name}
                </option>
              ))}
            </select>
            {errors.court && (
              <p className="mt-1.5 text-xs text-red-800">{errors.court.message}</p>
            )}
          </div>

          <div className="md:col-span-4">
            <label htmlFor="tracker-case-number" className="form-label">
              Case Number <span className="text-red-800">*</span>
            </label>
            <input
              id="tracker-case-number"
              type="text"
              placeholder="e.g., 62386/26, 12470, or C.P.L.A.1283/2026"
              className="form-input font-data"
              aria-invalid={Boolean(errors.caseNumber)}
              {...caseNumberField}
            />
            {errors.caseNumber && (
              <p className="mt-1.5 text-xs text-red-800">
                {errors.caseNumber.message}
              </p>
            )}
          </div>

          <div className="md:col-span-3">
            <label htmlFor="tracker-year" className="form-label">
              Case Year <span className="text-red-800">*</span>
            </label>
            <input
              id="tracker-year"
              type="text"
              inputMode="numeric"
              maxLength={4}
              placeholder="2026"
              className="form-input font-data"
              aria-invalid={Boolean(errors.year)}
              {...register("year")}
            />
            {errors.year && (
              <p className="mt-1.5 text-xs text-red-800">{errors.year.message}</p>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-midnight/10 pt-5">
          <p className="text-xs text-mutedslate">
            Cached external portal queries refresh automatically after 12 hours;
            clerk-maintained records display their verification timestamp.
          </p>
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-navy px-7 py-3.5"
          >
            <Search className="h-4 w-4 text-champagne" />
            {isSubmitting ? "Checking Records..." : "Track Case Status"}
          </button>
        </div>
      </form>

      {/* Error Banner */}
      {apiError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-sm border border-red-900/25 bg-red-50/70 p-5 text-sm text-red-950"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-800" />
          <div>
            <p className="font-semibold">Lookup Request Error</p>
            <p className="mt-1 text-red-900/80">{apiError}</p>
          </div>
        </div>
      )}

      {/* Found Case Record */}
      {result && result.found && result.record && (
        <section
          aria-label="Tracked Case Details"
          className="surface-card overflow-hidden"
        >
          {/* Header & Data Provenance Strip */}
          <div className="border-b border-champagne/25 bg-midnight px-6 py-6 text-ivory sm:px-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
                  {result.record.court_name}
                </p>
                <h3 className="mt-1.5 font-serif text-2xl font-medium text-ivory">
                  {result.record.case_title ||
                    `Case No. ${result.record.case_number} / ${result.record.case_year}`}
                </h3>
                <p className="mt-1 font-data text-sm text-ivory/75">
                  Case No. {result.record.case_number} &bull; Year{" "}
                  {result.record.case_year}
                </p>
              </div>

              <div className="flex flex-col items-start gap-2 sm:items-end">
                {result.isManualRecord ? (
                  <span className="inline-flex items-center gap-1.5 rounded-sm border border-champagne/50 bg-champagne/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-champagne">
                    <Info className="h-3.5 w-3.5" />
                    Clerk-Maintained Record
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {result.source === "live_court_portal"
                      ? "Live Court Portal Sync"
                      : "Verified Cached Portal Data"}
                  </span>
                )}
                {result.record.case_status && (
                  <span className="rounded-sm bg-white/10 px-3 py-1 text-xs font-medium text-ivory">
                    Status: {result.record.case_status}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Transparency Notice Banner */}
          <div
            className={
              result.liveVerificationAvailable
                ? "border-b border-emerald-800/15 bg-emerald-50/70 px-6 py-3.5 text-xs text-emerald-950 sm:px-8"
                : "border-b border-amber-800/20 bg-amber-50/80 px-6 py-3.5 text-xs text-amber-950 sm:px-8"
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="leading-relaxed">{result.notice}</p>
              {result.officialPortalUrl && (
                <a
                  href={result.officialPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 font-semibold underline underline-offset-4 hover:opacity-80"
                >
                  Official Court Portal
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          {/* Structured Case Metadata Grid */}
          <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-8 lg:grid-cols-3">
            <div className="rounded-sm border border-midnight/10 bg-ivory/60 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                Petitioner vs. Respondent
              </p>
              <p className="mt-2 text-sm font-semibold text-midnight">
                {result.record.petitioner_vs_respondent || "Pending clerk entry"}
              </p>
            </div>

            <div className="rounded-sm border border-midnight/10 bg-ivory/60 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                <CalendarClock className="h-3.5 w-3.5 text-champagne" />
                Hearing Date
              </p>
              <p className="mt-2 font-data text-sm font-semibold text-midnight">
                {result.record.next_hearing_date || "To be fixed / awaiting cause list"}
              </p>
            </div>

            <div className="rounded-sm border border-midnight/10 bg-ivory/60 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                <Gavel className="h-3.5 w-3.5 text-champagne" />
                Hon&apos;ble Bench / Judge
              </p>
              <p className="mt-2 text-sm font-semibold text-midnight">
                {result.record.bench_judge || "Bench assignment pending"}
              </p>
            </div>

            <div className="rounded-sm border border-midnight/10 bg-ivory/60 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                <Landmark className="h-3.5 w-3.5 text-champagne" />
                Forum &amp; Current Stage
              </p>
              <p className="mt-2 text-sm font-medium text-midnight">
                {result.record.case_status || "Active / Under Adjudication"}
              </p>
            </div>

            <div className="rounded-sm border border-midnight/10 bg-ivory/60 p-4 sm:col-span-2">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                <Clock className="h-3.5 w-3.5 text-champagne" />
                Last Synchronized / Verified
              </p>
              <p className="mt-2 font-data text-sm font-medium text-midnight">
                {formatDateTime(result.record.last_synced_at || result.record.updated_at)}{" "}
                <span className="font-sans text-xs text-mutedslate">
                  ({formatRelativeTime(result.record.last_synced_at || result.record.updated_at)})
                </span>
              </p>
              {result.cacheValidUntil && (
                <p className="mt-1 font-data text-xs text-mutedslate">
                  Cache window valid until {formatDateTime(result.cacheValidUntil)}
                </p>
              )}
            </div>
          </div>

          {result.record.clerk_notes && (
            <div className="border-t border-midnight/10 bg-ivory/40 px-6 py-4 sm:px-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                Chambers Clerk Update
              </p>
              <p className="mt-1 text-sm text-midnight">
                {result.record.clerk_notes}
              </p>
            </div>
          )}

          {result.additionalMatches && result.additionalMatches.length > 0 && (
            <div className="border-t border-midnight/10 bg-white px-6 py-6 sm:px-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-champagne">
                Related Matching Entries ({result.additionalMatches.length})
              </p>
              <p className="mt-1 text-xs text-mutedslate">
                Multiple case categories or applications matched this case number on the court portal:
              </p>
              <div className="mt-4 overflow-x-auto rounded-sm border border-midnight/10">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-midnight/10 bg-ivory/80 text-[10px] uppercase tracking-wider text-mutedslate">
                      <th className="px-4 py-2.5">Case #</th>
                      <th className="px-4 py-2.5">Parties</th>
                      <th className="px-4 py-2.5">Bench / Judge</th>
                      <th className="px-4 py-2.5">Hearing Date</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-midnight/10">
                    {result.additionalMatches.map((m, idx) => (
                      <tr key={`${m.caseTitle}-${idx}`} className="hover:bg-ivory/40">
                        <td className="px-4 py-3 font-data font-semibold text-midnight">
                          {m.caseTitle}
                        </td>
                        <td className="px-4 py-3 text-midnight">
                          {m.petitionerVsRespondent}
                        </td>
                        <td className="px-4 py-3 text-mutedslate">
                          {m.benchJudge}
                        </td>
                        <td className="px-4 py-3 font-data text-midnight">
                          {m.hearingDate}
                        </td>
                        <td className="px-4 py-3 text-midnight">
                          {m.caseStatus}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Not Found State */}
      {result && !result.found && (
        <div className="surface-card p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-sm border border-champagne/40 bg-ivory text-champagne">
            <Info className="h-5 w-5" />
          </div>
          <h3 className="font-serif text-xl font-medium text-midnight">
            No Matching Record Found
          </h3>
          <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-mutedslate">
            {result.notice}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {result.officialPortalUrl && (
              <a
                href={result.officialPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-navy px-5 py-2.5"
              >
                Visit Official Court Portal
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <Link href="/contact" className="btn-navy px-5 py-2.5">
              Contact Our Chambers Clerk
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

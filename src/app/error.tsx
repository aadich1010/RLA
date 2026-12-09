"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Application Error Boundary]", error.digest || "runtime_error");
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ivory px-6 py-24 text-center text-midnight">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-sm border border-red-900/20 bg-red-50 text-red-900">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <p className="editorial-kicker mb-3">Service Interruption</p>
      <h1 className="font-serif text-3xl font-medium text-midnight sm:text-4xl">
        An Unexpected Error Occurred
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-mutedslate">
        We encountered an interruption while rendering this page. Please retry
        or return to the Rehmat Law Associates homepage.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <button type="button" onClick={reset} className="btn-navy">
          <RefreshCw className="h-4 w-4 text-champagne" />
          Retry Page
        </button>
        <Link href="/" className="btn-outline-navy">
          Return Home
        </Link>
      </div>
    </main>
  );
}

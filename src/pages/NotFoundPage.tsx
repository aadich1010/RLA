import { Link } from "react-router-dom";
import { Scale, ArrowLeft } from "lucide-react";
import { usePageMeta } from "@/lib/seo/usePageMeta";

export function NotFoundPage() {
  usePageMeta({ title: "Page Not Found", noIndex: true });

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-midnight px-6 py-24 text-center text-ivory">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-sm border border-champagne/40 bg-navy text-champagne">
        <Scale className="h-6 w-6" />
      </div>
      <p className="editorial-kicker mb-3">Error 404</p>
      <h1 className="font-serif text-4xl font-medium text-ivory sm:text-5xl">
        Page Not Found
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-ivory/70">
        The legal resource or page you requested could not be located. Return to
        our chambers homepage or browse our practice areas.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link to="/" className="btn-gold">
          <ArrowLeft className="h-4 w-4" />
          Return Home
        </Link>
        <Link to="/contact" className="btn-outline-light">
          Contact Chambers
        </Link>
      </div>
    </main>
  );
}

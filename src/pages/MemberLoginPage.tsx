import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Pencil, Scale, ShieldCheck } from "lucide-react";
import { MemberLoginForm } from "@/components/editor/MemberLoginForm";
import { fetchMemberSessionApi } from "@/lib/api/client";
import { usePageMeta } from "@/lib/seo/usePageMeta";

export function MemberLoginPage() {
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next") ?? undefined;
  const [existingEditor, setExistingEditor] = useState<{
    fullName: string;
    email: string;
    role: string;
  } | null>(null);

  usePageMeta({
    title: "DevOps | Live Website Editor",
    noIndex: true,
  });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetchMemberSessionApi();
        if (!cancelled && res.active && res.editor) {
          setExistingEditor(res.editor);
        }
      } catch {
        // Ignore if not signed in
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="flex min-h-[100dvh] flex-col justify-between bg-midnight px-4 py-4 text-ivory sm:px-6 sm:py-5">
      <div className="mx-auto w-full max-w-md shrink-0">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-ivory/65 transition-colors hover:text-champagne"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Website
        </Link>
      </div>

      <div className="mx-auto my-auto w-full max-w-md py-4">
        <div className="mb-4 text-center">
          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-sm border border-champagne/55 bg-navy text-champagne">
            <Scale className="h-5 w-5" />
          </div>
          <p className="editorial-kicker mb-1 justify-center text-[10px]">
            Live Content Editor
          </p>
          <h1 className="font-serif text-2xl font-medium leading-tight text-ivory sm:text-[1.75rem]">
            DevOps
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-ivory/70">
            Sign in to open the full website with live inline editing enabled
            for headings, cards, text boxes, buttons, and every content section.
          </p>
        </div>

        <div className="rounded-sm border border-champagne/30 bg-white p-5 text-midnight shadow-editorial-lg sm:p-6">
          <MemberLoginForm
            redirectTo={nextPath}
            existingEditor={existingEditor}
          />

          <div className="mt-4 space-y-2 border-t border-midnight/10 pt-3 text-[11px] leading-snug text-mutedslate">
            <div className="flex items-start gap-2">
              <Pencil className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne" />
              <p>
                Once signed in, click any text or text box directly on the
                website to edit and publish updates instantly.
              </p>
            </div>
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne" />
              <p>
                Strictly restricted to authorized Live Website Editor accounts
                with brute-force lockout protection and CSRF verification.
              </p>
            </div>
          </div>
        </div>
      </div>

      <p className="shrink-0 text-center text-[11px] text-ivory/40">
        &copy; {new Date().getFullYear()} Rehmat Law Associates &bull; Lahore,
        Pakistan
      </p>
    </main>
  );
}

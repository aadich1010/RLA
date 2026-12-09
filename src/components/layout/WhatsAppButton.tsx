"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/utils/format";

interface WhatsAppButtonProps {
  whatsappNumber: string;
  firmName: string;
}

export function WhatsAppButton({ whatsappNumber, firmName }: WhatsAppButtonProps) {
  const whatsappUrl = buildWhatsAppUrl(
    whatsappNumber,
    `Assalam-o-Alaikum ${firmName}, I would like to request a confidential legal consultation.`
  );

  const sharedClasses =
    "group fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-full border border-emerald-400/30 bg-[#1F8A4C] px-4 py-3 text-white shadow-editorial-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#19723E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-2 sm:bottom-7 sm:right-7 sm:px-5";

  if (whatsappUrl) {
    return (
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Consult via WhatsApp"
        className={sharedClasses}
      >
        <MessageCircle className="h-5 w-5 shrink-0 fill-white/15" aria-hidden="true" />
        <span className="hidden text-xs font-semibold uppercase tracking-[0.12em] sm:inline">
          WhatsApp Counsel
        </span>
      </a>
    );
  }

  // Graceful fallback until verified WhatsApp number is configured in Admin Settings
  return (
    <Link
      href="/contact"
      aria-label="Schedule a Consultation"
      className={sharedClasses}
    >
      <MessageCircle className="h-5 w-5 shrink-0 fill-white/15" aria-hidden="true" />
      <span className="hidden text-xs font-semibold uppercase tracking-[0.12em] sm:inline">
        Consult Now
      </span>
    </Link>
  );
}

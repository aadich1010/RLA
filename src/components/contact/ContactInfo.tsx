import { MapPin, Phone, Mail, Clock, MessageCircle, Info } from "lucide-react";
import type { ResolvedFirmConfig } from "@/types";
import { buildTelUrl, buildWhatsAppUrl } from "@/lib/utils/format";
import { isSafeGoogleMapsEmbedUrl } from "@/lib/utils/sanitize";

interface ContactInfoProps {
  config: ResolvedFirmConfig;
}

export function ContactInfo({ config }: ContactInfoProps) {
  const telUrl = buildTelUrl(config.phone);
  const whatsappUrl = buildWhatsAppUrl(
    config.whatsappNumber,
    `Assalam-o-Alaikum ${config.firmName}, I would like to schedule a confidential consultation.`
  );
  const safeMapUrl = isSafeGoogleMapsEmbedUrl(config.googleMapsEmbedUrl)
    ? config.googleMapsEmbedUrl
    : null;

  return (
    <div className="space-y-6">
      <div className="rounded-sm border border-champagne/25 bg-midnight p-7 text-ivory shadow-editorial sm:p-8">
        <p className="editorial-kicker mb-3">Lahore Chambers</p>
        <h2 className="font-serif text-2xl font-medium text-ivory">
          Direct Chambers Contact
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-ivory/70">
          Consultations are conducted in-person at our Lahore chambers or via
          scheduled video conference for domestic and overseas clients.
        </p>

        <ul className="mt-7 space-y-5 text-sm">
          <li className="flex items-start gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/30 bg-navy text-champagne">
              <MapPin className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-champagne">
                Office Address
              </p>
              <p className="mt-1 text-ivory/85">{config.officeAddress}</p>
            </div>
          </li>

          <li className="flex items-start gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/30 bg-navy text-champagne">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-champagne">
                Consultation Hours
              </p>
              <p className="mt-1 text-ivory/85">{config.officeHours}</p>
            </div>
          </li>

          <li className="flex items-start gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/30 bg-navy text-champagne">
              <Phone className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-champagne">
                Direct Telephone
              </p>
              {config.phone && telUrl ? (
                <a
                  href={telUrl}
                  className="mt-1 inline-block font-data text-ivory transition-colors hover:text-champagne"
                >
                  {config.phone}
                </a>
              ) : (
                <p className="mt-1 text-xs text-ivory/60">
                  Direct phone number configurable in Admin Settings
                </p>
              )}
            </div>
          </li>

          <li className="flex items-start gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/30 bg-navy text-champagne">
              <Mail className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-champagne">
                Official Email
              </p>
              {config.email ? (
                <a
                  href={`mailto:${config.email}`}
                  className="mt-1 inline-block text-ivory transition-colors hover:text-champagne"
                >
                  {config.email}
                </a>
              ) : (
                <p className="mt-1 text-xs text-ivory/60">
                  Official email address configurable in Admin Settings
                </p>
              )}
            </div>
          </li>
        </ul>

        <div className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6">
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-sm bg-[#1F8A4C] px-5 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-[#19723E]"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Consultation
            </a>
          )}
          {telUrl && (
            <a href={telUrl} className="btn-outline-light justify-center py-3">
              <Phone className="h-4 w-4 text-champagne" />
              Call Chambers Directly
            </a>
          )}
        </div>
      </div>

      {/* Google Maps Embed (renders verified iframe URL when configured) */}
      <div className="surface-card overflow-hidden">
        <div className="border-b border-midnight/10 bg-ivory/70 px-5 py-3.5">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-midnight">
            Chambers Location Map
          </p>
        </div>
        {safeMapUrl ? (
          <div className="aspect-[16/10] w-full">
            <iframe
              src={safeMapUrl}
              title={`${config.firmName} Location in Lahore`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full w-full border-0"
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
            <Info className="mb-2.5 h-5 w-5 text-champagne" />
            <p className="text-sm font-medium text-midnight">
              Lahore, Punjab, Pakistan
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-mutedslate">
              Add your verified Google Maps Embed URL in Admin Settings or{" "}
              <code className="font-data text-midnight">
                NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL
              </code>{" "}
              to display an interactive location map here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

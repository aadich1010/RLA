import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Save, ShieldCheck } from "lucide-react";
import { siteSettingsSchema, type SiteSettingsInput } from "@/lib/validations";
import { updateSiteSettingsApi } from "@/lib/api/client";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import type { ResolvedFirmConfig } from "@/types";

interface SettingsManagerProps {
  initialConfig: ResolvedFirmConfig;
}

export function SettingsManager({ initialConfig }: SettingsManagerProps) {
  const { refreshSiteData } = useSiteConfig();
  const { bumpDataRevision } = useAdminAuth();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SiteSettingsInput>({
    resolver: zodResolver(siteSettingsSchema),
    defaultValues: {
      firmName: initialConfig.firmName,
      tagline: initialConfig.tagline,
      phone: initialConfig.phone,
      whatsappNumber: initialConfig.whatsappNumber,
      email: initialConfig.email,
      officeAddress: initialConfig.officeAddress,
      officeHours: initialConfig.officeHours,
      googleMapsEmbedUrl: initialConfig.googleMapsEmbedUrl,
      linkedinUrl: initialConfig.linkedinUrl,
      facebookUrl: initialConfig.facebookUrl,
      xUrl: initialConfig.xUrl,
      youtubeChannelUrl: initialConfig.youtubeChannelUrl,
      seoDefaultTitle: initialConfig.seoDefaultTitle,
      seoDefaultDescription: initialConfig.seoDefaultDescription,
      verificationNotice: initialConfig.verificationNotice,
    },
  });

  async function onSubmit(values: SiteSettingsInput) {
    const res = await updateSiteSettingsApi(values);
    if (!res.success) {
      toast.error(res.error || "Unable to save settings.");
      return;
    }
    toast.success("Firm configuration updated across public pages.");
    await refreshSiteData();
    bumpDataRevision();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-8">
      <div className="flex items-start gap-3 rounded-sm border border-champagne/40 bg-white p-4 text-xs text-mutedslate">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
        <p>
          All firm contact coordinates, WhatsApp number, social links, and SEO
          defaults are stored securely in{" "}
          <code className="font-data text-midnight">site_settings</code>{" "}
          and protected behind server-verified administrator authorization. Only
          enter verified firm credentials.
        </p>
      </div>

      {/* Firm Identity & Contact */}
      <div className="surface-card p-6 sm:p-8">
        <h2 className="font-serif text-xl font-medium text-midnight">
          Firm Identity &amp; Chambers Contact
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="set-firm-name" className="form-label">
              Firm Name *
            </label>
            <input id="set-firm-name" className="form-input" {...register("firmName")} />
            {errors.firmName && (
              <p className="mt-1 text-xs text-red-800">{errors.firmName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="set-email" className="form-label">
              Official Contact Email
            </label>
            <input
              id="set-email"
              type="email"
              placeholder="counsel@rehmatlaw.pk"
              className="form-input"
              {...register("email")}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-800">{errors.email.message}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="set-tagline" className="form-label">
              Brand Tagline *
            </label>
            <input id="set-tagline" className="form-input" {...register("tagline")} />
            {errors.tagline && (
              <p className="mt-1 text-xs text-red-800">{errors.tagline.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="set-phone" className="form-label">
              Chambers Telephone
            </label>
            <input
              id="set-phone"
              placeholder="+92 42 00000000"
              className="form-input font-data"
              {...register("phone")}
            />
          </div>

          <div>
            <label htmlFor="set-whatsapp" className="form-label">
              WhatsApp Consultation Number (With Country Code)
            </label>
            <input
              id="set-whatsapp"
              placeholder="923001234567"
              className="form-input font-data"
              {...register("whatsappNumber")}
            />
            {errors.whatsappNumber && (
              <p className="mt-1 text-xs text-red-800">
                {errors.whatsappNumber.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="set-hours" className="form-label">
              Office Hours *
            </label>
            <input id="set-hours" className="form-input" {...register("officeHours")} />
          </div>

          <div>
            <label htmlFor="set-maps" className="form-label">
              Google Maps Embed URL
            </label>
            <input
              id="set-maps"
              type="url"
              placeholder="https://www.google.com/maps/embed?pb=..."
              className="form-input"
              {...register("googleMapsEmbedUrl")}
            />
            {errors.googleMapsEmbedUrl && (
              <p className="mt-1 text-xs text-red-800">
                {errors.googleMapsEmbedUrl.message}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="set-address" className="form-label">
              Lahore Chambers Address *
            </label>
            <textarea
              id="set-address"
              rows={2}
              className="form-input"
              {...register("officeAddress")}
            />
            {errors.officeAddress && (
              <p className="mt-1 text-xs text-red-800">
                {errors.officeAddress.message}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Social Links */}
      <div className="surface-card p-6 sm:p-8">
        <h2 className="font-serif text-xl font-medium text-midnight">
          Official Social Profiles
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="set-linkedin" className="form-label">
              LinkedIn URL
            </label>
            <input id="set-linkedin" type="url" className="form-input" {...register("linkedinUrl")} />
          </div>
          <div>
            <label htmlFor="set-youtube" className="form-label">
              YouTube Channel URL
            </label>
            <input id="set-youtube" type="url" className="form-input" {...register("youtubeChannelUrl")} />
          </div>
          <div>
            <label htmlFor="set-facebook" className="form-label">
              Facebook URL
            </label>
            <input id="set-facebook" type="url" className="form-input" {...register("facebookUrl")} />
          </div>
          <div>
            <label htmlFor="set-x" className="form-label">
              X (Twitter) URL
            </label>
            <input id="set-x" type="url" className="form-input" {...register("xUrl")} />
          </div>
        </div>
      </div>

      {/* Technical SEO Defaults */}
      <div className="surface-card p-6 sm:p-8">
        <h2 className="font-serif text-xl font-medium text-midnight">
          SEO Defaults &amp; Legal Disclosure Notice
        </h2>
        <div className="mt-6 space-y-5">
          <div>
            <label htmlFor="set-seo-title" className="form-label">
              Default SEO Title *
            </label>
            <input id="set-seo-title" className="form-input" {...register("seoDefaultTitle")} />
            {errors.seoDefaultTitle && (
              <p className="mt-1 text-xs text-red-800">
                {errors.seoDefaultTitle.message}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="set-seo-desc" className="form-label">
              Default Meta Description *
            </label>
            <textarea
              id="set-seo-desc"
              rows={3}
              className="form-input"
              {...register("seoDefaultDescription")}
            />
            {errors.seoDefaultDescription && (
              <p className="mt-1 text-xs text-red-800">
                {errors.seoDefaultDescription.message}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="set-notice" className="form-label">
              Footer Verification / Disclosure Notice
            </label>
            <input
              id="set-notice"
              className="form-input"
              {...register("verificationNotice")}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-4">
        {isDirty && (
          <span className="text-xs text-amber-800">Unsaved changes</span>
        )}
        <button type="submit" disabled={isSubmitting} className="btn-navy px-7 py-3.5">
          <Save className="h-4 w-4 text-champagne" />
          {isSubmitting ? "Saving Configuration..." : "Save Firm Settings"}
        </button>
      </div>
    </form>
  );
}

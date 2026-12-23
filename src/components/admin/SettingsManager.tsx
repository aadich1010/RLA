import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowUpRight, CheckCircle2, Save, ShieldCheck } from "lucide-react";
import { siteSettingsSchema, type SiteSettingsInput } from "@/lib/validations";
import { updateSiteSettingsApi } from "@/lib/api/client";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { normalizeExternalUrl } from "@/lib/utils/sanitize";
import { cn } from "@/lib/utils/cn";
import {
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  TikTokIcon,
  XSocialIcon,
  YouTubeIcon,
  resolveSocialProfiles,
} from "@/components/social/SocialProfiles";
import type { ResolvedFirmConfig } from "@/types";

const SOCIAL_PROFILE_FIELDS = [
  {
    id: "set-linkedin",
    name: "linkedinUrl",
    label: "LinkedIn URL",
    placeholder: "https://www.linkedin.com/company/rehmat-law-associates",
    badgeClass: "bg-[#0A66C2]",
    Icon: LinkedInIcon,
  },
  {
    id: "set-youtube",
    name: "youtubeChannelUrl",
    label: "YouTube Channel URL",
    placeholder: "https://www.youtube.com/@rehmatlawassociates",
    badgeClass: "bg-[#FF0000]",
    Icon: YouTubeIcon,
  },
  {
    id: "set-facebook",
    name: "facebookUrl",
    label: "Facebook URL",
    placeholder: "https://www.facebook.com/rehmatlawassociates",
    badgeClass: "bg-[#1877F2]",
    Icon: FacebookIcon,
  },
  {
    id: "set-x",
    name: "xUrl",
    label: "X (Twitter) URL",
    placeholder: "https://x.com/rehmatlaw",
    badgeClass: "bg-[#0A1128]",
    Icon: XSocialIcon,
  },
  {
    id: "set-instagram",
    name: "instagramUrl",
    label: "Instagram URL",
    placeholder: "https://www.instagram.com/rehmatlawassociates",
    badgeClass: "bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF]",
    Icon: InstagramIcon,
  },
  {
    id: "set-tiktok",
    name: "tiktokUrl",
    label: "TikTok URL",
    placeholder: "https://www.tiktok.com/@rehmatlawassociates",
    badgeClass: "bg-[#111827]",
    Icon: TikTokIcon,
  },
] as const;

interface SettingsManagerProps {
  initialConfig: ResolvedFirmConfig;
}

export function SettingsManager({ initialConfig }: SettingsManagerProps) {
  const { refreshSiteData } = useSiteConfig();
  const { bumpDataRevision } = useAdminAuth();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SiteSettingsInput>({
    resolver: zodResolver(siteSettingsSchema),
    defaultValues: {
      firmName: initialConfig.firmName,
      tagline: initialConfig.tagline,
      phone: initialConfig.phone,
      email: initialConfig.email,
      officeAddress: initialConfig.officeAddress,
      officeHours: initialConfig.officeHours,
      googleMapsEmbedUrl: initialConfig.googleMapsEmbedUrl,
      linkedinUrl: initialConfig.linkedinUrl,
      facebookUrl: initialConfig.facebookUrl,
      xUrl: initialConfig.xUrl,
      youtubeChannelUrl: initialConfig.youtubeChannelUrl,
      instagramUrl: initialConfig.instagramUrl,
      tiktokUrl: initialConfig.tiktokUrl,
      seoDefaultTitle: initialConfig.seoDefaultTitle,
      seoDefaultDescription: initialConfig.seoDefaultDescription,
      verificationNotice: initialConfig.verificationNotice,
    },
  });

  const watchedFirmName = watch("firmName");
  const watchedLinkedin = watch("linkedinUrl");
  const watchedYoutube = watch("youtubeChannelUrl");
  const watchedFacebook = watch("facebookUrl");
  const watchedX = watch("xUrl");
  const watchedInstagram = watch("instagramUrl");
  const watchedTiktok = watch("tiktokUrl");
  const watchedSeoTitle = watch("seoDefaultTitle") ?? "";
  const watchedSeoDesc = watch("seoDefaultDescription") ?? "";

  const watchedSocialValues = {
    linkedinUrl: watchedLinkedin ?? "",
    youtubeChannelUrl: watchedYoutube ?? "",
    facebookUrl: watchedFacebook ?? "",
    xUrl: watchedX ?? "",
    instagramUrl: watchedInstagram ?? "",
    tiktokUrl: watchedTiktok ?? "",
  };

  const previewProfiles = resolveSocialProfiles({
    firmName: watchedFirmName || initialConfig.firmName,
    ...watchedSocialValues,
  });

  async function onSubmit(values: SiteSettingsInput) {
    const normalizedPayload: SiteSettingsInput = {
      ...values,
      linkedinUrl: normalizeExternalUrl(values.linkedinUrl),
      facebookUrl: normalizeExternalUrl(values.facebookUrl),
      xUrl: normalizeExternalUrl(values.xUrl),
      youtubeChannelUrl: normalizeExternalUrl(values.youtubeChannelUrl),
      instagramUrl: normalizeExternalUrl(values.instagramUrl),
      tiktokUrl: normalizeExternalUrl(values.tiktokUrl),
    };

    const res = await updateSiteSettingsApi(normalizedPayload);
    if (!res.success) {
      toast.error(res.error || "Unable to save settings.");
      return;
    }
    toast.success("Firm configuration & social links updated across public pages.");
    await refreshSiteData(true);
    bumpDataRevision();
  }

  function onInvalid(formErrors: FieldErrors<SiteSettingsInput>) {
    const firstError = Object.values(formErrors).find((item) => item?.message);
    toast.error(
      firstError?.message || "Please review the highlighted fields before saving."
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit, onInvalid)}
      noValidate
      className="space-y-8"
    >
      <div className="flex items-start gap-3 rounded-sm border border-champagne/40 bg-white p-4 text-xs text-mutedslate">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
        <p>
          All firm contact coordinates, social links, and SEO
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
            <label htmlFor="set-hours" className="form-label">
              Office Hours *
            </label>
            <input id="set-hours" className="form-input" {...register("officeHours")} />
          </div>

          <div className="sm:col-span-2">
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
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-serif text-xl font-medium text-midnight">
              Official Social Profiles
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-mutedslate">
              Add any social profile URL below and save — it will automatically
              link with the social media buttons at the bottom of the Home
              Screen and Footer.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-sm border border-champagne/40 bg-ivory px-2.5 py-1 text-[11px] font-medium text-midnight">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
            {previewProfiles.filter((p) => p.isLinked).length} of{" "}
            {previewProfiles.length} buttons linked
          </span>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {SOCIAL_PROFILE_FIELDS.map((field) => {
            const Icon = field.Icon;
            const fieldError = errors[field.name];
            const isValidLink =
              normalizeExternalUrl(watchedSocialValues[field.name]) !== "";

            return (
              <div key={field.id}>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor={field.id}
                    className="form-label mb-0 inline-flex items-center gap-2"
                  >
                    <span
                      className={cn(
                        "inline-flex h-5 w-5 items-center justify-center rounded-sm text-white",
                        field.badgeClass
                      )}
                    >
                      <Icon className="h-3 w-3" />
                    </span>
                    {field.label}
                  </label>
                  <span
                    className={cn(
                      "rounded-sm px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em]",
                      isValidLink
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-midnight/5 text-mutedslate"
                    )}
                  >
                    {isValidLink ? "Linked" : "Not linked"}
                  </span>
                </div>
                <input
                  id={field.id}
                  type="text"
                  inputMode="url"
                  placeholder={field.placeholder}
                  className="form-input"
                  {...register(field.name)}
                />
                {fieldError && (
                  <p className="mt-1 text-xs text-red-800">
                    {fieldError.message}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Live Preview of Home Screen Social Buttons */}
        <div className="mt-6 rounded-sm border border-midnight/10 bg-ivory/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-midnight/80">
              Live Home Screen Button Status
            </p>
            <p className="text-[11px] text-mutedslate">
              Linked channels automatically activate on the Home Screen and Footer.
            </p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {previewProfiles.map((profile) => {
              const Icon = profile.Icon;
              return (
                <span
                  key={profile.id}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-sm border px-2.5 py-1.5 text-xs font-medium transition-colors",
                    profile.isLinked
                      ? "border-emerald-300/80 bg-white text-midnight shadow-sm"
                      : "border-midnight/10 bg-white/60 text-mutedslate opacity-70"
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex h-5 w-5 items-center justify-center rounded-sm text-white",
                      profile.badgeClass
                    )}
                  >
                    <Icon className="h-3 w-3" />
                  </span>
                  <span>{profile.shortLabel}</span>
                  {profile.isLinked && (
                    <ArrowUpRight className="h-3 w-3 text-emerald-700" />
                  )}
                </span>
              );
            })}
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
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="set-seo-title" className="form-label mb-0">
                Default SEO Title *
              </label>
              <span
                className={cn(
                  "font-data text-[11px] font-medium",
                  watchedSeoTitle.trim().length <= 60
                    ? "text-emerald-700"
                    : "text-amber-700"
                )}
              >
                {watchedSeoTitle.trim().length} / 60 chars (Google ideal)
              </span>
            </div>
            <input id="set-seo-title" className="form-input" {...register("seoDefaultTitle")} />
            {errors.seoDefaultTitle && (
              <p className="mt-1 text-xs text-red-800">
                {errors.seoDefaultTitle.message}
              </p>
            )}
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="set-seo-desc" className="form-label mb-0">
                Default Meta Description *
              </label>
              <span
                className={cn(
                  "font-data text-[11px] font-medium",
                  watchedSeoDesc.trim().length <= 155
                    ? "text-emerald-700"
                    : "text-amber-700"
                )}
              >
                {watchedSeoDesc.trim().length} / 155 chars (Google ideal)
              </span>
            </div>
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

"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Lock, Send, CheckCircle2 } from "lucide-react";
import { inquiryFormSchema, type InquiryFormInput } from "@/lib/validations";
import { PRACTICE_AREA_NAMES } from "@/config/practice-areas";

interface ConsultationFormProps {
  defaultPracticeArea?: string;
}

export function ConsultationForm({ defaultPracticeArea = "" }: ConsultationFormProps) {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InquiryFormInput>({
    resolver: zodResolver(inquiryFormSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      email: "",
      practiceArea: defaultPracticeArea,
      message: "",
      website: "",
    },
  });

  async function onSubmit(values: InquiryFormInput) {
    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const data = (await response.json()) as {
        success?: boolean;
        message?: string;
        error?: string;
      };

      if (!response.ok || !data.success) {
        toast.error(
          data.error || "Unable to submit your consultation request. Please try again."
        );
        return;
      }

      toast.success(data.message || "Consultation request submitted successfully.");
      setSubmitted(true);
      reset();
    } catch {
      toast.error("Network error while submitting your consultation request.");
    }
  }

  if (submitted) {
    return (
      <div className="surface-card p-8 text-center sm:p-10">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-champagne/40 bg-ivory text-champagne">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h3 className="font-serif text-2xl font-medium text-midnight">
          Consultation Request Received
        </h3>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-mutedslate">
          Thank you for contacting Rehmat Law Associates. Your inquiry has been
          securely logged for confidential review by our legal team. We will
          reach out using your provided contact details.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="btn-outline-navy mt-7"
        >
          Submit Another Inquiry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="surface-card p-6 sm:p-8 lg:p-10"
    >
      <div className="mb-7 border-b border-midnight/10 pb-5">
        <p className="editorial-kicker mb-2">Confidential Intake</p>
        <h2 className="font-serif text-2xl font-medium text-midnight sm:text-3xl">
          Request a Legal Consultation
        </h2>
        <p className="mt-2 text-sm text-mutedslate">
          Provide an overview of your matter below. All submissions are handled
          with strict professional discretion.
        </p>
      </div>

      {/* Honeypot anti-spam field — invisible to human visitors */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website-field">Website</label>
        <input
          id="website-field"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          {...register("website")}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="fullName" className="form-label">
            Full Name <span className="text-red-800">*</span>
          </label>
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            className="form-input"
            aria-invalid={Boolean(errors.fullName)}
            {...register("fullName")}
          />
          {errors.fullName && (
            <p className="mt-1.5 text-xs text-red-800">{errors.fullName.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="phone" className="form-label">
            Phone / WhatsApp Number <span className="text-red-800">*</span>
          </label>
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+92 300 0000000"
            className="form-input font-data"
            aria-invalid={Boolean(errors.phone)}
            {...register("phone")}
          />
          {errors.phone && (
            <p className="mt-1.5 text-xs text-red-800">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="form-label">
            Email Address
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@organization.com"
            className="form-input"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
          {errors.email && (
            <p className="mt-1.5 text-xs text-red-800">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="practiceArea" className="form-label">
            Practice Area
          </label>
          <select
            id="practiceArea"
            className="form-input"
            {...register("practiceArea")}
          >
            <option value="">Select relevant legal domain</option>
            {PRACTICE_AREA_NAMES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
            <option value="Other Legal Matter">Other Legal Matter</option>
          </select>
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor="message" className="form-label">
          Brief Summary of Legal Matter <span className="text-red-800">*</span>
        </label>
        <textarea
          id="message"
          rows={5}
          placeholder="Outline the nature of your legal requirement, relevant forum (if any), and preferred time for consultation..."
          className="form-input resize-y"
          aria-invalid={Boolean(errors.message)}
          {...register("message")}
        />
        {errors.message && (
          <p className="mt-1.5 text-xs text-red-800">{errors.message.message}</p>
        )}
      </div>

      <div className="mt-6 flex items-start gap-2.5 rounded-sm border border-midnight/10 bg-ivory/80 p-3.5 text-xs leading-relaxed text-mutedslate">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-champagne" aria-hidden="true" />
        <p>
          <strong className="font-semibold text-midnight">Privacy Notice:</strong>{" "}
          Information submitted through this form is used solely to evaluate your
          consultation request and contact you. Submitting an inquiry does not
          create a formal advocate-client engagement until confirmed in writing.
          Avoid sharing highly sensitive court exhibits until requested by counsel.
        </p>
      </div>

      <div className="mt-6">
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-navy w-full py-4 sm:w-auto sm:px-8"
        >
          <Send className="h-4 w-4 text-champagne" />
          {isSubmitting ? "Submitting Request..." : "Submit Confidential Inquiry"}
        </button>
      </div>
    </form>
  );
}

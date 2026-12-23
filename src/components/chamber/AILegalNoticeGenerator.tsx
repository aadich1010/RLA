import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  FileSignature,
  FileText,
  MessageCircle,
  RotateCcw,
  Scale,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils/cn";

type DraftTypeKey =
  | "cheque-dishonour"
  | "rent-eviction"
  | "breach-of-contract"
  | "money-recovery";

interface NoticeTemplateConfig {
  readonly key: DraftTypeKey;
  readonly label: string;
  readonly shortLabel: string;
  readonly urduLabel: string;
  readonly statutoryHeading: string;
  readonly refPrefix: string;
  readonly defaultFact: string;
  readonly subjectLine: (city: string) => string;
  readonly legalClauses: (params: {
    sender: string;
    recipient: string;
    city: string;
    factOrAmount: string;
  }) => readonly string[];
  readonly complianceClause: (params: {
    sender: string;
    factOrAmount: string;
  }) => string;
}

const CHAMBER_WHATSAPP_NUMBER = "923004580897";

const NOTICE_TEMPLATES: readonly [
  NoticeTemplateConfig,
  ...NoticeTemplateConfig[],
] = [
  {
    key: "cheque-dishonour",
    label: "Cheque Dishonour Notice (Sec 489-F PPC)",
    shortLabel: "Cheque Dishonour (489-F)",
    urduLabel: "چیک ڈس آنر نوٹس (دفعہ 489-F)",
    statutoryHeading:
      "UNDER SECTION 489-F OF THE PAKISTAN PENAL CODE, 1860 & ORDER XXXVII CPC, 1908",
    refPrefix: "RLA/489F",
    defaultFact:
      "PKR 1,500,000/- against Cheque No. 0048291 drawn on commercial bank, dishonoured upon presentation with remarks 'Insufficient Funds'",
    subjectLine: (city) =>
      `STATUTORY LEGAL NOTICE FOR DISHONOUR OF CHEQUE & DEMAND FOR PAYMENT (${city.toUpperCase()})`,
    legalClauses: ({ sender, recipient, city, factOrAmount }) => [
      `That our client, ${sender}, resident of ${city}, entered into a lawful financial obligation with you, ${recipient}, in discharge whereof you dishonestly issued the negotiable instrument / payment obligation pertaining to: ${factOrAmount}.`,
      `That upon lawful presentation of the said cheque for encashment through banking channels, the same was returned dishonoured by the banker, thereby establishing clear criminal liability under Section 489-F of the Pakistan Penal Code, 1860 (punishable with imprisonment up to three years, fine, or both), in addition to civil recovery liability under Order XXXVII of the Code of Civil Procedure, 1908.`,
      `That despite repeated verbal requests and reminders by our client, you have deliberately failed, neglected, and avoided to honor your lawful financial commitment, causing grave financial prejudice and mental agony to our client.`,
    ],
    complianceClause: ({ sender }) =>
      `YOU ARE HEREBY CALLED UPON through this Legal Notice to liquidate and pay the entire outstanding cheque amount along with lawful markup/costs to our client (${sender}) within FIFTEEN (15) DAYS from receipt of this notice; failing which our client has clear instructions to initiate criminal proceedings (FIR registration under Section 489-F PPC / 22-A CrPC petition) and a Summary Recovery Suit under Order XXXVII CPC before the competent courts at your sole risk, cost, and peril.`,
  },
  {
    key: "rent-eviction",
    label: "Property / Rent Eviction Notice",
    shortLabel: "Property / Rent Eviction",
    urduLabel: "کرایہ داری و بے دخلی نوٹس",
    statutoryHeading:
      "UNDER THE PUNJAB RENTED PREMISES ACT, 2009 & TRANSFER OF PROPERTY ACT, 1882",
    refPrefix: "RLA/RENT",
    defaultFact:
      "Default in monthly rent of PKR 185,000/- for three consecutive months, unpaid utility dues, and expiry of written tenancy period",
    subjectLine: (city) =>
      `FINAL LEGAL NOTICE FOR TERMINATION OF TENANCY, RECOVERY OF ARREARS & VACATION OF PREMISES (${city.toUpperCase()})`,
    legalClauses: ({ sender, recipient, city, factOrAmount }) => [
      `That our client, ${sender}, is the lawful owner and landlord of the demised residential/commercial premises situated in ${city}, which was leased/rented out to you, ${recipient}, subject to strict compliance with statutory tenancy covenants.`,
      `That you have committed willful and material breach of tenancy obligations, specifically: ${factOrAmount}, rendering your continued occupation unauthorized under the Punjab Rented Premises Act, 2009.`,
      `That our client bona fide requires vacant, peaceful physical possession of the demised premises and full settlement of all outstanding rental arrears, utility bills, and maintenance charges without further delay.`,
    ],
    complianceClause: ({ sender }) =>
      `YOU ARE HEREBY NOTIFIED AND CALLED UPON to clear all outstanding rent arrears and utility dues and hand over peaceful, vacant physical possession of the premises to our client (${sender}) within FIFTEEN (15) DAYS of receipt of this Legal Notice; failing which an Ejectment Petition and Suit for Recovery of Arrears & Mesne Profits shall be instituted before the Learned Rent Tribunal / Civil Court entirely at your cost and legal consequence.`,
  },
  {
    key: "breach-of-contract",
    label: "Breach of Contract Notice",
    shortLabel: "Breach of Contract",
    urduLabel: "معاہدہ کی خلاف ورزی کا نوٹس",
    statutoryHeading:
      "UNDER SECTIONS 39, 73 & 74 OF THE CONTRACT ACT, 1872 & SPECIFIC RELIEF ACT, 1877",
    refPrefix: "RLA/CONT",
    defaultFact:
      "Non-performance of signed commercial supply / sale agreement valued at PKR 3,200,000/- despite receipt of advance consideration",
    subjectLine: (city) =>
      `LEGAL NOTICE FOR MATERIAL BREACH OF CONTRACT, SPECIFIC PERFORMANCE & DAMAGES (${city.toUpperCase()})`,
    legalClauses: ({ sender, recipient, city, factOrAmount }) => [
      `That our client, ${sender} (${city}), executed a valid, binding written agreement with you, ${recipient}, and faithfully discharged all reciprocal obligations and consideration required on our client's part.`,
      `That in flagrant violation of agreed terms and statutory good faith, you committed a material breach of contract, namely: ${factOrAmount}.`,
      `That your failure to perform contractual covenants has inflicted quantifiable direct losses and consequential commercial damages recoverable under Sections 73 & 74 of the Contract Act, 1872, alongside remedies of Specific Performance and Permanent Injunction under the Specific Relief Act, 1877.`,
    ],
    complianceClause: ({ sender }) =>
      `YOU ARE HEREBY DIRECTED to remedy the aforesaid breach in full, honor your contractual obligations, or refund all amounts with compensation to our client (${sender}) within FIFTEEN (15) DAYS from receipt hereof; failing which our client shall invoke civil litigation for Specific Performance, Injunctive Relief (Order XXXIX CPC), and Damages before the competent courts without further reference.`,
  },
  {
    key: "money-recovery",
    label: "Recovery of Money Notice",
    shortLabel: "Recovery of Money",
    urduLabel: "رقم کی وصولی کا قانونی نوٹس",
    statutoryHeading:
      "UNDER THE CODE OF CIVIL PROCEDURE, 1908 & CONTRACT ACT, 1872",
    refPrefix: "RLA/REC",
    defaultFact:
      "Outstanding principal receivable of PKR 950,000/- transferred via documented bank channels and acknowledged ledger balance",
    subjectLine: (city) =>
      `FINAL LEGAL NOTICE OF DEMAND FOR RECOVERY OF OUTSTANDING DUES (${city.toUpperCase()})`,
    legalClauses: ({ sender, recipient, city, factOrAmount }) => [
      `That upon your express request and assurance of timely repayment, our client, ${sender} (${city}), extended financial accommodation / commercial credit to you, ${recipient}, documented as follows: ${factOrAmount}.`,
      `That the agreed due date for repayment has elapsed, yet despite repeated formal demands and reasonable accommodation by our client, you have willfully withheld the legitimate dues without any lawful justification.`,
      `That withholding duly acknowledged financial receivables constitutes actionable default entitling our client to immediate recovery of principal, legal costs, and compensation through court attachment and decree execution.`,
    ],
    complianceClause: ({ sender }) =>
      `YOU ARE HEREBY GIVEN FINAL NOTICE to pay and settle the complete outstanding amount directly to our client (${sender}) within FIFTEEN (15) DAYS of receipt of this Legal Notice; failing which a Suit for Recovery of Money along with application for Attachment Before Judgment (Order XXXVIII CPC) shall be filed before the competent Civil Court at your sole expense and liability.`,
  },
] as const;

export function AILegalNoticeGenerator({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const [draftType, setDraftType] = useState<DraftTypeKey>("cheque-dishonour");
  const [senderName, setSenderName] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [city, setCity] = useState("Lahore");
  const [factOrAmount, setFactOrAmount] = useState("");
  const [copied, setCopied] = useState(false);

  const template = useMemo(
    () =>
      NOTICE_TEMPLATES.find((item) => item.key === draftType) ??
      NOTICE_TEMPLATES[0],
    [draftType]
  );

  const resolvedSender = senderName.trim() || "Mr. Muhammad Tariq Mahmood";
  const resolvedRecipient = recipientName.trim() || "Mr. Kamran Siddiqui";
  const resolvedCity = city.trim() || "Lahore";
  const resolvedFact = factOrAmount.trim() || template.defaultFact;

  const formattedDate = useMemo(
    () =>
      new Intl.DateTimeFormat("en-PK", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }).format(new Date()),
    []
  );

  const draftRef = `${template.refPrefix}/2026/PREVIEW`;

  const paragraphs = useMemo(
    () =>
      template.legalClauses({
        sender: resolvedSender,
        recipient: resolvedRecipient,
        city: resolvedCity,
        factOrAmount: resolvedFact,
      }),
    [resolvedCity, resolvedFact, resolvedRecipient, resolvedSender, template]
  );

  const complianceText = useMemo(
    () =>
      template.complianceClause({
        sender: resolvedSender,
        factOrAmount: resolvedFact,
      }),
    [resolvedFact, resolvedSender, template]
  );

  const plainTextDraft = useMemo(() => {
    const lines = [
      `====================================================================`,
      `DRAFT PREVIEW — REHMAT LAW ASSOCIATES (ADVOCATES & LEGAL CONSULTANTS)`,
      `Lahore High Court & Supreme Court Practice | Lahore, Pakistan`,
      `====================================================================`,
      `Ref: ${draftRef} | Date: ${formattedDate}`,
      `Mode: UNDER REGISTERED A.D. / COURIER & WHATSAPP`,
      ``,
      `TO: ${resolvedRecipient}`,
      `CITY: ${resolvedCity}, Pakistan`,
      ``,
      `LEGAL NOTICE`,
      `${template.statutoryHeading}`,
      `SUBJECT: ${template.subjectLine(resolvedCity)}`,
      ``,
      `Sir / Madam,`,
      `Under instructions from and on behalf of our client, ${resolvedSender} (${resolvedCity}), we hereby serve you with this formal Legal Notice as under:`,
      ``,
      ...paragraphs.map((p, i) => `${i + 1}. ${p}`),
      ``,
      `${paragraphs.length + 1}. ${complianceText}`,
      ``,
      `A copy of this Legal Notice is retained in our Chambers for record and further legal action.`,
      ``,
      `[UNSIGNED SAMPLE PREVIEW — NOT VALID WITHOUT OFFICIAL ADVOCATE SIGNATURE & CHAMBER STAMP]`,
      `Rehmat Law Associates • +92 300 4580897 • rehmatlawassociates.com`,
    ];
    return lines.join("\n");
  }, [
    complianceText,
    draftRef,
    formattedDate,
    paragraphs,
    resolvedCity,
    resolvedRecipient,
    resolvedSender,
    template,
  ]);

  const whatsappOfficialUrl = useMemo(() => {
    const msg = [
      `*REQUEST FOR OFFICIAL SIGNED & STAMPED LEGAL NOTICE*`,
      `Draft Category: ${template.label}`,
      `Sender (Client): ${resolvedSender}`,
      `Recipient (Opposite Party): ${resolvedRecipient}`,
      `City: ${resolvedCity}`,
      `Dispute Amount / Key Fact: ${resolvedFact}`,
      ``,
      `Please prepare and issue an official Advocate-signed & Chamber-stamped Legal Notice on Rehmat Law Associates letterhead.`,
    ].join("\n");

    return `https://wa.me/${CHAMBER_WHATSAPP_NUMBER}?text=${encodeURIComponent(
      msg
    )}`;
  }, [
    resolvedCity,
    resolvedFact,
    resolvedRecipient,
    resolvedSender,
    template.label,
  ]);

  async function handleCopyDraft() {
    try {
      await navigator.clipboard.writeText(plainTextDraft);
      setCopied(true);
      toast.success("Sample legal notice draft copied to clipboard.");
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      toast.error(
        "Unable to access clipboard automatically. Please select and copy from the preview."
      );
    }
  }

  function handleAutofillDemo() {
    setSenderName("Haji Abdul Rasheed");
    setRecipientName("M/s Crescent Developers & Builders");
    setCity("Lahore");
    setFactOrAmount(template.defaultFact);
  }

  function handleReset() {
    setSenderName("");
    setRecipientName("");
    setCity("Lahore");
    setFactOrAmount("");
  }

  return (
    <div
      id="legal-notice-generator"
      data-rla-editor-ui="true"
      className={cn(!embedded && "py-14 lg:py-16")}
    >
      <div className={cn(!embedded && "container")}>
        {!embedded && (
          <div className="mb-8 flex flex-col items-start justify-between gap-4 border-b border-midnight/10 pb-5 sm:flex-row sm:items-end">
            <div className="max-w-3xl">
              <p className="editorial-kicker mb-2">
                Free Digital Chamber Tool &bull; Instant Preview
              </p>
              <h2 className="font-serif text-2xl font-medium tracking-tight text-midnight sm:text-3xl">
                Instant Pakistani Legal Notice Generator
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-mutedslate">
                Preview a structured Pakistani legal notice with relevant
                statutory clauses and a 15-day compliance period, then request
                an official advocate-signed and stamped dispatch from our
                chambers.
              </p>
            </div>
            <span className="font-urdu text-sm text-champagne">
              فوری قانونی نوٹس ڈرافٹ پری ویو
            </span>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* LEFT: QUICK INPUT FORM (5 cols) */}
          <div className="rounded-sm border border-midnight/12 bg-white p-5 shadow-editorial sm:p-6 lg:col-span-5">
            <div className="mb-5 flex items-center justify-between gap-2 border-b border-midnight/10 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-sm border border-champagne/60 bg-midnight text-champagne">
                  <FileSignature className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-semibold text-midnight">
                    Notice Details
                  </h3>
                  <p className="text-[11px] text-mutedslate">
                    Updates the legal paper preview instantaneously
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleAutofillDemo}
                  className="inline-flex items-center gap-1 rounded-sm border border-champagne/50 bg-champagne/10 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-midnight transition-colors hover:bg-champagne/25"
                >
                  <Sparkles className="h-3 w-3 text-champagne" />
                  Demo
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reset form fields"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-sm border border-midnight/15 text-mutedslate transition-colors hover:border-champagne hover:text-midnight"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {/* Draft Type Selector */}
              <div>
                <label className="form-label" htmlFor="notice-draft-type">
                  Select Notice Type
                </label>
                <select
                  id="notice-draft-type"
                  value={draftType}
                  onChange={(e) => setDraftType(e.target.value as DraftTypeKey)}
                  className="form-input font-medium"
                >
                  {NOTICE_TEMPLATES.map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {NOTICE_TEMPLATES.map((item) => {
                    const active = item.key === draftType;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setDraftType(item.key)}
                        className={cn(
                          "rounded-sm border px-2.5 py-1.5 text-left text-[11px] font-medium transition-all",
                          active
                            ? "border-champagne bg-midnight text-champagne"
                            : "border-midnight/10 bg-ivory/70 text-midnight/80 hover:border-champagne/60"
                        )}
                      >
                        {item.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sender Name */}
              <div>
                <label className="form-label" htmlFor="notice-sender-name">
                  Sender Name (Your / Company Name)
                </label>
                <input
                  id="notice-sender-name"
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="e.g., Muhammad Tariq Mahmood"
                  className="form-input"
                />
              </div>

              {/* Recipient Name */}
              <div>
                <label className="form-label" htmlFor="notice-recipient-name">
                  Recipient Name (Opposite Party)
                </label>
                <input
                  id="notice-recipient-name"
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g., Mr. Kamran Siddiqui / XYZ Enterprises"
                  className="form-input"
                />
              </div>

              {/* City */}
              <div>
                <label className="form-label" htmlFor="notice-city">
                  City / Jurisdiction
                </label>
                <input
                  id="notice-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Lahore"
                  className="form-input"
                />
              </div>

              {/* Dispute Amount / Brief Fact */}
              <div>
                <label className="form-label" htmlFor="notice-fact">
                  Dispute Amount / Brief Fact (1–2 lines)
                </label>
                <textarea
                  id="notice-fact"
                  rows={3}
                  value={factOrAmount}
                  onChange={(e) => setFactOrAmount(e.target.value)}
                  placeholder={template.defaultFact}
                  className="form-input resize-none"
                />
              </div>

              {/* Advisory Notice */}
              <div className="flex items-start gap-2.5 rounded-sm border border-champagne/35 bg-ivory p-3 text-[11.5px] leading-relaxed text-midnight/80">
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-champagne"
                  aria-hidden="true"
                />
                <p>
                  <strong className="text-midnight">Court Validity Note:</strong>{" "}
                  In Pakistani courts, a statutory notice carries full
                  evidentiary force only when vetted, signed, and dispatched via
                  Registered A.D. under an enrolled Advocate&apos;s official
                  letterhead &amp; chamber stamp.
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT: LIVE WATERMARKED LEGAL PAPER PREVIEW (7 cols) */}
          <div className="lg:col-span-7">
            <div
              key={`${draftType}-${resolvedCity}`}
              className="relative overflow-hidden rounded-sm border border-champagne/45 bg-[#FAF8F5] p-6 text-midnight shadow-[0_18px_40px_-18px_rgba(10,17,40,0.28)] animate-chamber-enter sm:p-8"
            >
              {/* Diagonal Watermark Overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 flex select-none items-center justify-center overflow-hidden"
              >
                <span className="-rotate-[26deg] whitespace-nowrap font-serif text-xl font-bold uppercase tracking-[0.22em] text-midnight/[0.06] sm:text-3xl">
                  DRAFT PREVIEW — REHMAT LAW ASSOCIATES
                </span>
              </div>

              {/* Official Letterhead Strip */}
              <div className="relative z-20 flex flex-wrap items-start justify-between gap-3 border-b-2 border-midnight pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-champagne bg-midnight text-champagne">
                    <Scale className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-serif text-base font-bold uppercase tracking-[0.1em] text-midnight sm:text-lg">
                      REHMAT LAW ASSOCIATES
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-champagne">
                      Advocates &amp; Corporate Legal Consultants &bull; Lahore
                    </p>
                  </div>
                </div>
                <div className="text-left font-data text-[10.5px] text-midnight/75 sm:text-right">
                  <p className="font-semibold text-midnight">
                    Ref: {draftRef}
                  </p>
                  <p>Date: {formattedDate}</p>
                  <p className="font-urdu text-[11px] text-champagne">
                    {template.urduLabel}
                  </p>
                </div>
              </div>

              {/* Dispatch Mode & Addressee */}
              <div className="relative z-20 mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="rounded-sm border border-midnight/20 bg-white px-2.5 py-0.5 font-data font-semibold uppercase tracking-[0.12em] text-midnight">
                  UNDER REGISTERED A.D. / COURIER &amp; WHATSAPP
                </span>
                <span className="inline-flex items-center gap-1 font-data text-[10.5px] font-semibold uppercase tracking-[0.1em] text-emerald-800">
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  15-Day Compliance Clause Active
                </span>
              </div>

              <div className="relative z-20 mt-4 rounded-sm border border-midnight/10 bg-white/80 px-4 py-3 text-xs leading-relaxed">
                <p>
                  <strong className="uppercase tracking-[0.06em] text-midnight">
                    To:
                  </strong>{" "}
                  <span className="font-semibold text-midnight">
                    {resolvedRecipient}
                  </span>
                </p>
                <p className="text-mutedslate">
                  Jurisdiction / City: {resolvedCity}, Pakistan
                </p>
              </div>

              {/* Formal Notice Heading */}
              <div className="relative z-20 mt-5 text-center">
                <h4 className="font-serif text-lg font-bold uppercase tracking-[0.16em] text-midnight underline decoration-champagne decoration-2 underline-offset-4">
                  LEGAL NOTICE
                </h4>
                <p className="mt-1.5 font-data text-[10.5px] font-semibold uppercase tracking-[0.1em] text-champagne">
                  {template.statutoryHeading}
                </p>
                <p className="mt-2 rounded-sm bg-midnight/[0.04] px-3 py-1.5 text-xs font-semibold text-midnight">
                  SUBJECT: {template.subjectLine(resolvedCity)}
                </p>
              </div>

              {/* Formal Legal Body */}
              <div className="relative z-20 mt-4 space-y-3 text-[12.5px] leading-[1.7] text-midnight/90 sm:text-[13px]">
                <p>
                  <strong>Sir / Madam,</strong>
                </p>
                <p>
                  Under instructions from and on behalf of our client,{" "}
                  <strong className="text-midnight">{resolvedSender}</strong>{" "}
                  ({resolvedCity}), we hereby serve you with this formal Legal
                  Notice as under:
                </p>
                <ol className="list-decimal space-y-2.5 pl-5">
                  {paragraphs.map((clause, idx) => (
                    <li key={idx} className="pl-1">
                      {clause}
                    </li>
                  ))}
                  <li className="pl-1 font-medium text-midnight">
                    {complianceText}
                  </li>
                </ol>
              </div>

              {/* Unsigned Watermark Footer Seal */}
              <div className="relative z-20 mt-6 flex flex-col items-start justify-between gap-3 border-t border-midnight/15 pt-4 sm:flex-row sm:items-end">
                <div className="text-[11px] text-mutedslate">
                  <p className="font-semibold uppercase tracking-[0.1em] text-midnight">
                    Copy Retained in Chambers
                  </p>
                  <p>
                    Draft generated for preview only — official issuance
                    requires Advocate verification.
                  </p>
                </div>
                <div className="rounded-sm border border-dashed border-champagne bg-white/90 px-3.5 py-2 text-center">
                  <p className="font-data text-[9.5px] font-bold uppercase tracking-[0.14em] text-champagne">
                    Advocate Stamp &amp; Signature
                  </p>
                  <p className="font-serif text-[11px] italic text-mutedslate">
                    Issued on Official Chamber Letterhead
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="relative z-20 mt-6 flex flex-col gap-3 border-t border-champagne/30 pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => void handleCopyDraft()}
                  className="btn-outline-navy shrink-0 justify-center px-5 py-3 text-[11px]"
                >
                  {copied ? (
                    <>
                      <Check
                        className="h-4 w-4 text-emerald-700"
                        aria-hidden="true"
                      />
                      Draft Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      Copy Sample Draft
                    </>
                  )}
                </button>
                <a
                  href={whatsappOfficialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold flex-1 justify-center px-5 py-3 text-[11px] shadow-[0_10px_24px_-8px_rgba(197,160,89,0.55)]"
                >
                  <MessageCircle
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  Get Official Signed &amp; Stamped Legal Notice from Chamber
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

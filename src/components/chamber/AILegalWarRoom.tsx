import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Check,
  Cpu,
  FileCheck2,
  Gavel,
  Globe,
  Landmark,
  MessageCircle,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

type PracticeKey =
  | "civil-property"
  | "corporate-secp"
  | "constitutional-writs"
  | "cooperative-societies"
  | "family-overseas";

type FactorKey = "titleFard" | "writtenProof" | "urgentStay" | "overseasClient";

interface StatutoryCitation {
  readonly code: string;
  readonly act: string;
  readonly summary: string;
}

interface PracticeStrategyProfile {
  readonly key: PracticeKey;
  readonly label: string;
  readonly shortLabel: string;
  readonly urduLabel: string;
  readonly forumCode: string;
  readonly primaryForum: string;
  readonly icon: LucideIcon;
  readonly baseScore: number;
  readonly pipelineSteps: readonly [
    { readonly title: string; readonly detail: string },
    { readonly title: string; readonly detail: string },
    { readonly title: string; readonly detail: string },
    { readonly title: string; readonly detail: string },
  ];
  readonly statutes: readonly StatutoryCitation[];
  readonly englishBrief: string;
  readonly urduBrief: string;
  readonly expectedRelief: string;
  readonly urgencyNote: string;
}

interface ReadinessFactor {
  readonly key: FactorKey;
  readonly label: string;
  readonly urduLabel: string;
  readonly description: string;
  readonly weight: number;
  readonly tiltDelta: number;
}

const CHAMBER_WHATSAPP_NUMBER = "923004580897";

const READINESS_FACTORS: readonly ReadinessFactor[] = [
  {
    key: "titleFard",
    label: "Registered Title / Fard Available",
    urduLabel: "رجسٹرڈ ملکیت یا فرد موجود ہے",
    description:
      "Verified Registry, Mutation (Intiqal), Allotment Letter, or SECP Incorporation Record.",
    weight: 18,
    tiltDelta: 5.5,
  },
  {
    key: "writtenProof",
    label: "Written Agreement / Proof",
    urduLabel: "تحریری معاہدہ یا دستاویزی ثبوت",
    description:
      "Signed Agreement, Cheque, Bank Trail, Board Resolution, or Official Notice.",
    weight: 16,
    tiltDelta: 5.0,
  },
  {
    key: "urgentStay",
    label: "Urgent Stay Order Needed",
    urduLabel: "فوری حکمِ امتناع درکار ہے",
    description:
      "Imminent dispossession, illegal transfer, adverse notice, or coercive recovery.",
    weight: 11,
    tiltDelta: 3.0,
  },
  {
    key: "overseasClient",
    label: "Overseas Pakistani Client",
    urduLabel: "اوورسیز پاکستانی مؤکل",
    description:
      "Embassy-attested Special Power of Attorney & remote chambers representation.",
    weight: 8,
    tiltDelta: 2.0,
  },
] as const;

const PRACTICE_PROFILES: readonly [
  PracticeStrategyProfile,
  ...PracticeStrategyProfile[],
] = [
  {
    key: "civil-property",
    label: "Civil & Property Disputes",
    shortLabel: "Civil & Property",
    urduLabel: "دیوانی و جائیداد کے مقدمات",
    forumCode: "LHC",
    primaryForum: "Civil Courts Lahore & Lahore High Court",
    icon: Landmark,
    baseScore: 42,
    pipelineSteps: [
      { title: "Fact Analysis", detail: "Title Chain & Possession Audit" },
      { title: "Statutory Shield", detail: "Order 39 CPC & Sec. 42 SRA" },
      { title: "Evidence Audit", detail: "Fard, Registry & Stamp Trail" },
      { title: "Court Relief / Stay Order", detail: "Status Quo & Injunction" },
    ],
    statutes: [
      {
        code: "Order 39 Rule 1 & 2 CPC",
        act: "Code of Civil Procedure, 1908",
        summary:
          "Immediate temporary injunction and status quo preventing illegal dispossession or third-party sale.",
      },
      {
        code: "Sections 12, 42 & 54",
        act: "Specific Relief Act, 1877",
        summary:
          "Declaration of legal ownership, specific performance of sale agreements, and perpetual injunctions.",
      },
      {
        code: "Section 12(2) CPC",
        act: "Anti-Fraud Decree Shield",
        summary:
          "Setting aside fraudulent mutations, ex-parte decrees, or collusive transfers.",
      },
    ],
    englishBrief:
      "Immediate filing of a Suit for Declaration & Permanent Injunction paired with an urgent application under Order XXXIX Rules 1 & 2 CPC establishes a protective legal shield over possession and revenue records while trial proceeds.",
    urduBrief:
      "آرڈر 39 رول 1 اور 2 ضابطہ دیوانی اور ایکٹ دادرسی مختص 1877 کے تحت فوری حکمِ امتناع (اسٹے آرڈر) اور استقرارِ حق کا دعویٰ دائر کر کے آپ کی ملکیت، قبضہ اور ریونیو ریکارڈ کو غیر قانونی انتقال سے محفوظ بنایا جاتا ہے۔",
    expectedRelief:
      "Ad-interim Status Quo Order restraining alienation, demolition, or interference.",
    urgencyNote:
      "Same-day urgent motion drafting available with affidavit & revenue verification.",
  },
  {
    key: "corporate-secp",
    label: "Corporate & SECP Compliance",
    shortLabel: "Corporate & SECP",
    urduLabel: "کارپوریٹ و ایس ای سی پی",
    forumCode: "SECP",
    primaryForum: "Company Bench (LHC) & SECP Appellate Forum",
    icon: Building2,
    baseScore: 44,
    pipelineSteps: [
      { title: "Fact Analysis", detail: "Cap Table & Governance Review" },
      { title: "Statutory Shield", detail: "Companies Act 2017 & MOAs" },
      { title: "Evidence Audit", detail: "Form-A, Minutes & Contracts" },
      { title: "Court Relief / Stay Order", detail: "Company Bench Injunction" },
    ],
    statutes: [
      {
        code: "Sections 279 & 286",
        act: "Companies Act, 2017",
        summary:
          "Protection against minority shareholder oppression, mismanagement, and unauthorized board resolutions.",
      },
      {
        code: "Sections 73 & 74",
        act: "Contract Act, 1872",
        summary:
          "Recovery of commercial damages, breach remedies, and liquidated indemnity enforcement.",
      },
      {
        code: "Order XXXVII CPC",
        act: "Commercial Summary Jurisdiction",
        summary:
          "Expedited recovery suits on dishonoured cheques, promissory notes, and corporate guarantees.",
      },
    ],
    englishBrief:
      "Strategic corporate representation before the Lahore High Court Company Bench and SECP safeguards directors, shareholdings, and commercial contracts while insulating the enterprise from regulatory penalties or hostile board actions.",
    urduBrief:
      "کمپنیز ایکٹ 2017 اور معاہدہ ایکٹ 1872 کے تحت لاہور ہائی کورٹ کے کمپنی بینچ اور ایس ای سی پی میں مؤثر قانونی چارہ جوئی کے ذریعے شیئر ہولڈرز کے حقوق، تجارتی معاہدوں اور کارپوریٹ گورننس کا مکمل تحفظ کیا جاتا ہے۔",
    expectedRelief:
      "Suspension of unlawful board actions, SECP compliance regularization, or commercial stay.",
    urgencyNote:
      "Priority Company Bench petition & statutory notice dispatch within 24 hours.",
  },
  {
    key: "constitutional-writs",
    label: "Constitutional Writs (LHC)",
    shortLabel: "Writs (LHC)",
    urduLabel: "آئینی رٹ پٹیشن (لاہور ہائی کورٹ)",
    forumCode: "LHC",
    primaryForum: "Lahore High Court — Constitutional Jurisdiction",
    icon: Gavel,
    baseScore: 45,
    pipelineSteps: [
      { title: "Fact Analysis", detail: "Impugned Order & Mala Fide Check" },
      { title: "Statutory Shield", detail: "Article 199 & Article 10-A" },
      { title: "Evidence Audit", detail: "Certified Orders & Dept. Record" },
      { title: "Court Relief / Stay Order", detail: "LHC Interim Suspension" },
    ],
    statutes: [
      {
        code: "Article 199",
        act: "Constitution of Pakistan, 1973",
        summary:
          "Extraordinary Writ of Certiorari, Mandamus, Prohibition, or Habeas Corpus against unlawful state or departmental action.",
      },
      {
        code: "Article 10-A & Article 4",
        act: "Fundamental Due Process Guarantees",
        summary:
          "Enforcing fair hearing, reasoned administrative orders, and strict adherence to law by public functionaries.",
      },
      {
        code: "Section 561-A CrPC",
        act: "High Court Inherent Jurisdiction",
        summary:
          "Quashing of patently illegal proceedings, coercive notices, or abuse of legal process.",
      },
    ],
    englishBrief:
      "Where an authority, regulator, police official, or tribunal acts without lawful jurisdiction or in violation of natural justice, a Constitutional Writ Petition under Article 199 before the Lahore High Court delivers swift interim suspension and final quashment.",
    urduBrief:
      "آئینِ پاکستان کے آرٹیکل 199 اور آرٹیکل 10-A کے تحت غیر قانونی سرکاری احکامات، محکمانہ زیادتی یا اختیارات سے تجاوز کے خلاف لاہور ہائی کورٹ میں فوری آئینی رٹ پٹیشن دائر کر کے عملدرآمد معطل کروایا جاتا ہے۔",
    expectedRelief:
      "Interim suspension of impugned departmental notice, coercive recovery, or unlawful order.",
    urgencyNote:
      "Urgent LHC fixation motion prepared with certified annexures & index.",
  },
  {
    key: "cooperative-societies",
    label: "Cooperative Housing Societies",
    shortLabel: "Housing Societies",
    urduLabel: "کوآپریٹو ہاؤسنگ سوسائٹیز",
    forumCode: "LHC",
    primaryForum: "Registrar Cooperative Societies Punjab & LHC",
    icon: ShieldCheck,
    baseScore: 43,
    pipelineSteps: [
      { title: "Fact Analysis", detail: "Allotment, Plot File & Bylaws" },
      { title: "Statutory Shield", detail: "Cooperative Societies Act 1925" },
      { title: "Evidence Audit", detail: "Receipts, NDC & Transfer Record" },
      { title: "Court Relief / Stay Order", detail: "Registrar & LHC Stay" },
    ],
    statutes: [
      {
        code: "Sections 54, 70 & 70-A",
        act: "Cooperative Societies Act, 1925",
        summary:
          "Statutory arbitration, Registrar jurisdiction, and bar against arbitrary plot cancellation or unlawful committee decisions.",
      },
      {
        code: "Cooperative Rules, 1927",
        act: "Punjab Cooperative Bylaws Framework",
        summary:
          "Enforcing lawful ballot, transparent transfer procedures, and society election/audit accountability.",
      },
      {
        code: "Article 199 / Order 39 CPC",
        act: "Constitutional & Injunctive Relief",
        summary:
          "Immediate restraint against illegal cancellation, double allotment, or unlawful development charges.",
      },
    ],
    englishBrief:
      "Specialized representation before the Registrar Cooperative Societies Punjab, Cooperative Tribunal, and Lahore High Court protects plot allotments, cancels illegal surcharges, and remedies double-allotment or society management disputes.",
    urduBrief:
      "کوآپریٹو سوسائٹیز ایکٹ 1925 کی دفعات 54 اور 70-A کے تحت رجسٹرار کوآپریٹو پنجاب اور لاہور ہائی کورٹ میں پلاٹ کی منسوخی، ڈبل الاٹمنٹ، اور غیر قانونی چارجز کے خلاف فوری قانونی تحفظ حاصل کیا جاتا ہے۔",
    expectedRelief:
      "Restraint on plot cancellation, restoration of membership, and lawful transfer direction.",
    urgencyNote:
      "Direct chambers expertise with Lahore Cooperative Housing Societies & Registrar proceedings.",
  },
  {
    key: "family-overseas",
    label: "Family & Overseas Matters",
    shortLabel: "Family & Overseas",
    urduLabel: "فیملی و اوورسیز معاملات",
    forumCode: "LHC",
    primaryForum: "Family & Guardian Courts Lahore & LHC",
    icon: Users,
    baseScore: 41,
    pipelineSteps: [
      { title: "Fact Analysis", detail: "Nikahnama, Custody & Asset Map" },
      { title: "Statutory Shield", detail: "Family Courts Act 1964 & GWA" },
      { title: "Evidence Audit", detail: "SPA Attestation & Financial Trail" },
      { title: "Court Relief / Stay Order", detail: "Decree, Custody & Stay" },
    ],
    statutes: [
      {
        code: "Sections 10 & 17-A",
        act: "West Pakistan Family Courts Act, 1964",
        summary:
          "Structured Khula dissolution, dower (Haq Mehr) recovery, and statutory interim maintenance orders.",
      },
      {
        code: "Sections 12 & 25",
        act: "Guardians & Wards Act, 1890",
        summary:
          "Child custody (Hizanat), regulated visitation rights, and paramount welfare of the minor.",
      },
      {
        code: "Embassy SPA Protocol",
        act: "Overseas Pakistani Representation",
        summary:
          "Complete litigation, succession certificates, and property protection via Pakistani Embassy / MOFA attested Special Power of Attorney.",
      },
    ],
    englishBrief:
      "Discreet, dignified representation in Khula, maintenance, child custody, and overseas succession or property protection — enabling Overseas Pakistanis to prosecute or defend proceedings seamlessly without repeated travel.",
    urduBrief:
      "فیملی کورٹس ایکٹ 1964 اور گارڈینز اینڈ وارڈز ایکٹ 1890 کے تحت خلع، نان نفقہ، بچوں کی حضانت اور اوورسیز پاکستانیوں کے وراثتی و جائیداد کے مقدمات سپیشل پاور آف اٹارنی کے ذریعے مکمل رازداری سے چلائے جاتے ہیں۔",
    expectedRelief:
      "Time-bound family decree, minor visitation/custody order, or NADRA/Court succession relief.",
    urgencyNote:
      "End-to-end Embassy SPA wording template & WhatsApp video consultation for overseas clients.",
  },
] as const;

function getReadinessTier(score: number): {
  readonly label: string;
  readonly balanceLabel: string;
  readonly badgeClass: string;
} {
  if (score >= 82) {
    return {
      label: "High Injunction Readiness",
      balanceLabel: "Decisive Prima Facie Weight",
      badgeClass: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300",
    };
  }
  if (score >= 66) {
    return {
      label: "Strong Prima Facie Posture",
      balanceLabel: "Favorable Evidentiary Balance",
      badgeClass: "border-champagne/55 bg-champagne/15 text-champagne",
    };
  }
  if (score >= 52) {
    return {
      label: "Actionable Legal Filing",
      balanceLabel: "Balanced — Strengthen Annexures",
      badgeClass: "border-amber-400/40 bg-amber-500/15 text-amber-200",
    };
  }
  return {
    label: "Preliminary Strategy Review",
    balanceLabel: "Awaiting Documentary Evidence",
    badgeClass: "border-ivory/25 bg-white/5 text-ivory/80",
  };
}

export function AILegalWarRoom() {
  const [selectedPractice, setSelectedPractice] =
    useState<PracticeKey>("civil-property");
  const [factors, setFactors] = useState<Record<FactorKey, boolean>>({
    titleFard: true,
    writtenProof: true,
    urgentStay: false,
    overseasClient: false,
  });
  const [pulseEpoch, setPulseEpoch] = useState(1);
  const [sessionSeed] = useState<number>(() =>
    Math.floor(100 + Math.random() * 899)
  );

  const profile = useMemo(
    () =>
      PRACTICE_PROFILES.find((item) => item.key === selectedPractice) ??
      PRACTICE_PROFILES[0],
    [selectedPractice]
  );

  const activeFactorList = useMemo(
    () => READINESS_FACTORS.filter((factor) => factors[factor.key]),
    [factors]
  );

  const readinessScore = useMemo(() => {
    const bonus = activeFactorList.reduce((sum, item) => sum + item.weight, 0);
    return Math.min(96, profile.baseScore + bonus);
  }, [activeFactorList, profile.baseScore]);

  // Dynamic tilt angle for Scales of Justice (Tarazu):
  // -9deg when little evidence is checked, tilting smoothly toward +9deg as evidentiary weight strengthens.
  const beamTiltDeg = useMemo(() => {
    const rawDelta = activeFactorList.reduce(
      (sum, item) => sum + item.tiltDelta,
      0
    );
    return Number((-7.5 + rawDelta).toFixed(1));
  }, [activeFactorList]);

  const tier = useMemo(() => getReadinessTier(readinessScore), [readinessScore]);

  // Generate consistent reference ID matching RLA-LHC-2026-XXX format
  const inquiryReferenceId = useMemo(() => {
    const practiceOffset =
      PRACTICE_PROFILES.findIndex((p) => p.key === selectedPractice) * 17;
    const factorMask =
      (factors.titleFard ? 1 : 0) +
      (factors.writtenProof ? 2 : 0) +
      (factors.urgentStay ? 4 : 0) +
      (factors.overseasClient ? 8 : 0);
    const num = ((sessionSeed + practiceOffset + factorMask * 7) % 899) + 100;
    return `RLA-${profile.forumCode}-2026-${num}`;
  }, [factors, profile.forumCode, selectedPractice, sessionSeed]);

  useEffect(() => {
    setPulseEpoch((prev) => prev + 1);
  }, [selectedPractice, factors]);

  function toggleFactor(key: FactorKey) {
    setFactors((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  // Circular gauge math (r = 56, circumference = 2 * PI * 56 = 351.86)
  const gaugeRadius = 56;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeOffset =
    gaugeCircumference - (readinessScore / 100) * gaugeCircumference;

  const whatsappBriefUrl = useMemo(() => {
    const selectedLabels =
      activeFactorList.length > 0
        ? activeFactorList.map((f) => `• ${f.label}`).join("\n")
        : "• Initial Fact & Document Assessment Needed";

    const statutesText = profile.statutes
      .map((s) => `${s.code} (${s.act})`)
      .join("; ");

    const message = [
      `*REHMAT LAW ASSOCIATES — AI WAR-ROOM STRATEGY BRIEF*`,
      `Reference ID: ${inquiryReferenceId}`,
      `Practice Domain: ${profile.label}`,
      `Target Forum: ${profile.primaryForum}`,
      `Case Readiness & Injunction Index: ${readinessScore}% (${tier.label})`,
      ``,
      `*Selected Readiness Factors:*`,
      selectedLabels,
      ``,
      `*Applicable Statutory Framework:*`,
      statutesText,
      ``,
      `Requesting priority Senior Counsel review and legal consultation.`,
    ].join("\n");

    return `https://wa.me/${CHAMBER_WHATSAPP_NUMBER}?text=${encodeURIComponent(
      message
    )}`;
  }, [
    activeFactorList,
    inquiryReferenceId,
    profile.label,
    profile.primaryForum,
    profile.statutes,
    readinessScore,
    tier.label,
  ]);

  return (
    <section
      id="ai-war-room"
      data-rla-editor-ui="true"
      aria-labelledby="ai-war-room-heading"
      className="relative overflow-hidden border-y border-champagne/30 bg-[#0f172a] py-16 text-ivory lg:py-20"
    >
      {/* Subtle architectural gold aura & grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.09]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 15% 20%, #C5A059 0%, transparent 42%), radial-gradient(circle at 85% 80%, #D4AF37 0%, transparent 38%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(197,160,89,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(197,160,89,0.5) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="container relative z-10">
        {/* Header Bar */}
        <div className="mb-8 flex flex-col items-start justify-between gap-4 border-b border-champagne/25 pb-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <div className="mb-2.5 flex flex-wrap items-center gap-3">
              <p className="editorial-kicker">
                Digital AI Law Chamber &bull; Interactive Simulator
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-champagne/40 bg-champagne/10 px-2.5 py-0.5 font-data text-[10px] font-semibold uppercase tracking-[0.14em] text-champagne">
                <Cpu className="h-3 w-3" aria-hidden="true" />
                Live Strategy Engine
              </span>
            </div>
            <h2
              id="ai-war-room-heading"
              className="font-serif text-2xl font-medium tracking-tight text-ivory sm:text-3xl lg:text-[2.15rem]"
            >
              AI Legal War-Room &amp; Case Readiness Simulator
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ivory/75 sm:text-[15px]">
              Select your legal matter and evidentiary readiness below to
              preview the applicable Pakistani statutory shield, injunction
              viability index, and court relief roadmap before consulting our
              senior advocates.
            </p>
          </div>

          <div className="flex flex-col items-start rounded-sm border border-champagne/35 bg-midnight/80 px-4 py-2.5 backdrop-blur-sm lg:items-end">
            <span className="font-data text-[10px] font-semibold uppercase tracking-[0.18em] text-champagne/80">
              Live Inquiry Reference ID
            </span>
            <span className="mt-0.5 font-data text-sm font-bold tracking-[0.12em] text-ivory">
              {inquiryReferenceId}
            </span>
          </div>
        </div>

        {/* 1. PRACTICE AREA SELECTOR PILLS */}
        <div
          role="tablist"
          aria-label="Select Practice Area for Legal Strategy Simulation"
          className="mb-8 flex flex-wrap gap-2.5"
        >
          {PRACTICE_PROFILES.map((item) => {
            const Icon = item.icon;
            const active = item.key === selectedPractice;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedPractice(item.key)}
                className={cn(
                  "group inline-flex items-center gap-2 rounded-sm border px-3.5 py-2.5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne sm:px-4",
                  active
                    ? "border-imperial bg-gradient-to-r from-champagne to-imperial text-midnight shadow-[0_8px_24px_-8px_rgba(212,175,55,0.65)]"
                    : "border-champagne/25 bg-midnight/75 text-ivory/85 hover:border-champagne/65 hover:bg-midnight hover:text-champagne"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-midnight" : "text-champagne"
                  )}
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold tracking-[0.04em] sm:text-[13px]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* 2. ANIMATED 4-NODE LEGAL WORKFLOW PIPELINE */}
        <div className="mb-7 rounded-sm border border-champagne/25 bg-midnight/80 p-4 shadow-[0_14px_34px_-16px_rgba(0,0,0,0.65)] sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-4 w-4 text-champagne"
                aria-hidden="true"
              />
              <span className="font-data text-[11px] font-semibold uppercase tracking-[0.18em] text-champagne">
                Litigation &amp; Statutory Execution Pipeline
              </span>
            </div>
            <span className="font-data text-[11px] text-ivory/65">
              Forum:{" "}
              <strong className="font-semibold text-ivory">
                {profile.primaryForum}
              </strong>
            </span>
          </div>

          {/* Desktop / Tablet Animated SVG Pipeline */}
          <div className="hidden md:block">
            <svg
              key={`pipeline-${pulseEpoch}`}
              viewBox="0 0 960 116"
              className="h-auto w-full overflow-visible"
              role="img"
              aria-label={`4-step legal strategy workflow for ${profile.label}`}
            >
              <defs>
                <linearGradient
                  id="rlaGoldPipe"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor="#C5A059" stopOpacity="0.35" />
                  <stop offset="50%" stopColor="#D4AF37" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#C5A059" stopOpacity="0.35" />
                </linearGradient>
                <filter
                  id="rlaPacketGlow"
                  x="-50%"
                  y="-50%"
                  width="200%"
                  height="200%"
                >
                  <feGaussianBlur stdDeviation="2.8" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Connecting tracks + animated gold data packets */}
              {[
                { id: "seg1", d: "M 196 48 L 266 48", begin: "0s" },
                { id: "seg2", d: "M 442 48 L 512 48", begin: "0.45s" },
                { id: "seg3", d: "M 688 48 L 758 48", begin: "0.9s" },
              ].map((seg) => (
                <g key={seg.id}>
                  <path
                    d={seg.d}
                    stroke="rgba(197,160,89,0.22)"
                    strokeWidth="2.5"
                    fill="none"
                  />
                  <path
                    id={seg.id}
                    d={seg.d}
                    stroke="url(#rlaGoldPipe)"
                    strokeWidth="2"
                    fill="none"
                    className="animate-chamber-dash"
                  />
                  {/* Moving Glowing Gold Data Packet */}
                  <circle
                    r="4.2"
                    fill="#F5D78E"
                    opacity="0"
                    filter="url(#rlaPacketGlow)"
                  >
                    <animateMotion
                      dur="1.6s"
                      repeatCount="indefinite"
                      begin={seg.begin}
                      path={seg.d}
                    />
                    <animate
                      attributeName="opacity"
                      values="0;1;1;0"
                      keyTimes="0;0.12;0.88;1"
                      dur="1.6s"
                      begin={seg.begin}
                      repeatCount="indefinite"
                    />
                  </circle>
                  {/* Directional chevron arrow */}
                  <path
                    d={
                      seg.id === "seg1"
                        ? "M 259 43 L 266 48 L 259 53"
                        : seg.id === "seg2"
                          ? "M 505 43 L 512 48 L 505 53"
                          : "M 751 43 L 758 48 L 751 53"
                    }
                    fill="none"
                    stroke="#D4AF37"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              ))}

              {/* 4 Pipeline Nodes */}
              {profile.pipelineSteps.map((step, idx) => {
                const x = 14 + idx * 246;
                const isFinal = idx === 3;
                const isActiveStep =
                  idx === 0 ||
                  idx === 1 ||
                  (idx === 2 &&
                    (factors.titleFard || factors.writtenProof)) ||
                  (idx === 3 && readinessScore >= 60);

                return (
                  <g key={step.title} transform={`translate(${x}, 10)`}>
                    <rect
                      x="0"
                      y="0"
                      width="182"
                      height="76"
                      rx="4"
                      fill={
                        isFinal && isActiveStep
                          ? "rgba(197,160,89,0.16)"
                          : "rgba(15,23,42,0.92)"
                      }
                      stroke={
                        isActiveStep
                          ? "rgba(212,175,55,0.85)"
                          : "rgba(197,160,89,0.32)"
                      }
                      strokeWidth={isActiveStep ? "1.5" : "1"}
                    />
                    {/* Step badge */}
                    <rect
                      x="12"
                      y="11"
                      width="22"
                      height="20"
                      rx="2"
                      fill={
                        isActiveStep
                          ? "#C5A059"
                          : "rgba(197,160,89,0.22)"
                      }
                    />
                    <text
                      x="23"
                      y="25"
                      textAnchor="middle"
                      fill={isActiveStep ? "#0A1128" : "#FAF9F6"}
                      fontSize="10.5"
                      fontWeight="700"
                      fontFamily="Inter, sans-serif"
                    >
                      {idx + 1}
                    </text>
                    {/* Live pulse dot */}
                    <circle
                      cx="166"
                      cy="20"
                      r="3.2"
                      fill={isActiveStep ? "#34D399" : "#C5A059"}
                      opacity={isActiveStep ? "0.95" : "0.45"}
                    />
                    {/* Node title */}
                    <text
                      x="42"
                      y="25"
                      fill="#FAF9F6"
                      fontSize="11.5"
                      fontWeight="600"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {step.title}
                    </text>
                    {/* Node dynamic detail */}
                    <text
                      x="12"
                      y="54"
                      fill="#D4AF37"
                      fontSize="10.5"
                      fontWeight="500"
                      fontFamily="Inter, sans-serif"
                    >
                      {step.detail}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Mobile Compact 4-Step Pipeline */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:hidden">
            {profile.pipelineSteps.map((step, idx) => (
              <div
                key={step.title}
                className="flex items-start gap-3 rounded-sm border border-champagne/30 bg-[#0f172a] p-3"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-champagne font-data text-xs font-bold text-midnight">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ivory">
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-champagne">
                    {step.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. INTERACTIVE GRID: TOGGLES + LIVE SCALES & GAUGE + STATUTORY BRIEF */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* LEFT COLUMN (4 cols): Case Readiness Factor Toggles */}
          <div className="flex flex-col justify-between rounded-sm border border-champagne/25 bg-midnight/85 p-5 lg:col-span-4">
            <div>
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <p className="font-data text-[10px] font-semibold uppercase tracking-[0.18em] text-champagne">
                    Step 2 &bull; Evidence &amp; Urgency Audit
                  </p>
                  <h3 className="mt-0.5 font-serif text-lg font-medium text-ivory">
                    Case Strength Factors
                  </h3>
                </div>
                <FileCheck2
                  className="h-5 w-5 text-champagne/90"
                  aria-hidden="true"
                />
              </div>

              <div className="space-y-3">
                {READINESS_FACTORS.map((factor) => {
                  const enabled = factors[factor.key];
                  return (
                    <button
                      key={factor.key}
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => toggleFactor(factor.key)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-sm border p-3.5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne",
                        enabled
                          ? "border-champagne/75 bg-champagne/[0.12] shadow-[0_6px_18px_-10px_rgba(197,160,89,0.5)]"
                          : "border-white/10 bg-[#0f172a]/70 hover:border-champagne/40 hover:bg-[#0f172a]"
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors",
                          enabled
                            ? "border-imperial bg-champagne text-midnight"
                            : "border-ivory/30 bg-transparent text-transparent"
                        )}
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={2.75} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-ivory sm:text-[13px]">
                            {factor.label}
                          </span>
                          <span className="shrink-0 rounded-sm bg-white/10 px-1.5 py-0.5 font-data text-[10px] font-semibold text-champagne">
                            +{factor.weight}%
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-ivory/65">
                          {factor.description}
                        </p>
                        <p className="font-urdu mt-1 text-[11px] text-champagne/90">
                          {factor.urduLabel}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {factors.overseasClient && (
              <div className="mt-4 flex items-start gap-2.5 rounded-sm border border-champagne/35 bg-champagne/10 p-3 text-xs text-ivory/90 animate-chamber-enter">
                <Globe
                  className="mt-0.5 h-4 w-4 shrink-0 text-champagne"
                  aria-hidden="true"
                />
                <span>
                  <strong className="text-champagne">
                    Overseas Protocol Active:
                  </strong>{" "}
                  Embassy-attested Special Power of Attorney wording &amp;
                  remote case tracking enabled.
                </span>
              </div>
            )}
          </div>

          {/* CENTER COLUMN (3 cols): Live SVG Scales of Justice + Circular Ring Gauge */}
          <div className="flex flex-col justify-between gap-5 rounded-sm border border-champagne/25 bg-midnight/85 p-5 lg:col-span-3">
            {/* Circular Readiness Gauge */}
            <div className="flex flex-col items-center border-b border-white/10 pb-5 text-center">
              <p className="font-data text-[10px] font-semibold uppercase tracking-[0.16em] text-champagne">
                Case Readiness &amp; Injunction Index
              </p>

              <div className="relative mt-3 flex h-36 w-36 items-center justify-center">
                <svg
                  viewBox="0 0 140 140"
                  className="h-full w-full -rotate-90"
                  role="img"
                  aria-label={`Case Readiness and Injunction Index: ${readinessScore} percent`}
                >
                  <defs>
                    <linearGradient
                      id="rlaGaugeGrad"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#C5A059" />
                      <stop offset="55%" stopColor="#F0D082" />
                      <stop offset="100%" stopColor="#D4AF37" />
                    </linearGradient>
                    <filter
                      id="rlaGaugeGlow"
                      x="-25%"
                      y="-25%"
                      width="150%"
                      height="150%"
                    >
                      <feGaussianBlur stdDeviation="2.5" result="glow" />
                      <feMerge>
                        <feMergeNode in="glow" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  {/* Track */}
                  <circle
                    cx="70"
                    cy="70"
                    r={gaugeRadius}
                    fill="none"
                    stroke="rgba(250,249,246,0.1)"
                    strokeWidth="9"
                  />
                  {/* Progress Arc */}
                  <circle
                    cx="70"
                    cy="70"
                    r={gaugeRadius}
                    fill="none"
                    stroke="url(#rlaGaugeGrad)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={gaugeCircumference}
                    strokeDashoffset={gaugeOffset}
                    filter="url(#rlaGaugeGlow)"
                    style={{
                      transition:
                        "stroke-dashoffset 620ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-serif text-3xl font-bold tracking-tight text-ivory">
                    {readinessScore}
                    <span className="text-lg text-champagne">%</span>
                  </span>
                  <span className="font-data text-[9px] font-semibold uppercase tracking-[0.16em] text-ivory/60">
                    Index Score
                  </span>
                </div>
              </div>

              <span
                className={cn(
                  "mt-3 inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-data text-[10px] font-semibold uppercase tracking-[0.12em]",
                  tier.badgeClass
                )}
              >
                <Zap className="h-3 w-3" aria-hidden="true" />
                {tier.label}
              </span>
            </div>

            {/* Live Dynamic SVG Scales of Justice (Tarazu) */}
            <div className="flex flex-col items-center text-center">
              <div className="mb-1 flex items-center gap-1.5">
                <Scale
                  className="h-3.5 w-3.5 text-champagne"
                  aria-hidden="true"
                />
                <span className="font-data text-[10px] font-semibold uppercase tracking-[0.16em] text-ivory/75">
                  Live Scales of Justice (Tarazu)
                </span>
              </div>

              <svg
                viewBox="0 0 220 155"
                className="h-36 w-full max-w-[220px]"
                role="img"
                aria-label={`Dynamic Scales of Justice tilted at ${beamTiltDeg} degrees`}
              >
                <defs>
                  <linearGradient
                    id="rlaScaleMetal"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#F5D78E" />
                    <stop offset="50%" stopColor="#C5A059" />
                    <stop offset="100%" stopColor="#8A6B32" />
                  </linearGradient>
                </defs>

                {/* Base Pedestal */}
                <path
                  d="M 74 142 L 146 142 L 138 132 L 82 132 Z"
                  fill="url(#rlaScaleMetal)"
                />
                <rect
                  x="96"
                  y="124"
                  width="28"
                  height="8"
                  rx="2"
                  fill="url(#rlaScaleMetal)"
                />
                {/* Central Pillar */}
                <rect
                  x="106.5"
                  y="32"
                  width="7"
                  height="94"
                  rx="2"
                  fill="url(#rlaScaleMetal)"
                />
                {/* Top Finial */}
                <circle cx="110" cy="24" r="7" fill="url(#rlaScaleMetal)" />
                <circle cx="110" cy="24" r="3" fill="#0f172a" />

                {/* Pivoting Beam Assembly */}
                <g
                  style={{
                    transformOrigin: "110px 42px",
                    transform: `rotate(${beamTiltDeg}deg)`,
                    transition:
                      "transform 680ms cubic-bezier(0.34, 1.56, 0.64, 1)",
                  }}
                >
                  {/* Crossbeam */}
                  <path
                    d="M 38 42 Q 110 34 182 42"
                    fill="none"
                    stroke="url(#rlaScaleMetal)"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  {/* Pivot Pin */}
                  <circle cx="110" cy="42" r="5" fill="#F5D78E" />

                  {/* Left Pan (Opponent / Procedural Hurdles) — counter-rotated so gravity keeps pan level */}
                  <g
                    style={{
                      transformOrigin: "0px 0px",
                      transform: `translate(42px, 42px) rotate(${-beamTiltDeg}deg)`,
                      transition:
                        "transform 680ms cubic-bezier(0.34, 1.56, 0.64, 1)",
                    }}
                  >
                    <line
                      x1="0"
                      y1="0"
                      x2="-18"
                      y2="46"
                      stroke="#C5A059"
                      strokeWidth="1.3"
                      strokeOpacity="0.8"
                    />
                    <line
                      x1="0"
                      y1="0"
                      x2="18"
                      y2="46"
                      stroke="#C5A059"
                      strokeWidth="1.3"
                      strokeOpacity="0.8"
                    />
                    <path
                      d="M -22 46 Q 0 60 22 46 Z"
                      fill="rgba(250,249,246,0.14)"
                      stroke="#C5A059"
                      strokeWidth="1.6"
                    />
                    <text
                      x="0"
                      y="71"
                      textAnchor="middle"
                      fill="rgba(250,249,246,0.55)"
                      fontSize="8"
                      fontWeight="600"
                      fontFamily="Inter, sans-serif"
                    >
                      RISK
                    </text>
                  </g>

                  {/* Right Pan (Client Statutory & Evidence Weight) — counter-rotated */}
                  <g
                    style={{
                      transformOrigin: "0px 0px",
                      transform: `translate(178px, 42px) rotate(${-beamTiltDeg}deg)`,
                      transition:
                        "transform 680ms cubic-bezier(0.34, 1.56, 0.64, 1)",
                    }}
                  >
                    <line
                      x1="0"
                      y1="0"
                      x2="-18"
                      y2="46"
                      stroke="#F5D78E"
                      strokeWidth="1.5"
                    />
                    <line
                      x1="0"
                      y1="0"
                      x2="18"
                      y2="46"
                      stroke="#F5D78E"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M -23 46 Q 0 62 23 46 Z"
                      fill="url(#rlaScaleMetal)"
                      stroke="#F5D78E"
                      strokeWidth="1.6"
                    />
                    <text
                      x="0"
                      y="72"
                      textAnchor="middle"
                      fill="#F5D78E"
                      fontSize="8.2"
                      fontWeight="700"
                      fontFamily="Inter, sans-serif"
                    >
                      MERIT
                    </text>
                  </g>
                </g>
              </svg>

              <p className="mt-1 text-xs font-medium text-champagne">
                {tier.balanceLabel}
              </p>
              <p className="mt-0.5 text-[11px] text-ivory/55">
                {activeFactorList.length} of {READINESS_FACTORS.length} key
                evidentiary factors confirmed
              </p>
            </div>
          </div>

          {/* RIGHT COLUMN (5 cols): Live Pakistani Statutory Brief + Bilingual Summary + WhatsApp Dispatch */}
          <div
            key={profile.key}
            className="flex flex-col justify-between rounded-sm border border-champagne/30 bg-gradient-to-b from-midnight/95 to-[#0b1328] p-5 animate-chamber-enter lg:col-span-5"
          >
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <p className="font-data text-[10px] font-semibold uppercase tracking-[0.18em] text-champagne">
                    Step 3 &bull; Live Pakistani Statutory Brief
                  </p>
                  <h3 className="mt-0.5 font-serif text-lg font-medium text-ivory">
                    {profile.label}
                  </h3>
                </div>
                <span className="font-urdu text-xs text-champagne">
                  {profile.urduLabel}
                </span>
              </div>

              {/* Statutory Citations */}
              <div className="space-y-2.5">
                {profile.statutes.map((statute) => (
                  <div
                    key={statute.code}
                    className="rounded-sm border border-champagne/25 bg-white/[0.03] px-3.5 py-2.5 transition-colors hover:border-champagne/55"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-sm bg-champagne/20 px-2 py-0.5 font-data text-[11px] font-semibold text-champagne">
                        {statute.code}
                      </span>
                      <span className="font-data text-[10.5px] text-ivory/60">
                        {statute.act}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-ivory/80">
                      {statute.summary}
                    </p>
                  </div>
                ))}
              </div>

              {/* Bilingual Strategy Card (English + Nastaliq Urdu) */}
              <div className="mt-4 rounded-sm border border-champagne/30 bg-[#FAF8F5] p-4 text-midnight shadow-inner">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="font-data text-[10px] font-bold uppercase tracking-[0.16em] text-champagne">
                    Chambers Strategic Assessment
                  </span>
                  {factors.urgentStay && (
                    <span className="rounded-sm bg-red-900/10 px-2 py-0.5 font-data text-[9.5px] font-bold uppercase tracking-[0.1em] text-red-800">
                      Urgent Stay Priority
                    </span>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-midnight/85">
                  {profile.englishBrief}
                </p>
                <div className="my-2.5 h-px w-full bg-champagne/30" />
                <p className="font-urdu text-[13px] text-midnight">
                  {profile.urduBrief}
                </p>
              </div>

              {/* Expected Relief Note */}
              <p className="mt-3 text-[11.5px] leading-relaxed text-ivory/70">
                <strong className="text-champagne">Target Relief:</strong>{" "}
                {profile.expectedRelief}{" "}
                {factors.urgentStay && (
                  <span className="text-ivory/90">
                    ({profile.urgencyNote})
                  </span>
                )}
              </p>
            </div>

            {/* Priority WhatsApp Dispatch CTA */}
            <div className="mt-5 border-t border-white/10 pt-4">
              <a
                href={whatsappBriefUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold w-full justify-center py-3.5 text-xs shadow-[0_12px_28px_-10px_rgba(197,160,89,0.55)]"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Send Strategy Brief via WhatsApp
              </a>
              <p className="mt-2 text-center font-data text-[10px] tracking-[0.06em] text-ivory/55">
                Dispatches Ref{" "}
                <span className="text-champagne">{inquiryReferenceId}</span>{" "}
                directly to Senior Chambers (+92 300 4580897) &bull; For
                preliminary informational assessment only.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

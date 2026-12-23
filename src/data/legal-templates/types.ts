export type TemplateLanguage = "en" | "ur";

export type LegalTemplateCategoryId =
  | "corporate"
  | "property"
  | "petitions"
  | "employment"
  | "notices"
  | "digital";

export interface LegalTemplateCategoryMeta {
  id: LegalTemplateCategoryId;
  label: string;
  urduLabel: string;
  shortLabel: string;
  description: string;
}

export interface LegalTemplateDraftVersion {
  title: string;
  subtitle: string;
  governingLaw: string;
  summary: string;
  content: string;
}

export interface LegalTemplateItem {
  id: string;
  slug: string;
  fileStem: string;
  category: LegalTemplateCategoryId;
  code: string;
  keywords: string[];
  en: LegalTemplateDraftVersion;
  ur: LegalTemplateDraftVersion;
}

export const LEGAL_TEMPLATE_CATEGORIES: readonly LegalTemplateCategoryMeta[] = [
  {
    id: "corporate",
    label: "Global & Corporate Business",
    urduLabel: "کارپوریٹ و تجارتی معاہدے",
    shortLabel: "Corporate Business",
    description:
      "Commercial agreements, NDAs, service level contracts, partnership deeds, and MoUs for Pakistani and international enterprises.",
  },
  {
    id: "property",
    label: "Property & Real Estate (Pakistan)",
    urduLabel: "جائیداد و ریئل اسٹیٹ",
    shortLabel: "Property & Real Estate",
    description:
      "Sale agreements, Punjab Rented Premises leases, Special Power of Attorney, and Gift Deeds drafted to Pakistani statutory standards.",
  },
  {
    id: "petitions",
    label: "Pakistani Court Petitions & Applications",
    urduLabel: "عدالتی درخواستیں و دعوے",
    shortLabel: "Court Petitions",
    description:
      "Superior and District Court bail applications, permanent injunction stay suits, and succession certificate petitions.",
  },
  {
    id: "employment",
    label: "Employment & HR",
    urduLabel: "ملازمت و ایچ آر معاہدے",
    shortLabel: "Employment & HR",
    description:
      "Employment contracts, offer letters, and employee confidentiality & non-compete agreements.",
  },
  {
    id: "notices",
    label: "Legal Notices & Affidavits",
    urduLabel: "قانونی نوٹس و بیان حلفی",
    shortLabel: "Notices & Affidavits",
    description:
      "Section 489-F PPC cheque dishonor notices, breach of contract notices, and formal sworn affidavits.",
  },
  {
    id: "digital",
    label: "Digital & Startup Compliance",
    urduLabel: "ڈیجیٹل و اسٹارٹ اپ قوانین",
    shortLabel: "Digital & Startup",
    description:
      "Website privacy policies, terms of service, and digital platform compliance frameworks.",
  },
] as const;

export const LEGAL_DISCLAIMER_EN =
  "Disclaimer: This sample template is provided by Rehmat Law Associates for general informational purposes only and does not constitute formal legal advice. Consult a qualified advocate before executing or filing any legal document.";

export const LEGAL_DISCLAIMER_UR =
  "قانونی وضاحت (ڈسکلیمر): یہ نمونہ دستاویز رحمت لاء ایسوسی ایٹس کی جانب سے صرف عمومی معلومات اور رہنمائی کے لیے فراہم کی گئی ہے اور اسے باقاعدہ قانونی مشورہ تصور نہ کیا جائے۔ کسی بھی قانونی دستاویز پر دستخط کرنے یا عدالت میں دائر کرنے سے قبل کسی مستند وکیل سے مشورہ ضرور کریں۔";

export const DOWNLOADS_FAQS = [
  {
    question:
      "Are these English and Urdu legal templates valid for use in Lahore and across Pakistan?",
    answer:
      "Yes. All property deeds, court petitions, notices, and commercial drafts are structured according to prevailing Pakistani statutes—including the Contract Act 1872, Punjab Rented Premises Act 2009, Code of Criminal Procedure 1898, Code of Civil Procedure 1908, and Succession Act 1925. However, stamp duty value, court fees, and specific case facts must be verified by an advocate prior to execution or filing.",
  },
  {
    question:
      "Can I edit the downloaded Word (.doc) file in both English and Urdu?",
    answer:
      "Yes. Every template is exported as a UTF-8 encoded Microsoft Word (.doc) document with native right-to-left (RTL) formatting and Urdu Nastaliq font styling when Urdu is selected, allowing you to replace bracketed fields such as [Party Name] or [شناختی کارڈ نمبر] directly in Microsoft Word or LibreOffice.",
  },
  {
    question:
      "Do property deeds and affidavits require stamp paper and attestation in Punjab?",
    answer:
      "Yes. In Punjab and Lahore, agreements such as Iqrar Nama Bay, Kiraya Nama, Mukhtar Nama Khas, Hiba Nama, and Affidavits must be printed on appropriate e-Stamp paper of statutory value and attested by a Notary Public, Oath Commissioner, or registered before the Sub-Registrar depending on the nature of the instrument.",
  },
  {
    question:
      "Can Rehmat Law Associates customize, vet, or file a court petition for me?",
    answer:
      "Yes. Our advocates in Lahore review, tailor, vet, and file contracts, legal notices, bail applications, civil injunction suits, and succession petitions before the Lahore High Court, Sessions Courts, Civil Courts, and regulatory forums. You can book a confidential chambers consultation online or by phone.",
  },
  {
    question:
      "How should overseas Pakistanis execute a Special Power of Attorney (Mukhtar Nama Khas)?",
    answer:
      "An overseas Pakistani executing a Special Power of Attorney must sign the deed before the Pakistani Embassy or Consulate General in their country of residence, followed by attestation by the Ministry of Foreign Affairs (MOFA) in Pakistan and statutory stamping/registration before the concerned Sub-Registrar in Lahore or Punjab.",
  },
  {
    question:
      "Why is a Section 489-F PPC legal notice important before initiating cheque dishonor proceedings?",
    answer:
      "Serving a formal written legal notice with banking memo particulars establishes clear documentary notice of dishonor and affords the drawer a final statutory window to settle the liability, strengthening both criminal prosecution under Section 489-F PPC and summary recovery proceedings under Order XXXVII CPC.",
  },
] as const;

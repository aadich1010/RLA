import type { LegalTemplateCategoryId } from "./types";

export interface LegalTemplateCatalogEntry {
  readonly id: string;
  readonly category: LegalTemplateCategoryId;
  readonly titleEn: string;
  readonly titleUr: string;
  readonly keywords: readonly string[];
}

/**
 * Lightweight 18-template metadata index (~3 KB) for instant chatbot matching
 * without pulling the full bilingual legal document bodies into the main bundle.
 */
export const LEGAL_TEMPLATE_CATALOG: readonly LegalTemplateCatalogEntry[] = [
  {
    id: "mutual-nda",
    category: "corporate",
    titleEn: "Mutual Non-Disclosure Agreement (NDA)",
    titleUr: "معاہدہ رازداری (باہمی این ڈی اے)",
    keywords: ["nda", "confidentiality", "non disclosure", "trade secret", "رازداری"],
  },
  {
    id: "service-level-agreement",
    category: "corporate",
    titleEn: "Freelance / Software & Service Level Agreement (SLA)",
    titleUr: "معاہدہ خدمات و سافٹ ویئر ڈویلپمنٹ (ایس ایل اے)",
    keywords: ["sla", "freelance", "software", "service agreement", "contractor", "معاہدہ خدمات"],
  },
  {
    id: "partnership-deed",
    category: "corporate",
    titleEn: "Business Partnership Deed",
    titleUr: "شراکت نامہ کاروبار (پارٹنرشپ ڈیڈ)",
    keywords: ["partnership", "sharakat", "partner", "business deed", "شراکت نامہ"],
  },
  {
    id: "memorandum-of-understanding",
    category: "corporate",
    titleEn: "Memorandum of Understanding (MoU)",
    titleUr: "یادداشتِ مفاہمت (ایم او یو)",
    keywords: ["mou", "memorandum", "understanding", "joint venture", "مفاہمت"],
  },
  {
    id: "property-sale-agreement",
    category: "property",
    titleEn: "Property Sale Agreement (Iqrar Nama Bay)",
    titleUr: "اقرار نامہ بیع جائیداد (مع رسید بیعانہ)",
    keywords: ["iqrar nama", "bayana", "sale agreement", "property sale", "اقرار نامہ", "بیع"],
  },
  {
    id: "rent-agreement-kiraya-nama",
    category: "property",
    titleEn: "Residential & Commercial Rent Agreement (Kiraya Nama)",
    titleUr: "کرایہ نامہ رہائشی و کمرشل جائیداد",
    keywords: ["rent", "kiraya nama", "lease", "tenancy", "landlord", "tenant", "کرایہ نامہ"],
  },
  {
    id: "special-power-of-attorney",
    category: "property",
    titleEn: "Special Power of Attorney (Mukhtar Nama Khas)",
    titleUr: "مختار نامہ خاص (اوورسیز و مقامی)",
    keywords: ["power of attorney", "mukhtar nama", "attorney", "overseas", "مختار نامہ"],
  },
  {
    id: "gift-deed-hiba-nama",
    category: "property",
    titleEn: "Gift Deed (Hiba Nama)",
    titleUr: "ہبہ نامہ جائیداد (بلا عوض انتقالِ ملکیت)",
    keywords: ["gift deed", "hiba nama", "hiba", "ہبہ نامہ"],
  },
  {
    id: "pre-arrest-bail-498",
    category: "petitions",
    titleEn: "Pre-Arrest Bail Application (Section 498 Cr.P.C.)",
    titleUr: "درخواست ضمانت قبل از گرفتاری (دفعہ 498 ضابطہ فوجداری)",
    keywords: ["498", "pre arrest", "pre-arrest", "bail", "zamanat", "ضمانت قبل از گرفتاری"],
  },
  {
    id: "post-arrest-bail-497",
    category: "petitions",
    titleEn: "Post-Arrest Bail Application (Section 497 Cr.P.C.)",
    titleUr: "درخواست ضمانت بعد از گرفتاری (دفعہ 497 ضابطہ فوجداری)",
    keywords: ["497", "post arrest", "post-arrest", "bail", "zamanat", "ضمانت بعد از گرفتاری"],
  },
  {
    id: "permanent-injunction-stay-order",
    category: "petitions",
    titleEn: "Civil Suit for Permanent Injunction (Stay Order — Order 39 Rule 1 & 2 CPC)",
    titleUr: "دعویٰ حکم امتناعی دوامی و عارضی (آرڈر 39 رول 1 و 2 ضابطہ دیوانی)",
    keywords: ["stay order", "injunction", "order 39", "civil suit", "حکم امتناعی"],
  },
  {
    id: "succession-certificate-application",
    category: "petitions",
    titleEn: "Succession Certificate Application (Wirasat Nama)",
    titleUr: "درخواست سرٹیفکیٹ جانشینی و وراثت (دفعہ 372 سکسشن ایکٹ)",
    keywords: ["succession", "wirasat", "inheritance", "legal heirs", "وراثت", "جانشینی"],
  },
  {
    id: "employment-contract-offer-letter",
    category: "employment",
    titleEn: "Standard Employment Contract & Offer Letter",
    titleUr: "معاہدہ ملازمت و تقرری نامہ (آفر لیٹر)",
    keywords: ["employment", "offer letter", "job contract", "hr", "معاہدہ ملازمت"],
  },
  {
    id: "employee-non-compete-confidentiality",
    category: "employment",
    titleEn: "Non-Compete & Employee Confidentiality Agreement",
    titleUr: "ملازم کا معاہدہ رازداری و عدمِ مسابقت",
    keywords: ["non compete", "non-compete", "employee confidentiality", "عدم مسابقت"],
  },
  {
    id: "legal-notice-489f-cheque-dishonor",
    category: "notices",
    titleEn: "Legal Notice for Recovery of Money / Cheque Dishonor (Section 489-F PPC)",
    titleUr: "قانونی نوٹس برائے واپسی رقم و چیک ڈس آنر (دفعہ 489-F تعزیرات پاکستان)",
    keywords: ["489f", "489-f", "cheque", "dishonor", "recovery", "legal notice", "چیک", "قانونی نوٹس"],
  },
  {
    id: "legal-notice-breach-of-contract",
    category: "notices",
    titleEn: "Legal Notice for Breach of Contract",
    titleUr: "قانونی نوٹس برائے خلاف ورزی معاہدہ",
    keywords: ["breach of contract", "legal notice", "default", "خلاف ورزی معاہدہ"],
  },
  {
    id: "affidavit-lost-documents",
    category: "notices",
    titleEn: "Affidavit for Lost Documents (Bayan-e-Halfi)",
    titleUr: "بیان حلفی برائے گمشدگی دستاویزات",
    keywords: ["affidavit", "bayan e halfi", "lost document", "بیان حلفی", "گمشدگی"],
  },
  {
    id: "website-privacy-policy-terms",
    category: "digital",
    titleEn: "Website Privacy Policy & Terms of Service",
    titleUr: "ویب سائٹ پرائیویسی پالیسی و شرائط و ضوابط",
    keywords: ["privacy policy", "terms of service", "website", "startup", "پرائیویسی پالیسی"],
  },
] as const;

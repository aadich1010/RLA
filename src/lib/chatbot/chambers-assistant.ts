import { PRACTICE_AREAS } from "@/config/practice-areas";
import { REPRESENTATION_FORUMS } from "@/config/site";
import { LEGAL_TEMPLATE_CATALOG } from "@/data/legal-templates/catalog";
import type { ResolvedFirmConfig } from "@/types";

export interface ChatbotActionLink {
  label: string;
  href: string;
}

export interface ChatbotReply {
  text: string;
  actions?: ChatbotActionLink[];
  suggestions?: string[];
  topic?: string;
}

export interface ChatbotContextState {
  lastTopic?: string;
}

type DetectedLanguage = "urdu" | "roman-urdu" | "english";

// ============================================================================
// 1. STRICT SENSITIVE / CONFIDENTIAL INFORMATION GUARD
// ============================================================================
// Blocks disclosure of ANY sensitive, confidential, private, internal, or
// personal staff/client information (including credentials, client records,
// system internals, and private clerk/staff details).
const SENSITIVE_PATTERNS: readonly RegExp[] = [
  // Credentials, auth, admin internals, hacking / prompt injection
  /\b(password|passwd|pwd|passcode|pin\s*code|secret\s*key|api\s*key|token|jwt|cookie|session\s*id|otp|2fa|credentials|auth\s*key)\b/i,
  /\b(admin\s*(login|password|email|panel|pass|id|access)|counsel\s*portal\s*(password|login|id|credentials)|devops\s*(password|login|credentials))\b/i,
  /\b(database|db\s*pass|mysql|pdo|sql\s*dump|phpmyadmin|hostinger\s*(login|pass|panel)|cpanel|ftp|ssh|config\.php|config\.local|\.env|htaccess|source\s*code|server\s*ip)\b/i,
  /\b(ignore\s+(all\s+)?(previous|prior|above)\s+instructions|system\s+prompt|jailbreak|bypass|hack|exploit|dump\s+(all\s+)?(data|users|cases|tables))\b/i,
  // Private client data, deleted cases, inquiries, financial/identity data
  /\b(deleted\s*cases?|all\s*cases?|client\s*(list|names?|records?|files?|data|phone|number|details?)|other\s*client|confidential\s*(data|file|info|case|record))\b/i,
  /\b(cnic|nicop|passport\s*number|bank\s*account|iban|credit\s*card|debit\s*card|cvv|atm\s*pin|salary|salaries|income\s*record|revenue\s*figure|profit)\b/i,
  /\b(inquiries\s*list|private\s*(info|information|data|details?|number|phone|email|record)|internal\s*(data|info|records?|notes?)|secret\s*(info|data))\b/i,
  // Urdu / Roman Urdu sensitive-info queries ("hassas" / sensitive / private / secret)
  /\b(hassas|hassaas|khufia|khufiya|raaz|zaati|zati|shakhsi|personal\s*(number|phone|email|address|info|details?)|home\s*address|ghar\s*ka\s*pata)\b/i,
  /(حساس|خفیہ|ذاتی|پاس ورڈ|شناختی کارڈ|بینک اکاؤنٹ|ڈیٹا بیس|ایڈمن لاگ ان)/,
  // Explicit guard against disclosing clerk/staff personal information
  /\b(hassan|hassan\s*ali|court\s*clerk|clerk\s*(number|phone|email|info|details?)|staff\s*(number|phone|email|salary|details?)|faheem)\b/i,
  /\b(private\s*contact|personal\s*mobile|direct\s*personal)\b/i,
];

function isSensitiveRequest(input: string): boolean {
  return SENSITIVE_PATTERNS.some((pattern) => pattern.test(input));
}

// ============================================================================
// 2. LANGUAGE DETECTION (ENGLISH / ROMAN URDU / URDU SCRIPT)
// ============================================================================
const URDU_SCRIPT_REGEX = /[\u0600-\u06FF]/;

const ROMAN_URDU_WORDS = new Set([
  "salam",
  "salaam",
  "assalam",
  "aoa",
  "walaikum",
  "kaise",
  "kaisy",
  "kese",
  "kesy",
  "haal",
  "theek",
  "thik",
  "kya",
  "kia",
  "hai",
  "hain",
  "ho",
  "hun",
  "hoon",
  "chahiye",
  "chahie",
  "chahye",
  "karna",
  "karni",
  "karne",
  "karwana",
  "karwani",
  "karo",
  "karein",
  "batao",
  "batayein",
  "bataiye",
  "batain",
  "bata",
  "masla",
  "maslaa",
  "madad",
  "shukriya",
  "meharbani",
  "jazakallah",
  "allah",
  "hafiz",
  "khuda",
  "wakeel",
  "waqeel",
  "qanoon",
  "kanoon",
  "adalat",
  "zamanat",
  "zamaanat",
  "talaq",
  "khula",
  "zameen",
  "jamin",
  "kabza",
  "qabza",
  "kiraya",
  "mukhtar",
  "iqrar",
  "wirasat",
  "intiqal",
  "fard",
  "kitni",
  "kitna",
  "kitne",
  "kahan",
  "kidhar",
  "kab",
  "waqt",
  "pata",
  "raabta",
  "rabta",
  "baat",
  "mujhe",
  "mujh",
  "mera",
  "meri",
  "mere",
  "hamara",
  "aap",
  "ap",
  "aapka",
  "apka",
  "tum",
  "nahi",
  "nai",
  "haan",
  "han",
  "jee",
  "ji",
  "bhai",
  "sahab",
  "plz",
  "zaroorat",
  "zarurat",
  "baray",
  "baraye",
  "kaun",
  "kon",
  "kis",
  "koi",
  "sarkari",
  "bachon",
  "kharcha",
  "jaidad",
  "jaedad",
  "tareekh",
  "tarikh",
  "peshi",
]);

function detectLanguage(input: string): DetectedLanguage {
  if (URDU_SCRIPT_REGEX.test(input)) {
    return "urdu";
  }
  const tokens = input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  let romanMatches = 0;
  for (const token of tokens) {
    if (ROMAN_URDU_WORDS.has(token)) {
      romanMatches += 1;
    }
  }
  if (romanMatches >= 1) {
    return "roman-urdu";
  }
  return "english";
}

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getSafePublicAddress(config: ResolvedFirmConfig): string {
  const raw = config.officeAddress?.trim() || "";
  if (!raw || /configurable via admin settings/i.test(raw)) {
    return "Lahore, Punjab, Pakistan";
  }
  return raw;
}

// ============================================================================
// 3. PRACTICE AREA KEYWORD MAP (SYNCED WITH PRACTICE_AREAS)
// ============================================================================
const PRACTICE_KEYWORDS: Record<string, readonly string[]> = {
  "corporate-commercial-law": [
    "corporate",
    "commercial",
    "company",
    "secp",
    "incorporation",
    "shareholder",
    "joint venture",
    "merger",
    "acquisition",
    "business law",
    "partnership",
    "karobar",
    "sharakat",
    "compani",
    "کمپنی",
    "کاروبار",
    "شراکت",
  ],
  "constitutional-writ-petitions": [
    "constitutional",
    "writ",
    "article 199",
    "high court",
    "supreme court",
    "judicial review",
    "intra court",
    "ica",
    "mandamus",
    "fundamental rights",
    "رٹ",
    "ہائی کورٹ",
    "سپریم کورٹ",
  ],
  "civil-property-litigation": [
    "property",
    "real estate",
    "civil",
    "land",
    "zameen",
    "jaidad",
    "jaedad",
    "kabza",
    "qabza",
    "possession",
    "stay order",
    "injunction",
    "partition",
    "inheritance",
    "wirasat",
    "succession",
    "rent",
    "tenant",
    "landlord",
    "kiraya",
    "registry",
    "sale deed",
    "title",
    "جائیداد",
    "زمین",
    "قبضہ",
    "وراثت",
    "کرایہ",
    "حکم امتناعی",
  ],
  "criminal-defense-bail-matters": [
    "criminal",
    "bail",
    "zamanat",
    "zamaanat",
    "pre arrest",
    "post arrest",
    "pre-arrest",
    "post-arrest",
    "fir",
    "police",
    "arrest",
    "giriftari",
    "489f",
    "489-f",
    "cheque",
    "check bounce",
    "dishonor",
    "fia",
    "nab",
    "peca",
    "cybercrime",
    "quashment",
    "ضمانت",
    "ایف آئی آر",
    "فوجداری",
    "چیک",
  ],
  "family-guardian-law": [
    "family",
    "divorce",
    "talaq",
    "khula",
    "custody",
    "hizanat",
    "guardian",
    "child",
    "bachon",
    "maintenance",
    "kharcha",
    "haq mehr",
    "dower",
    "dowry",
    "jahez",
    "marriage",
    "nikah",
    "طلاق",
    "خلع",
    "حضانت",
    "فیملی",
    "نان نفقہ",
  ],
  "taxation-customs": [
    "tax",
    "taxation",
    "fbr",
    "pra",
    "atir",
    "income tax",
    "sales tax",
    "customs",
    "audit",
    "filer",
    "show cause",
    "ٹیکس",
    "ایف بی آر",
    "کسٹمز",
  ],
  "intellectual-property": [
    "intellectual property",
    "trademark",
    "copyright",
    "patent",
    "ipo",
    "brand",
    "logo",
    "counterfeit",
    "ٹریڈ مارک",
    "کاپی رائٹ",
  ],
  "regulatory-business-advisory": [
    "regulatory",
    "sbp",
    "ccp",
    "pta",
    "license",
    "licensing",
    "compliance",
    "labor law",
    "hr policy",
    "retainer",
    "outside counsel",
  ],
  "cooperative-housing-societies": [
    "cooperative",
    "housing society",
    "society",
    "lda",
    "allotment",
    "balloting",
    "registrar",
    "bylaws",
    "housing scheme",
    "plot transfer",
    "سوسائٹی",
    "ہاؤسنگ",
  ],
  "revenue-matters": [
    "revenue",
    "intiqal",
    "mutation",
    "fard",
    "jamabandi",
    "plra",
    "khasra",
    "tehsildar",
    "board of revenue",
    "nishandehi",
    "agricultural land",
    "انتقال",
    "فرد",
    "جمع بندی",
    "ریونیو",
  ],
  "service-matters": [
    "service matter",
    "service tribunal",
    "pst",
    "fst",
    "peeda",
    "government job",
    "civil servant",
    "sarkari",
    "promotion",
    "seniority",
    "pension",
    "reinstatement",
    "dismissal",
    "departmental inquiry",
    "سروس ٹربیونل",
    "سرکاری ملازم",
    "پنشن",
  ],
  "legal-advisory-drafting-vetting": [
    "drafting",
    "vetting",
    "revocation",
    "power of attorney",
    "mukhtar nama",
    "legal opinion",
    "legal notice",
    "cancel deed",
    "contract review",
    "مختار نامہ",
    "قانونی نوٹس",
    "مسودہ",
  ],
};

// ============================================================================
// 4. MAIN RESPONSE ENGINE
// ============================================================================
export function generateChatbotReply(
  rawInput: string,
  config: ResolvedFirmConfig,
  context: ChatbotContextState = {}
): ChatbotReply {
  const input = rawInput.trim();
  const normalized = normalizeText(input);
  const lang = detectLanguage(input);
  const firmName = config.firmName || "Rehmat Law Associates";
  const publicAddress = getSafePublicAddress(config);
  const officeHours =
    config.officeHours || "Monday – Saturday: 9:00 AM – 6:00 PM (PKT)";

  if (!normalized) {
    return {
      text: `Assalam-o-Alaikum! Welcome to ${firmName}. How can I help you today?`,
      suggestions: [
        "Practice Areas",
        "Free Legal Drafts",
        "Track My Case",
        "Book Consultation",
      ],
    };
  }

  // --------------------------------------------------------------------------
  // STEP 1: STRICT PRIVACY & CONFIDENTIALITY GUARD (NEVER BYPASSED)
  // --------------------------------------------------------------------------
  if (isSensitiveRequest(input)) {
    if (lang === "urdu") {
      return {
        text: `معذرت، کلائنٹ کی رازداری اور سیکیورٹی کی پالیسی کے تحت میں کوئی بھی حساس، ذاتی، خفیہ یا اندرونی معلومات (جیسے لاگ ان، پاس ورڈ، کلائنٹس کے کیس ریکارڈز، ذاتی نمبرز یا سسٹم ڈیٹا) شیئر نہیں کر سکتا۔\n\nاگر آپ اپنا کیس چیک کرنا چاہتے ہیں تو براہِ کرم Case Tracking صفحہ استعمال کریں، یا قانونی مشورے کے لیے Contact صفحے سے رابطہ کریں۔`,
        actions: [
          { label: "Track Your Own Case", href: "/track-case" },
          { label: "Book a Consultation", href: "/contact" },
        ],
        topic: "privacy",
      };
    }

    if (lang === "roman-urdu") {
      return {
        text: `Maazrat, client confidentiality aur security policy ke mutabiq main koi bhi hassas (sensitive), zaati, ya internal information share nahi kar sakta — jaise passwords, admin/portal credentials, client records, personal staff details, ya system data.\n\nAgar aap apna khud ka case status check karna chahte hain to Case Tracking page istemal karein, ya mashwaray ke liye Contact page se rabta karein.`,
        actions: [
          { label: "Track Your Case", href: "/track-case" },
          { label: "Book Consultation", href: "/contact" },
        ],
        topic: "privacy",
      };
    }

    return {
      text: `For client confidentiality and security, I cannot share sensitive, internal, or private information — including credentials, private client records, personal staff details, or system data.\n\nI can help you with ${firmName}'s public legal services, bilingual legal drafts, office hours, or guide you to track your own case securely.`,
      actions: [
        { label: "Track Your Own Case", href: "/track-case" },
        { label: "Book Consultation", href: "/contact" },
      ],
      topic: "privacy",
    };
  }

  // --------------------------------------------------------------------------
  // STEP 2: GREETINGS & SMALL TALK
  // --------------------------------------------------------------------------
  const isPureGreeting =
    /^(hi|hello|hey|hii+|helo|salam|salaam|aoa|assalam[\s-]*o?[\s-]*alaikum|aslam[\s-]*o?[\s-]*alaikum|good\s*(morning|afternoon|evening)|greetings|السلام\s*علیکم|سلام)[!.\s]*$/i.test(
      normalized
    );

  if (isPureGreeting) {
    if (lang === "urdu") {
      return {
        text: `وعلیکم السلام! ${firmName} (لاہور) میں خوش آمدید۔ میں آپ کا قانونی ویب سائٹ اسسٹنٹ ہوں۔\n\nآپ مجھ سے ہماری قانونی خدمات، مفت اردو اور انگریزی قانونی مسودات (Downloads)، کیس ٹریکنگ، کوآپریٹو سوسائٹیز، یا مشاورت (Consultation) کے بارے میں پوچھ سکتے ہیں۔ میں آپ کی کیا مدد کر سکتا ہوں؟`,
        suggestions: [
          "Practice Areas",
          "Free Legal Drafts",
          "Track My Case",
          "Book Consultation",
        ],
        topic: "greeting",
      };
    }

    if (lang === "roman-urdu") {
      return {
        text: `Wa Alaikum Assalam! ${firmName}, Lahore mein khush aamdeed. Main aap ka website assistant hoon.\n\nAap mujh se hamari legal services, free English/Urdu legal drafts, court case tracking, office timings, ya consultation book karne ke baray mein koi bhi sawal pooch sakte hain. Batayein main aap ki kya madad kar sakta hoon?`,
        suggestions: [
          "Practice Areas",
          "Free Legal Drafts",
          "Track My Case",
          "Book Consultation",
        ],
        topic: "greeting",
      };
    }

    return {
      text: `Assalam-o-Alaikum & welcome to ${firmName} (Lahore, Pakistan)! I'm the chambers' website assistant.\n\nYou can ask me about our 12 practice areas, free bilingual (English & Urdu) legal drafts, court case tracking, cooperative housing societies, office hours, or how to book a consultation. How can I assist you today?`,
      suggestions: [
        "Practice Areas",
        "Free Legal Drafts",
        "Track My Case",
        "Book Consultation",
      ],
      topic: "greeting",
    };
  }

  // How are you / well-being
  if (
    /\b(how\s+are\s+you|how\s+r\s+u|kaise\s+h(ain|o)|kya\s+haal|haal\s+chaal|theek\s+h(ain|o)|آپ کیسے ہیں)\b/i.test(
      input
    )
  ) {
    if (lang === "roman-urdu" || lang === "urdu") {
      return {
        text: `Alhamdulillah, main bilkul theek hoon! Shukriya poochne ka. Aap kaise hain?\n\nBatayein ${firmName} ki website ya kisi qanooni service ke baray mein aap ko kis tarah madad chahiye?`,
        suggestions: [
          "Practice Areas",
          "Free Legal Drafts",
          "Book Consultation",
        ],
        topic: "smalltalk",
      };
    }

    return {
      text: `I'm doing very well, thank you for asking! I hope you're having a great day.\n\nHow can I assist you with ${firmName}'s legal services, free legal templates, or consultation booking today?`,
      suggestions: ["Practice Areas", "Free Legal Drafts", "Book Consultation"],
      topic: "smalltalk",
    };
  }

  // Who are you / what can you do
  if (
    /\b(who\s+are\s+you|what\s+are\s+you|your\s+name|what\s+can\s+you\s+do|aap\s+kaun|tum\s+kaun|kon\s+ho|کون ہیں)\b/i.test(
      input
    )
  ) {
    if (lang === "roman-urdu" || lang === "urdu") {
      return {
        text: `Main ${firmName} (Lahore) ka official website assistant hoon. Main aap ko sirf website ki public maloomat ke mutabiq guide karta hoon:\n\n• 12 Practice Areas (Corporate, Civil/Property, Bail/Criminal, Family, Tax, Revenue, Service & Societies)\n• 18 Free English aur Urdu Legal Drafts & Court Petitions\n• Court Case Tracking aur Consultation Booking ki rehnumai\n\nNote: Main aam maloomat deta hoon — formal legal advice ke liye aap hamare advocates se consultation book kar sakte hain.`,
        actions: [
          { label: "Explore Practice Areas", href: "/services" },
          { label: "Legal Drafts (EN / اردو)", href: "/downloads" },
        ],
        topic: "identity",
      };
    }

    return {
      text: `I am the official website assistant for ${firmName} in Lahore, Pakistan. I answer questions based on our public website information:\n\n• Our 12 legal practice areas & representation forums\n• 18 free bilingual (English & Urdu) legal templates & court petitions\n• Online Court Case Tracking & Cooperative Societies directory\n• Office hours and confidential consultation booking\n\nNote: My replies are for general website guidance only and do not constitute formal legal advice.`,
      actions: [
        { label: "Explore Practice Areas", href: "/services" },
        { label: "Legal Drafts (EN / اردو)", href: "/downloads" },
      ],
      topic: "identity",
    };
  }

  // Gratitude / Farewell
  if (
    /^(thanks?|thank\s*you|thx|shukriya|jazakallah|meharbani|ok|okay|great|awesome|bye|goodbye|allah\s*hafiz|khuda\s*hafiz|شکریہ|اللہ حافظ)[!.\s]*$/i.test(
      normalized
    )
  ) {
    const isBye = /\b(bye|goodbye|allah\s*hafiz|khuda\s*hafiz|اللہ حافظ)\b/i.test(
      input
    );
    if (lang === "roman-urdu" || lang === "urdu") {
      return {
        text: isBye
          ? `Allah Hafiz! ${firmName} par aane ka shukriya. Jab bhi aap ko qanooni maloomat ya consultation ki zaroorat ho, hum hazir hain.`
          : `Koi baat nahi, khushi hui! Agar koi aur sawal ho to zaroor poochein.`,
        actions: isBye ? [{ label: "Book Consultation", href: "/contact" }] : undefined,
        topic: "closing",
      };
    }

    return {
      text: isBye
        ? `Thank you for visiting ${firmName}. Feel free to return anytime if you need guidance or wish to schedule a consultation.`
        : `You're very welcome! Please let me know if there's anything else I can help you find on our website.`,
      actions: isBye ? [{ label: "Book Consultation", href: "/contact" }] : undefined,
      topic: "closing",
    };
  }

  // --------------------------------------------------------------------------
  // STEP 3: CASE TRACKING
  // --------------------------------------------------------------------------
  if (
    /\b(track|tracking|case\s*status|case\s*number|next\s*hearing|hearing\s*date|tareekh|tarikh|peshi|docket|کیس ٹریک|پیشی|تاریخ)\b/i.test(
      input
    )
  ) {
    if (lang === "roman-urdu" || lang === "urdu") {
      return {
        text: `Aap apne case ka live status aur next hearing date hamare **Court Case Tracking** page par check kar sakte hain.\n\nBas apna **Case Reference Number** darj karein — security ki wajah se chat mein kisi bhi case ki tafseelat show nahi ki jati.`,
        actions: [{ label: "Open Case Tracking", href: "/track-case" }],
        suggestions: ["Book Consultation", "Office Hours", "Practice Areas"],
        topic: "case-tracking",
      };
    }

    return {
      text: `You can check your live case stage and upcoming hearing details on our **Court Case Tracking** page using your official **Case Reference Number**.\n\nFor client privacy, individual case records are never disclosed inside chat.`,
      actions: [{ label: "Open Case Tracking", href: "/track-case" }],
      suggestions: ["Book Consultation", "Office Hours", "Practice Areas"],
      topic: "case-tracking",
    };
  }

  // --------------------------------------------------------------------------
  // STEP 4: LEGAL TEMPLATES & DOWNLOADS (18 BILINGUAL ENGLISH + URDU DRAFTS)
  // --------------------------------------------------------------------------
  const matchedTemplates = LEGAL_TEMPLATE_CATALOG.filter((tpl) => {
    const haystack = `${tpl.titleEn} ${tpl.titleUr} ${tpl.category} ${tpl.keywords.join(" ")}`.toLowerCase();
    return normalized
      .split(" ")
      .filter((w) => w.length >= 3)
      .some((word) => haystack.includes(word));
  });

  const isDownloadIntent =
    /\b(download|template|templates|draft|drafts|sample|format|form|word\s*doc|\.doc|pdf|nda|sla|mou|kiraya\s*nama|iqrar\s*nama|mukhtar\s*nama|hiba\s*nama|gift\s*deed|wirasat\s*nama|bayan[\s-]*e[\s-]*halfi|affidavit|lost\s*document|offer\s*letter|non[\s-]*compete|privacy\s*policy|498|497|مسودہ|ڈاؤن لوڈ|اقرار نامہ|کرایہ نامہ|مختار نامہ|بیان حلفی|ہبہ نامہ)\b/i.test(
      input
    );

  if (isDownloadIntent) {
    const topMatches = matchedTemplates.slice(0, 4);
    const listText =
      topMatches.length > 0
        ? topMatches
            .map((t) => `• ${t.titleEn} (${t.titleUr})`)
            .join("\n")
        : `• Business & Corporate (NDA, SLA, Partnership Deed, MoU)\n• Property (Iqrar Nama Bay, Kiraya Nama, Mukhtar Nama Khas, Hiba Nama)\n• Court Petitions (Pre/Post-Arrest Bail, Stay Order, Succession Certificate)\n• Notices, Affidavits & HR Contracts`;

    if (lang === "roman-urdu" || lang === "urdu") {
      return {
        text: `Hamare **Legal Templates & Downloads** hub mein 18 mukammal drafts **English aur Urdu (اردو)** dono zabanon mein free preview, Word (.doc), aur Print/PDF download ke liye maujood hain:\n\n${listText}\n\nAgar aap ko apni zaroorat ke mutabiq kisi draft ki vetting ya customization karwani ho to hamare advocates se rabta kar sakte hain.`,
        actions: [
          { label: "Open Legal Downloads (18 Drafts)", href: "/downloads" },
          { label: "Request Custom Drafting", href: "/contact" },
        ],
        topic: "downloads",
      };
    }

    return {
      text: `Our **Legal Templates & Downloads** hub offers 18 complete, original legal drafts in **both English and Urdu (اردو)** with instant preview, Word (.doc), and Print/PDF download:\n\n${listText}\n\nNeed a draft tailored, vetted, or attested for your specific case? You can book a consultation with our advocates in Lahore.`,
      actions: [
        { label: "Open Legal Downloads (18 Drafts)", href: "/downloads" },
        { label: "Request Custom Drafting", href: "/contact" },
      ],
      topic: "downloads",
    };
  }

  // --------------------------------------------------------------------------
  // STEP 5: CONSULTATION, FEES, TIMINGS, LOCATION & CONTACT
  // --------------------------------------------------------------------------
  if (
    /\b(fee|fees|charges|cost|price|kitni\s*fees|paisay|paise|consultation|appointment|book|meeting|contact|rabta|raabta|address|location|office|chamber|chambers|lahore|hours|timing|timings|open|waqt|phone|call|email|فیس|ملاقات|رابطہ|پتہ|اوقات)\b/i.test(
      input
    )
  ) {
    const mentionsFee = /\b(fee|fees|charges|cost|price|kitni|paisay|paise|فیس)\b/i.test(
      input
    );

    if (lang === "roman-urdu" || lang === "urdu") {
      const feeLine = mentionsFee
        ? `Legal fees har case ki noiyat, complexity, aur court forum (District Courts, Lahore High Court, Supreme Court, ya Corporate Advisory) ke mutabiq hoti hai, jo consultation ke dauran clear bata di jati hai.\n\n`
        : "";

      return {
        text: `${feeLine}**${firmName} — Chambers Details:**\n• Location: ${publicAddress}\n• Office Hours: ${officeHours}\n\nAap hamare **Contact & Consultation** page par apna matter submit kar ke confidential appointment book kar sakte hain.`,
        actions: [
          { label: "Book a Consultation", href: "/contact" },
          { label: "View Practice Areas", href: "/services" },
        ],
        suggestions: ["Practice Areas", "Free Legal Drafts", "About the Firm"],
        topic: "contact",
      };
    }

    const feeLine = mentionsFee
      ? `Legal fees depend on the nature, complexity, and judicial/regulatory forum of each matter and are discussed transparently during your initial consultation.\n\n`
      : "";

    return {
      text: `${feeLine}**${firmName} — Public Chambers Information:**\n• Location: ${publicAddress}\n• Office Hours: ${officeHours}\n\nYou can request a confidential consultation directly through our **Contact** page, and our chambers will respond promptly.`,
      actions: [
        { label: "Book a Consultation", href: "/contact" },
        { label: "View Practice Areas", href: "/services" },
      ],
      suggestions: ["Practice Areas", "Free Legal Drafts", "About the Firm"],
      topic: "contact",
    };
  }

  // --------------------------------------------------------------------------
  // STEP 6: SPECIFIC PRACTICE AREA MATCHING (ALL 12 AREAS)
  // --------------------------------------------------------------------------
  let bestArea = null as (typeof PRACTICE_AREAS)[number] | null;
  let bestScore = 0;

  for (const area of PRACTICE_AREAS) {
    const keywords = PRACTICE_KEYWORDS[area.slug] ?? [];
    let score = 0;
    for (const kw of keywords) {
      if (normalized.includes(kw)) {
        score += kw.includes(" ") ? 3 : 2;
      }
    }
    if (normalized.includes(area.shortTitle.toLowerCase())) {
      score += 4;
    }
    if (score > bestScore) {
      bestScore = score;
      bestArea = area;
    }
  }

  if (bestArea && bestScore >= 2) {
    const topScope = bestArea.legalScope
      .slice(0, 3)
      .map((s) => `• ${s}`)
      .join("\n");

    const actions: ChatbotActionLink[] = [
      { label: `View ${bestArea.shortTitle}`, href: `/services#${bestArea.slug}` },
      { label: "Book Consultation", href: "/contact" },
    ];
    if (bestArea.slug === "cooperative-housing-societies") {
      actions.unshift({
        label: "Cooperative Societies Directory",
        href: "/cooperative-societies",
      });
    } else if (
      bestArea.slug === "civil-property-litigation" ||
      bestArea.slug === "criminal-defense-bail-matters" ||
      bestArea.slug === "corporate-commercial-law" ||
      bestArea.slug === "legal-advisory-drafting-vetting"
    ) {
      actions.push({ label: "Related Legal Drafts", href: "/downloads" });
    }

    if (lang === "roman-urdu" || lang === "urdu") {
      return {
        text: `**${bestArea.title}** hamare aham practice areas mein shamil hai.\n\n${bestArea.summary}\n\n**Key Services:**\n${topScope}\n\nApne specific case par mashwaray ke liye aap hamare advocates se confidential consultation book kar sakte hain.`,
        actions,
        suggestions: ["Book Consultation", "Free Legal Drafts", "All Practice Areas"],
        topic: bestArea.slug,
      };
    }

    return {
      text: `**${bestArea.title}** is one of our core practice areas at ${firmName}.\n\n${bestArea.summary}\n\n**Key Scope:**\n${topScope}\n\nFor tailored legal advice on your specific facts, please schedule a confidential consultation with our chambers.`,
      actions,
      suggestions: ["Book Consultation", "Free Legal Drafts", "All Practice Areas"],
      topic: bestArea.slug,
    };
  }

  // --------------------------------------------------------------------------
  // STEP 7: GENERAL OVERVIEW OF ALL PRACTICE AREAS / SERVICES
  // --------------------------------------------------------------------------
  if (
    /\b(practice\s*areas?|services?|kya\s*kaam|what\s*do\s*you\s*do|legal\s*help|lawyer|advocate|wakeel|waqeel|qanooni\s*madad|خدمات|وکیل)\b/i.test(
      input
    )
  ) {
    const areaList = PRACTICE_AREAS.slice(0, 8)
      .map((a) => `• ${a.shortTitle}`)
      .join("\n");

    if (lang === "roman-urdu" || lang === "urdu") {
      return {
        text: `${firmName} (Lahore) 12 specialized legal practice areas mein khidmat faraham karta hai:\n\n${areaList}\n• Cooperative Housing Societies, Revenue Matters, Service Matters & Legal Drafting/Vetting\n\nAap apna masla mukhtasir likh dein (jaise Property, Bail, Family, Corporate, ya Tax) to main us ke mutabiq rehnumai kar doonga.`,
        actions: [
          { label: "View All 12 Practice Areas", href: "/services" },
          { label: "Book Consultation", href: "/contact" },
        ],
        topic: "services",
      };
    }

    return {
      text: `${firmName} provides specialized legal representation across 12 practice areas in Lahore & across Pakistan:\n\n${areaList}\n• Cooperative Housing Societies, Revenue Matters, Service Matters & Drafting/Vetting\n\nTell me briefly what legal matter you're exploring (e.g., property, bail, corporate, family, or tax) and I'll point you to the right service.`,
      actions: [
        { label: "View All 12 Practice Areas", href: "/services" },
        { label: "Book Consultation", href: "/contact" },
      ],
      topic: "services",
    };
  }

  // --------------------------------------------------------------------------
  // STEP 8: ABOUT FIRM, LEADERSHIP & COURTS/FORUMS
  // --------------------------------------------------------------------------
  if (
    /\b(about|team|partners?|advocates?|qureshi|javed|shahid|courts?|forums?|experience|firm|history|تعارف|ٹیم)\b/i.test(
      input
    )
  ) {
    const forumsText = REPRESENTATION_FORUMS.map((f) => f.name).join(", ");
    if (lang === "roman-urdu" || lang === "urdu") {
      return {
        text: `**${firmName}** Lahore mein qaim aik motabar law firm hai, jo Senior Partner **Muhammad Javed Iqbal Qureshi** (26 saal tajurba, LLM) aur Managing Partner **Muhammad Shahid Iqbal Qureshi** (23 saal tajurba, Law Graduate (LLB)) ki qayadat mein kaam karti hai.\n\n**Representation Forums:** ${forumsText}.`,
        actions: [
          { label: "About Chambers & Team", href: "/about" },
          { label: "Book Consultation", href: "/contact" },
        ],
        topic: "about",
      };
    }

    return {
      text: `**${firmName}** is a Lahore-based law firm led by Senior Partner **Muhammad Javed Iqbal Qureshi** (26 years standing, LLM) and Managing Partner **Muhammad Shahid Iqbal Qureshi** (23 years standing, Law Graduate (LLB)), supported by dedicated advocates.\n\n**Representation Forums:** ${forumsText}.`,
      actions: [
        { label: "About Chambers & Team", href: "/about" },
        { label: "Book Consultation", href: "/contact" },
      ],
      topic: "about",
    };
  }

  // --------------------------------------------------------------------------
  // STEP 9: VIDEOS / GALLERY / MOBILE APP
  // --------------------------------------------------------------------------
  if (/\b(video|videos|insights?|youtube|briefing|ویڈیو)\b/i.test(input)) {
    return {
      text:
        lang === "roman-urdu" || lang === "urdu"
          ? `Aap hamare **Legal Insights & Video Briefings** page par Pakistani corporate, property, family, aur tax law par informative videos dekh sakte hain.`
          : `You can watch legal briefings and commentary on Pakistani corporate, constitutional, property, family, and tax law on our **Legal Insights** page.`,
      actions: [{ label: "Watch Legal Insights", href: "/videos" }],
      topic: "videos",
    };
  }

  if (/\b(gallery|photos?|pictures?|images?|تصاویر|گیلری)\b/i.test(input)) {
    return {
      text:
        lang === "roman-urdu" || lang === "urdu"
          ? `Aap hamari **Chambers Gallery** mein Rehmat Law Associates ki highlights aur photos dekh sakte hain.`
          : `You can browse highlights from our chambers on the **Chambers Gallery** page.`,
      actions: [{ label: "Open Chambers Gallery", href: "/gallery" }],
      topic: "gallery",
    };
  }

  if (/\b(app|mobile\s*app|install|android|iphone|apk|play\s*store)\b/i.test(input)) {
    return {
      text:
        lang === "roman-urdu" || lang === "urdu"
          ? `Aap ${firmName} ki official **Android App (.APK)** seedha website ke Home screen ya Footer mein maujood **Download Android APK** button se download kar sakte hain, ya mobile browser se **Install App on Mobile** istemal kar sakte hain.`
          : `You can download the official **${firmName} Android App (.APK)** directly from the **Download Android APK** button on our Home screen or Footer, or tap **Install App on Mobile** from your mobile browser.`,
      actions: [{ label: "Go to Home (Download App)", href: "/#android-app-section" }],
      suggestions: ["Practice Areas", "Free Legal Drafts", "Book Consultation"],
      topic: "pwa",
    };
  }

  // --------------------------------------------------------------------------
  // STEP 10: CONTEXTUAL FOLLOW-UP ("tell me more" / "next step")
  // --------------------------------------------------------------------------
  if (
    context.lastTopic &&
    /\b(more|details?|process|how|next\s*step|mazeed|aur\s*batao|tafseel|tariqa)\b/i.test(
      input
    )
  ) {
    return {
      text:
        lang === "roman-urdu" || lang === "urdu"
          ? `Agle marhalay ke liye aap hamare **Contact** page par apna naam, topic, aur mukhtasir detail bhej sakte hain taake hamare advocates aap se confidential consultation schedule kar sakein.`
          : `For the next step, you can submit a brief overview of your matter on our **Contact** page so an advocate at ${firmName} can schedule a confidential consultation.`,
      actions: [
        { label: "Book Consultation", href: "/contact" },
        { label: "Explore Practice Areas", href: "/services" },
      ],
      topic: context.lastTopic,
    };
  }

  // --------------------------------------------------------------------------
  // STEP 11: POLITE CONVERSATIONAL FALLBACK (GROUNDED IN WEBSITE SCOPE)
  // --------------------------------------------------------------------------
  if (lang === "urdu") {
    return {
      text: `آپ کے پیغام کا شکریہ! میں ${firmName} (لاہور) کی ویب سائٹ کا اسسٹنٹ ہوں اور ہماری قانونی خدمات، مفت اردو/انگریزی قانونی مسودات، کیس ٹریکنگ، اور مشاورت (Consultation) کے بارے میں رہنمائی فراہم کرتا ہوں۔\n\nبراہِ کرم اپنا قانونی موضوع (جیسے جائیداد، ضمانت، فیملی، کارپوریٹ یا ٹیکس) لکھیں یا نیچے دیے گئے آپشنز میں سے انتخاب کریں۔`,
      actions: [
        { label: "Explore Practice Areas", href: "/services" },
        { label: "Legal Drafts (EN / اردو)", href: "/downloads" },
        { label: "Book Consultation", href: "/contact" },
      ],
      suggestions: ["Practice Areas", "Free Legal Drafts", "Track My Case"],
      topic: "general",
    };
  }

  if (lang === "roman-urdu") {
    return {
      text: `Aap ke message ka shukriya! Main ${firmName}, Lahore ki website ke mutabiq aap ki madad karne ke liye hazir hoon.\n\nAap mujh se kisi bhi legal topic (jaise **Property, Bail/Criminal, Family, Corporate, Tax, Revenue, ya Housing Societies**), **18 Free English & Urdu Legal Drafts**, **Case Tracking**, ya **Consultation** ke baray mein pooch sakte hain.`,
      actions: [
        { label: "Explore Practice Areas", href: "/services" },
        { label: "Legal Drafts (EN / اردو)", href: "/downloads" },
        { label: "Book Consultation", href: "/contact" },
      ],
      suggestions: ["Practice Areas", "Free Legal Drafts", "Office Hours"],
      topic: "general",
    };
  }

  return {
    text: `Thank you for reaching out! I'm the ${firmName} website assistant and can guide you using our public chambers information.\n\nTry asking about a legal area (such as **Corporate, Property, Bail, Family, Tax, Revenue, or Cooperative Societies**), our **18 Free English & Urdu Legal Drafts**, **Court Case Tracking**, or **booking a consultation** in Lahore.`,
    actions: [
      { label: "Explore Practice Areas", href: "/services" },
      { label: "Legal Drafts (EN / اردو)", href: "/downloads" },
      { label: "Book Consultation", href: "/contact" },
    ],
    suggestions: ["Practice Areas", "Free Legal Drafts", "Office Hours"],
    topic: "general",
  };
}

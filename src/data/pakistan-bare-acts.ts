export type BareActCategory =
  | "All Laws"
  | "PPC (Criminal)"
  | "CrPC (Procedure)"
  | "CPC (Civil)"
  | "Constitution (1973)"
  | "Family & Corporate";

export interface BareActProvision {
  readonly id: string;
  readonly actTitle: string;
  readonly sectionBadge: string;
  readonly heading: string;
  readonly category: Exclude<BareActCategory, "All Laws">;
  readonly forumTag: string;
  readonly plainEnglish: string;
  readonly romanUrdu: string;
  readonly nastaliqUrdu: string;
  readonly keywords: readonly string[];
}

export const BARE_ACT_CATEGORIES: readonly BareActCategory[] = [
  "All Laws",
  "PPC (Criminal)",
  "CrPC (Procedure)",
  "CPC (Civil)",
  "Constitution (1973)",
  "Family & Corporate",
] as const;

export const PAKISTAN_BARE_ACTS: readonly BareActProvision[] = [
  // ==================== PPC (CRIMINAL) ====================
  {
    id: "ppc-489-f",
    actTitle: "Pakistan Penal Code, 1860",
    sectionBadge: "Section 489-F PPC",
    heading: "Dishonestly Issuing a Cheque (Cheque Dishonour)",
    category: "PPC (Criminal)",
    forumTag: "Magistrate / Sessions / LHC Bail",
    plainEnglish:
      "Whoever dishonestly issues a cheque towards repayment of a loan or fulfillment of an obligation which is dishonoured on presentation commits an offence punishable with up to 3 years imprisonment, fine, or both.",
    romanUrdu:
      "Agar koi shakhs qarz ya zimedari ki adaigi ke liye cheque de aur woh dishonour ho jaye to 3 saal qaid ya jurmana ya dono saza ho sakti hai.",
    nastaliqUrdu:
      "اگر کوئی شخص قرض یا ذمہ داری کی ادائیگی کے لیے بددیانتی سے چیک جاری کرے اور وہ ڈس آنر ہو جائے تو 3 سال تک قید، جرمانہ یا دونوں سزائیں ہو سکتی ہیں۔",
    keywords: [
      "489-f",
      "489f",
      "cheque",
      "bounce",
      "dishonour",
      "fraud",
      "bank",
      "recovery",
      "ppc",
    ],
  },
  {
    id: "ppc-420",
    actTitle: "Pakistan Penal Code, 1860",
    sectionBadge: "Section 420 PPC",
    heading: "Cheating & Dishonestly Inducing Delivery of Property",
    category: "PPC (Criminal)",
    forumTag: "Magistrate / FIA / Police FIR",
    plainEnglish:
      "Punishes fraud and deception that induces a person to deliver property, money, or sign/alter a valuable security. Carries imprisonment up to 7 years and fine (compoundable with court permission).",
    romanUrdu:
      "Dhoka dahi ya fraud ke zariye kisi se raqam, property ya qeemti dastawaiz hasil karne par 7 saal tak qaid aur jurmana hota hai.",
    nastaliqUrdu:
      "دھوکہ دہی یا فراڈ کے ذریعے کسی سے رقم، جائیداد یا قیمتی دستاویز حاصل کرنے پر 7 سال تک قید اور جرمانہ کی سزا ہے۔",
    keywords: ["420", "cheating", "fraud", "scam", "property", "dhoka", "ppc"],
  },
  {
    id: "ppc-406",
    actTitle: "Pakistan Penal Code, 1860",
    sectionBadge: "Section 406 PPC",
    heading: "Criminal Breach of Trust (Amanat mein Khayanat)",
    category: "PPC (Criminal)",
    forumTag: "Criminal Trial & Pre-Arrest Bail",
    plainEnglish:
      "Applies when a person entrusted with money, goods, gold, or property dishonestly misappropriates or converts it for personal use in violation of trust or written agreement. Punishable up to 7 years and fine.",
    romanUrdu:
      "Amanat ke tor par di gayi raqam, saman ya property mein khayanat karne par 7 saal qaid aur jurmana ki saza hoti hai.",
    nastaliqUrdu:
      "امانت کے طور پر سپرد کی گئی رقم، سامان یا جائیداد میں بددیانتی یا خیانت کرنے پر 7 سال تک قید اور جرمانہ ہو سکتا ہے۔",
    keywords: ["406", "trust", "amanat", "khayanat", "breach", "dowry", "ppc"],
  },
  {
    id: "ppc-302",
    actTitle: "Pakistan Penal Code, 1860",
    sectionBadge: "Section 302 PPC",
    heading: "Punishment of Qatl-i-Amd (Intentional Murder)",
    category: "PPC (Criminal)",
    forumTag: "Sessions Court / LHC Murder Reference",
    plainEnglish:
      "Governs intentional murder under clauses (a) Qisas (death), (b) Tazir (death or imprisonment for life depending on facts), and (c) imprisonment up to 25 years where Qisas is not applicable.",
    romanUrdu:
      "Qatl-e-amd (jaan boojh kar qatl) ki saza Qisas (saza-e-maut), Tazir (umar qaid ya phansi) ya 25 saal qaid tak muqarrar hai.",
    nastaliqUrdu:
      "قتلِ عمد کی سزا قصاص (سزائے موت)، تعزیر (عمر قید یا سزائے موت) یا قانونی شرائط کے تحت 25 سال تک قید مقرر ہے۔",
    keywords: ["302", "murder", "qatl", "qisas", "tazir", "criminal", "ppc"],
  },
  {
    id: "ppc-337",
    actTitle: "Pakistan Penal Code, 1860",
    sectionBadge: "Section 337 PPC",
    heading: "Hurt Provisions (Shajjah, Jurh & Physical Injury)",
    category: "PPC (Criminal)",
    forumTag: "Magistrate / Sessions Court",
    plainEnglish:
      "Classifies bodily injuries under Islamic criminal law into Shajjah (head/face injuries, 337-A) and Jurh (other body parts, 337-D to 337-F), prescribing Arsh, Daman (compensation), and Tazir imprisonment.",
    romanUrdu:
      "Jismani chot ya zakhm (Shajjah aur Jurh) ke muqadmaat mein Arsh, Daman aur Tazir qaid ki sazayein dafa 337-A se 337-F tak bayan hain.",
    nastaliqUrdu:
      "جسمانی چوٹ یا زخم (شجہ اور جرح) کے مقدمات میں ارش، ضمان اور تعزیری قید کی سزائیں دفعہ 337-A تا 337-F کے تحت مقرر ہیں۔",
    keywords: ["337", "hurt", "injury", "fight", "arsh", "daman", "shajjah", "ppc"],
  },
  {
    id: "ppc-468-471",
    actTitle: "Pakistan Penal Code, 1860",
    sectionBadge: "Secs. 468 & 471 PPC",
    heading: "Forgery for Cheating & Using Forged Document as Genuine",
    category: "PPC (Criminal)",
    forumTag: "Sessions / Anti-Corruption / Police",
    plainEnglish:
      "Criminalizes fabricating fake registries, forged agreements, bogus power of attorney, or knowingly presenting forged documents before courts or departments. Punishable with up to 7 years imprisonment and fine.",
    romanUrdu:
      "Jaali registry, fake stamp paper ya jaali dastawaiz banana aur unhein asli zahir kar ke istemal karna 7 saal qaid ka jurm hai.",
    nastaliqUrdu:
      "جعلی رجسٹری، جعلی اقرار نامہ یا جعلی مختار نامہ بنانا اور اسے اصلی ظاہر کر کے استعمال کرنا 7 سال تک قید کا جرم ہے۔",
    keywords: ["468", "471", "forgery", "fake", "jaali", "registry", "document", "ppc"],
  },

  // ==================== CrPC (PROCEDURE) ====================
  {
    id: "crpc-497",
    actTitle: "Code of Criminal Procedure, 1898",
    sectionBadge: "Section 497 CrPC",
    heading: "Post-Arrest Bail in Non-Bailable Offences",
    category: "CrPC (Procedure)",
    forumTag: "Magistrate / Sessions / Lahore High Court",
    plainEnglish:
      "Empowers courts to grant bail after arrest in non-bailable offences, especially where the case requires 'further inquiry' under Sec. 497(2), falls outside the prohibitory clause, or involves statutory delay, women, minors, or infirm persons.",
    romanUrdu:
      "Giraftari ke baad zamanat (Post-Arrest Bail) jab muqadma mazeed tehqeeqat (further inquiry) talab ho ya prohibitory clause se bahar ho.",
    nastaliqUrdu:
      "گرفتاری کے بعد ضمانت (پوسٹ اریسٹ بیل) خاص طور پر جب مقدمہ مزید تحقیقات طلب ہو یا ممنوعہ شق میں نہ آتا ہو۔",
    keywords: ["497", "bail", "zamanat", "post arrest", "further inquiry", "crpc"],
  },
  {
    id: "crpc-498",
    actTitle: "Code of Criminal Procedure, 1898",
    sectionBadge: "Section 498 CrPC",
    heading: "Pre-Arrest / Protective Bail (Zamanat Qabl-az-Giraftari)",
    category: "CrPC (Procedure)",
    forumTag: "Sessions Court / Lahore High Court",
    plainEnglish:
      "Extraordinary judicial protection granted by Sessions Courts or the High Court before arrest to prevent humiliation and unjustified detention in mala fide, politically motivated, or false criminal cases.",
    romanUrdu:
      "Giraftari se pehle adalat se aboori zamanat (Pre-Arrest Bail) taa ke jhootay ya badniyati par mabni muqadme mein najayaz giraftari se bacha ja sake.",
    nastaliqUrdu:
      "گرفتاری سے قبل عدالت سے عبوری ضمانت تاکہ جھوٹے یا بدنیتی پر مبنی مقدمہ میں ناجائز گرفتاری اور تذلیل سے تحفظ مل سکے۔",
    keywords: ["498", "pre-arrest", "bail", "zamanat", "protective", "arrest", "crpc"],
  },
  {
    id: "crpc-22a-22b",
    actTitle: "Code of Criminal Procedure, 1898",
    sectionBadge: "Secs. 22-A & 22-B CrPC",
    heading: "Justice of Peace Petition (FIR Registration & Police Harassment)",
    category: "CrPC (Procedure)",
    forumTag: "Ex-Officio Justice of Peace (Sessions Judge)",
    plainEnglish:
      "Allows citizens to petition the Sessions Judge (Ex-Officio Justice of Peace) for mandatory directions to police to register an FIR, transfer biased investigation, or stop unlawful police harassment.",
    romanUrdu:
      "Agar police FIR darj na kare ya najayaz tang (harassment) kare to Sessions Judge (Justice of Peace) ko dafa 22-A/22-B ki darkhwast di jati hai.",
    nastaliqUrdu:
      "اگر پولیس ایف آئی آر درج نہ کرے یا ناجائز ہراساں کرے تو سیشن جج (جسٹس آف پیس) سے دفعہ 22-A اور 22-B کے تحت قانونی حکم حاصل کیا جاتا ہے۔",
    keywords: ["22-a", "22-b", "22a", "fir", "police", "harassment", "justice of peace", "crpc"],
  },
  {
    id: "crpc-154",
    actTitle: "Code of Criminal Procedure, 1898",
    sectionBadge: "Section 154 CrPC",
    heading: "Registration of First Information Report (FIR)",
    category: "CrPC (Procedure)",
    forumTag: "Police Station / SHO Statutory Duty",
    plainEnglish:
      "Mandates the Station House Officer (SHO) to record every cognizable offence reported orally or in writing into the FIR register without delay and supply a free signed copy to the complainant.",
    romanUrdu:
      "Qabil-e-dastandazi jurm ki ittila par SHO qanooni tor par fori FIR darj karne aur shikayat kuninda ko muft copy dene ka paband hai.",
    nastaliqUrdu:
      "قابلِ دست اندازی جرم کی اطلاع پر ایس ایچ او قانونی طور پر فوری ایف آئی آر درج کرنے اور مدعی کو نقل فراہم کرنے کا پابند ہے۔",
    keywords: ["154", "fir", "sho", "police", "cognizable", "report", "crpc"],
  },
  {
    id: "crpc-561-a",
    actTitle: "Code of Criminal Procedure, 1898",
    sectionBadge: "Section 561-A CrPC",
    heading: "Inherent Powers of High Court (Quashing of Proceedings)",
    category: "CrPC (Procedure)",
    forumTag: "Lahore High Court",
    plainEnglish:
      "Preserves the inherent jurisdiction of the High Court to quash baseless FIRs, illegal criminal complaints, or abusive trial orders to prevent abuse of court process and secure the ends of justice.",
    romanUrdu:
      "High Court ka khaas ikhtiyar jis ke tehat jhooti FIR ya gair qanooni criminal karwai ko fori tor par kharij (quash) kiya ja sakta hai.",
    nastaliqUrdu:
      "ہائی کورٹ کا خصوصی اختیار جس کے تحت بے بنیاد ایف آئی آر یا ناجائز فوجداری کارروائی کو انصاف کے تقاضوں کے تحت ختم (کواش) کیا جا سکتا ہے۔",
    keywords: ["561-a", "561a", "quash", "fir", "high court", "inherent", "crpc"],
  },

  // ==================== CPC (CIVIL) ====================
  {
    id: "cpc-order-39",
    actTitle: "Code of Civil Procedure, 1908",
    sectionBadge: "Order 39 Rules 1 & 2 CPC",
    heading: "Temporary Injunction / Stay Order (Hukm-e-Imtina)",
    category: "CPC (Civil)",
    forumTag: "Civil Court / District Judge / LHC",
    plainEnglish:
      "Grants urgent interim Stay Orders preserving property or status quo where the plaintiff satisfies three golden pillars: (1) Prima Facie Case, (2) Balance of Convenience, and (3) Irreparable Loss.",
    romanUrdu:
      "Property par qabza, farokht ya taameer rokne ke liye fori Stay Order (Hukm-e-Imtina) — 3 sharaait: prima facie case, balance of convenience, irreparable loss.",
    nastaliqUrdu:
      "جائیداد پر ناجائز قبضہ، فروخت یا تبدیلی روکنے کے لیے فوری حکمِ امتناع (اسٹے آرڈر) جب بادی النظر میں حق، توازنِ سہولت اور ناقابلِ تلافی نقصان ثابت ہو۔",
    keywords: ["order 39", "stay order", "injunction", "status quo", "property", "cpc"],
  },
  {
    id: "cpc-sec-12-2",
    actTitle: "Code of Civil Procedure, 1908",
    sectionBadge: "Section 12(2) CPC",
    heading: "Challenging Judgment or Decree Obtained by Fraud",
    category: "CPC (Civil)",
    forumTag: "Same Court That Passed Decree",
    plainEnglish:
      "Provides the exclusive statutory remedy to set aside any civil judgment, decree, or order obtained through fraud, misrepresentation, secret ex-parte proceedings, or want of jurisdiction.",
    romanUrdu:
      "Agar kisi ne fraud, ghalat bayani ya chhup kar yak-tarfa (ex-parte) decree hasil ki ho to dafa 12(2) CPC ke tehat usay mansookh karwaya jata hai.",
    nastaliqUrdu:
      "اگر کسی نے فراڈ، غلط بیانی یا یکطرفہ کارروائی کے ذریعے عدالتی ڈگری حاصل کی ہو تو دفعہ 12(2) ضابطہ دیوانی کے تحت اسے منسوخ کروایا جاتا ہے۔",
    keywords: ["12(2)", "12-2", "fraud", "decree", "ex-parte", "set aside", "cpc"],
  },
  {
    id: "cpc-order-37",
    actTitle: "Code of Civil Procedure, 1908",
    sectionBadge: "Order XXXVII CPC",
    heading: "Summary Suit on Cheques, Promissory Notes & Hundis",
    category: "CPC (Civil)",
    forumTag: "District Judge / Additional District Judge",
    plainEnglish:
      "Fast-track civil recovery procedure before the District Judge for cheques and negotiable instruments. The defendant cannot even defend the suit without first obtaining 'Leave to Defend' within 10 days.",
    romanUrdu:
      "Dishonoured cheque ya promissory note ki raqam ki tez tareen wasooli ka dawa District Judge ki adalat mein, jahan mudda-aleh ko 10 din mein leave to defend leni hoti hai.",
    nastaliqUrdu:
      "چیک یا پرومیسری نوٹ کی رقم کی تیز ترین وصولی کے لیے سیشن/ڈسٹرکٹ جج کی عدالت میں سمری سوٹ، جس میں مدعا علیہ 10 روز میں اجازتِ دفاع لینے کا پابند ہے۔",
    keywords: ["order 37", "summary suit", "cheque", "recovery", "promissory", "cpc"],
  },
  {
    id: "sra-12-42",
    actTitle: "Specific Relief Act, 1877",
    sectionBadge: "Secs. 12 & 42 SRA",
    heading: "Specific Performance of Agreement & Suit for Declaration",
    category: "CPC (Civil)",
    forumTag: "Civil Court",
    plainEnglish:
      "Section 12 compels execution of a valid property sale agreement (Bayana / Iqrar Nama), while Section 42 declares a person's lawful title, ownership, or legal character against adverse claims.",
    romanUrdu:
      "Dafa 12 ke tehat iqrar-nama bay (sale agreement) ki takmeel aur dafa 42 ke tehat malkiyat aur haq ke istaqrar (Declaration) ka dawa dائر kiya jata hai.",
    nastaliqUrdu:
      "دفعہ 12 کے تحت معاہدہ بیع کی تکمیلِ مختص اور دفعہ 42 کے تحت ملکیت یا قانونی حیثیت کے استقرارِ حق کا دعویٰ دائر کیا جاتا ہے۔",
    keywords: ["specific relief", "declaration", "sale agreement", "registry", "bayana", "property", "cpc"],
  },
  {
    id: "cpc-order-7-rule-11",
    actTitle: "Code of Civil Procedure, 1908",
    sectionBadge: "Order VII Rule 11 CPC",
    heading: "Rejection of Plaint (Early Dismissal of Frivolous Suit)",
    category: "CPC (Civil)",
    forumTag: "Civil Trial Court",
    plainEnglish:
      "Enables a defendant to get a baseless, time-barred (Limitation Act), or jurisdictionally barred civil suit summarily rejected at the very outset without enduring years of trial.",
    romanUrdu:
      "Agar kisi ne jhoota, meyad se guzra hua (time-barred) ya qanooni tor par na-qabil-e-samaat dawa dayer kiya ho to Order 7 Rule 11 ke tehat shuru mein hi kharij karwaya ja sakta hai.",
    nastaliqUrdu:
      "بے بنیاد، میعاد سے زائد یا قانوناً ناقابلِ سماعت دیوانی دعویٰ کو طویل ٹرائل سے قبل ہی آرڈر 7 رول 11 کے تحت ابتدائی مرحلے پر خارج کروایا جا سکتا ہے۔",
    keywords: ["order 7", "rule 11", "rejection", "plaint", "dismiss", "limitation", "cpc"],
  },

  // ==================== CONSTITUTION (1973) ====================
  {
    id: "const-art-199",
    actTitle: "Constitution of Pakistan, 1973",
    sectionBadge: "Article 199",
    heading: "Constitutional Writ Jurisdiction of High Court",
    category: "Constitution (1973)",
    forumTag: "Lahore High Court (Constitutional Bench)",
    plainEnglish:
      "Empowers the High Court to issue Writs of Mandamus, Prohibition, Certiorari, Habeas Corpus, and Quo Warranto to strike down unlawful government, LDA, FBR, police, or tribunal actions where no adequate alternate remedy exists.",
    romanUrdu:
      "Kisi bhi sarkari idaray, police, FBR, LDA ya tribunal ke gair qanooni hukam ke khilaf Lahore High Court mein fori Constitutional Writ Petition dayer ki jati hai.",
    nastaliqUrdu:
      "کسی بھی سرکاری محکمے، پولیس، ایف بی آر یا اتھارٹی کے غیر قانونی اقدام کے خلاف لاہور ہائی کورٹ میں آئینی رٹ پٹیشن دائر کر کے فوری دادرسی حاصل کی جاتی ہے۔",
    keywords: ["article 199", "writ", "lhc", "high court", "certiorari", "mandamus", "habeas corpus", "constitution"],
  },
  {
    id: "const-art-10a",
    actTitle: "Constitution of Pakistan, 1973",
    sectionBadge: "Article 10-A",
    heading: "Fundamental Right to Fair Trial & Due Process",
    category: "Constitution (1973)",
    forumTag: "All Courts & Administrative Tribunals",
    plainEnglish:
      "Guarantees every citizen the inviolable constitutional right to a fair trial, proper notice, opportunity of hearing (audi alteram partem), and due process in both civil determinations and criminal charges.",
    romanUrdu:
      "Har shehri ka bunyadi aaini haq hai ke usay kisi bhi civil ya criminal karwai mein poori sunwai aur munsifana trial (Fair Trial & Due Process) faraham kiya jaye.",
    nastaliqUrdu:
      "ہر شہری کا بنیادی آئینی حق ہے کہ اسے کسی بھی دیوانی یا فوجداری کارروائی میں شفاف ٹرائل، مکمل شنوائی اور قانونی تقاضوں کے مطابق انصاف فراہم کیا جائے۔",
    keywords: ["10-a", "10a", "fair trial", "due process", "hearing", "fundamental right", "constitution"],
  },
  {
    id: "const-art-25",
    actTitle: "Constitution of Pakistan, 1973",
    sectionBadge: "Article 25",
    heading: "Equality of Citizens & Prohibition of Discrimination",
    category: "Constitution (1973)",
    forumTag: "High Court / Supreme Court",
    plainEnglish:
      "Declares all citizens equal before law and entitled to equal protection without arbitrary discrimination by state authorities, regulators, or public employers.",
    romanUrdu:
      "Tamam shehri qanoon ki nazar mein barabar hain aur koi sarkari idara imtiyazi sulook (discrimination) nahi kar sakta.",
    nastaliqUrdu:
      "تمام شہری قانون کی نظر میں برابر ہیں اور قانون کے یکساں تحفظ کے حقدار ہیں؛ کسی بھی امتیازی سلوک کی ممانعت ہے۔",
    keywords: ["article 25", "equality", "discrimination", "citizens", "constitution"],
  },
  {
    id: "const-art-4-24",
    actTitle: "Constitution of Pakistan, 1973",
    sectionBadge: "Articles 4 & 24",
    heading: "Rule of Law & Constitutional Protection of Property Rights",
    category: "Constitution (1973)",
    forumTag: "High Court / Supreme Court",
    plainEnglish:
      "Article 4 guarantees every individual in Pakistan the right to be dealt with strictly in accordance with law, while Article 24 prohibits compulsory deprivation of private property save in accordance with law and fair compensation.",
    romanUrdu:
      "Article 4 har shakhs ko qanoon ke mutabiq salook aur Article 24 niji property ko gair qanooni zabti se mukammal aaini tahaffuz deta hai.",
    nastaliqUrdu:
      "آرٹیکل 4 قانون کے مطابق سلوک اور آرٹیکل 24 نجی جائیداد کو غیر قانونی قبضے یا ضبطی سے مکمل آئینی تحفظ فراہم کرتا ہے۔",
    keywords: ["article 4", "article 24", "property rights", "rule of law", "acquisition", "constitution"],
  },

  // ==================== FAMILY & CORPORATE ====================
  {
    id: "family-khula-maintenance",
    actTitle: "West Pakistan Family Courts Act, 1964",
    sectionBadge: "Secs. 10 & 17-A FCA",
    heading: "Khula (Dissolution of Marriage) & Interim Maintenance",
    category: "Family & Corporate",
    forumTag: "Family Court Lahore",
    plainEnglish:
      "Section 10 enables expedited dissolution of marriage by Khula upon failure of pre-trial reconciliation, while Section 17-A empowers the Family Judge to fix mandatory interim monthly maintenance for wife and children on the very first date.",
    romanUrdu:
      "Dafa 10 ke tehat sulah nakam hone par Khula ki decree aur dafa 17-A ke tehat pehli peshi par biwi aur bachon ka aboori kharcha (maintenance) muqarrar kiya jata hai.",
    nastaliqUrdu:
      "دفعہ 10 کے تحت مصالحت ناکام ہونے پر خلع کی ڈگری اور دفعہ 17-A کے تحت پہلی پیشی پر بیوی اور بچوں کا عبوری نان نفقہ مقرر کیا جاتا ہے۔",
    keywords: ["khula", "divorce", "maintenance", "nan nafqa", "haq mehr", "family", "nikah"],
  },
  {
    id: "guardian-custody",
    actTitle: "Guardians & Wards Act, 1890",
    sectionBadge: "Secs. 12 & 25 GWA",
    heading: "Child Custody (Hizanat) & Visitation Rights",
    category: "Family & Corporate",
    forumTag: "Guardian Judge Lahore / LHC",
    plainEnglish:
      "Governs interim custody & structured visitation meetings (Sec. 12) and permanent custody of minors (Sec. 25), guided strictly by the paramount principle of the 'Welfare of the Minor'.",
    romanUrdu:
      "Bachon ki hizanat (custody) aur mulaqat ka schedule (visitation) dafa 12 aur 25 ke tehat bache ki behtari (welfare of minor) ko mad-e-nazar rakh kar tay hota hai.",
    nastaliqUrdu:
      "بچوں کی حضانت (کسٹڈی) اور ملاقات کا شیڈول دفعہ 12 اور 25 کے تحت بچے کی فلاح و بہبود کو مقدم رکھتے ہوئے مقرر کیا جاتا ہے۔",
    keywords: ["custody", "hizanat", "child", "minor", "guardian", "visitation", "family"],
  },
  {
    id: "inheritance-succession",
    actTitle: "Succession Act, 1925 & Muslim Personal Law",
    sectionBadge: "Succession & Wirasat",
    heading: "Inheritance Shares, NADRA & Court Succession Certificates",
    category: "Family & Corporate",
    forumTag: "NADRA SSU / Civil & High Court",
    plainEnglish:
      "Establishes lawful Quranic/statutory inheritance shares (Wirasat) for all legal heirs (including daughters and overseas heirs), Letters of Administration for immovable property, and Succession Certificates for bank accounts & shares.",
    romanUrdu:
      "Wirasat ke qanooni hissay, betiyon aur overseas warisaan ke haqooq, bank accounts aur property ke liye NADRA / Court Succession Certificate aur Letter of Administration.",
    nastaliqUrdu:
      "وراثت کے شرعی و قانونی حصے، اوورسیز ورثاء کے حقوق، بینک اکاؤنٹس اور جائیداد کی منتقلی کے لیے سکسیشن سرٹیفکیٹ اور لیٹر آف ایڈمنسٹریشن۔",
    keywords: ["inheritance", "wirasat", "succession", "heirs", "nadra", "letter of administration", "family"],
  },
  {
    id: "companies-act-2017",
    actTitle: "Companies Act, 2017 (SECP)",
    sectionBadge: "Secs. 279 & 286 CA 2017",
    heading: "Shareholder Protection, Corporate Governance & SECP Compliance",
    category: "Family & Corporate",
    forumTag: "Company Bench (LHC) & SECP",
    plainEnglish:
      "Protects minority shareholders against oppression or mismanagement (Sec. 286), governs mergers/restructuring (Sec. 279), enforces directors' fiduciary duties, and regulates mandatory SECP statutory filings.",
    romanUrdu:
      "Companies Act 2017 ke tehat minority shareholders ke haqooq ka tahaffuz, directors ki zimedariyan, company disputes aur SECP compliance ke qanooni hal.",
    nastaliqUrdu:
      "کمپنیز ایکٹ 2017 کے تحت شیئر ہولڈرز کے حقوق کا تحفظ، ڈائریکٹرز کی ذمہ داریاں، کارپوریٹ تنازعات کا حل اور ایس ای سی پی کمپلائنس۔",
    keywords: ["companies act", "secp", "corporate", "shareholder", "director", "286", "279", "company"],
  },
] as const;

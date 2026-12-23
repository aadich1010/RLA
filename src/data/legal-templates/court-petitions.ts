import type { LegalTemplateItem } from "./types";

export const COURT_PETITION_TEMPLATES: LegalTemplateItem[] = [
  // ===========================================================================
  // 9. PRE-ARREST BAIL APPLICATION (SECTION 498 Cr.P.C.)
  // ===========================================================================
  {
    id: "pre-arrest-bail-498",
    slug: "pre-arrest-bail-application-section-498-crpc",
    fileStem: "Pre-Arrest-Bail-Application-Section-498-CrPC",
    category: "petitions",
    code: "COURT-01",
    keywords: [
      "pre-arrest bail",
      "anticipatory bail",
      "498 crpc",
      "fir",
      "sessions judge",
      "criminal",
      "درخواست ضمانت قبل از گرفتاری",
      "ضمانت",
      "دفعہ 498",
      "ایف آئی آر",
    ],
    en: {
      title: "Pre-Arrest Bail Application (Section 498 Cr.P.C.)",
      subtitle: "Anticipatory Bail Petition Before the Court of Sessions / High Court",
      governingLaw: "Section 498 read with Section 497, Code of Criminal Procedure, 1898",
      summary:
        "Court-ready Pre-Arrest Bail petition pleading mala fide, false implication, further inquiry, and irreparable humiliation with accompanying affidavit.",
      content: `IN THE COURT OF THE LEARNED SESSIONS JUDGE, [COURT CITY, e.g., LAHORE]

Criminal Miscellaneous No. ________ / [Year]

[Petitioner / Accused Full Name], son/daughter/wife of [Father/Husband Name], holding CNIC No. [CNIC No.], resident of [Complete Residential Address, Lahore]
                                                                ... PETITIONER

VERSUS

1. The State
2. [Complainant Full Name], son/daughter of [Father Name], resident of [Complainant Address]
                                                                ... RESPONDENTS

FIR No.: [FIR Number] / [Year]
Dated: [FIR Date]
Offences under Sections: [PPC / Statutory Sections, e.g., 420 / 468 / 471 / 489-F PPC]
Police Station: [Police Station Name], District [District, e.g., Lahore]

PETITION UNDER SECTION 498 READ WITH SECTION 497 OF THE CODE OF CRIMINAL PROCEDURE, 1898 FOR THE GRANT OF PRE-ARREST BAIL

Respectfully Sheweth:

1. That the Petitioner is a peaceful, law-abiding, and respectable citizen of Pakistan having deep roots in society and no previous criminal record or conviction whatsoever.

2. That the above-noted FIR bearing No. [FIR Number]/[Year] dated [FIR Date] has been registered at Police Station [Police Station Name], District [District] under Sections [Offence Sections] against the Petitioner on totally false, fabricated, and concocted allegations. (Copy of FIR is attached as Annexure "A".)

3. That the Petitioner is wholly innocent and has been falsely implicated in the instant case with ulterior motives, mala fide intentions, and active connivance of the local police solely to humiliate, harass, and blackmail the Petitioner over a [civil / commercial / personal / family dispute — briefly state real background facts].

4. That the Petitioner seeks the concession of ad-interim and confirmed pre-arrest bail on the following, inter alia, legal and factual grounds:

GROUNDS

(a) That the case against the Petitioner is a textbook example of mala fide prosecution and abuse of criminal process designed to convert a purely [civil / business / contractual] controversy into a criminal case for unlawful pressure.
(b) That there is an unexplained and inordinate delay of [Delay Duration, if applicable] in lodging the FIR, which clearly indicates deliberation, consultation, and fabrication of allegations.
(c) That the allegations levelled in the FIR do not attract the essential statutory ingredients of the offences cited, and the case squarely calls for further inquiry within the meaning of Section 497(2) Cr.P.C.
(d) That the offences alleged against the Petitioner do not fall within the prohibitory clause of Section 497(1) Cr.P.C. [modify if prohibitory clause applies, emphasizing lack of connecting evidence and mala fide].
(e) That no recovery is required to be effected from the physical possession of the Petitioner, and the Petitioner is ready and willing to join the investigation and fully cooperate with the Investigating Officer.
(f) That the Petitioner apprehends imminent, unlawful arrest at the hands of the local police, which would cause irreparable loss to the Petitioner's liberty, honor, family standing, and livelihood.
(g) That the Petitioner undertakes to furnish solvent surety bonds to the entire satisfaction of this Honorable Court and shall neither abscond nor tamper with prosecution evidence.

5. That this is the first pre-arrest bail petition filed by the Petitioner before this Honorable Court in the instant FIR.

PRAYER

In view of the foregoing submissions, it is most respectfully prayed that this Honorable Court may graciously be pleased to admit the Petitioner to ad-interim pre-arrest bail immediately and confirm the same after calling the police record and hearing the Respondents, in the interest of justice and fair play.

Any other relief deemed just and proper by this Honorable Court may also kindly be granted.

PETITIONER
[Petitioner Full Name]

THROUGH COUNSEL:
[Advocate Name], Advocate High Court / District Courts
Rehmat Law Associates, Lahore
Date: [Date]

---

AFFIDAVIT IN SUPPORT OF PRE-ARREST BAIL PETITION

I, [Petitioner Full Name], son/daughter/wife of [Father/Husband Name], CNIC No. [CNIC No.], resident of [Address], do hereby solemnly affirm and declare on oath that the contents of the accompanying Pre-Arrest Bail Petition under Section 498 Cr.P.C. are true and correct to the best of my knowledge and belief, and that nothing material has been concealed therefrom.

DEPONENT: _______________________________
Verified on oath at [City, e.g., Lahore] on this [Date].`,
    },
    ur: {
      title: "درخواست ضمانت قبل از گرفتاری (دفعہ 498 ضابطہ فوجداری)",
      subtitle: "عدالت جناب سیشن جج صاحب میں دائر کرنے کا مکمل قانونی مسودہ مع بیان حلفی",
      governingLaw: "دفعہ 498 بمطابق دفعہ 497 ضابطہ فوجداری 1898 (پاکستان)",
      summary:
        "جھوٹے یا بدنیتی پر مبنی مقدمے میں گرفتاری سے تحفظ اور عبوری و مستقل ضمانت قبل از گرفتاری کے حصول کی مکمل عدالتی اردو درخواست مع بیان حلفی۔",
      content: `بعدالت جناب سیشن جج صاحب، [شہر، مثلاً لاہور]

فوجداری متفرق نمبر ________ / [سال]

[سائل / ملزم کا مکمل نام] ولد / زوجہ [والد / شوہر کا نام]، شناختی کارڈ نمبر [شناختی کارڈ نمبر]، ساکن [مکمل رہائشی پتہ، لاہور]
                                                                ... سائل

بنام

1. سرکار
2. [مدعی کا نام] ولد [والد کا نام]، ساکن [مدعی کا پتہ]
                                                                ... مسئول علیہم

مقدمہ نمبر (FIR): [ایف آئی آر نمبر] / [سال]
مورخہ: [ایف آئی آر کی تاریخ]
بجرم زیر دفعات: [دفعات، مثلاً 420 / 468 / 471 / 489-F ت پ]
تھانہ: [تھانہ کا نام]، ضلع [ضلع، مثلاً لاہور]

درخواست ضمانت قبل از گرفتاری زیر دفعہ 498 بمطابق دفعہ 497 ضابطہ فوجداری 1898

جناب عالی! سائل حسب ذیل عرض پرداز ہے:

1. یہ کہ سائل ایک پرامن، قانون پسند اور معزز شہری ہے جس کا سابقہ کوئی مجرمانہ ریکارڈ نہیں ہے۔

2. یہ کہ مقدمہ بالا نمبر [ایف آئی آر نمبر]/[سال] مورخہ [تاریخ] بجرم زیر دفعات [دفعات] تھانہ [تھانہ کا نام] ضلع [ضلع] سائل کے خلاف سراسر جھوٹے، من گھڑت اور بے بنیاد الزامات پر درج کروایا گیا ہے (نقل ایف آئی آر لف ہٰذا ہے)۔

3. یہ کہ سائل بالکل بے گناہ ہے اور اسے محض بدنیتی (Mala Fide)، ذاتی عناد اور [دیوانی / کاروباری / خاندانی تنازعہ کی مختصر تفصیل] میں ناجائز دباؤ ڈالنے اور تذلیل کرنے کی غرض سے مقامی پولیس کی ملی بھگت سے ملوث کیا گیا ہے۔

4. یہ کہ سائل درج ذیل قانونی و واقعاتی وجوہات کی بنا پر ضمانت قبل از گرفتاری کا مستحق ہے:

وجوہات (GROUNDS):
(الف) یہ کہ مقدمہ بالا سراسر بدنیتی اور قانونی عمل کے ناجائز استعمال کی واضح مثال ہے جس کے ذریعے خالصتاً [دیوانی / تجارتی] نوعیت کے معاملے کو فوجداری رنگ دیا گیا ہے۔
(ب) یہ کہ ایف آئی آر کے اندراج میں [تاخیر کی مدت، اگر ہو] کی ناقابل فہم تاخیر ہے جو باہمی مشورے اور جھوٹی کہانی گھڑنے کو ثابت کرتی ہے۔
(ج) یہ کہ ایف آئی آر کے مندرجات سے سائل کے خلاف مذکورہ جرائم کے قانونی اجزاء ثابت نہیں ہوتے اور معاملہ زیر دفعہ 497(2) ضابطہ فوجداری مزید تفتیش (Further Inquiry) کا متقاضی ہے۔
(د) یہ کہ عائد کردہ جرائم دفعہ 497(1) ضابطہ فوجداری کی ممانعتی شق (Prohibitory Clause) میں نہیں آتے۔
(ہ) یہ کہ سائل سے کوئی برآمدگی مطلوب نہیں اور سائل شاملِ تفتیش ہو کر تفتیشی افسر سے مکمل تعاون کرنے کے لیے تیار ہے۔
(و) یہ کہ مقامی پولیس سائل کو گرفتار کرنے کے درپے ہے جس سے سائل کی عزت نفس، خاندانی وقار اور روزگار کو ناقابل تلافی نقصان پہنچنے کا قوی اندیشہ ہے۔
(ز) یہ کہ سائل عدالت عالیہ کی تسلی کے مطابق معتبر ضمانتی مچلکے داخل کرنے کے لیے تیار ہے اور نہ ہی مفرور ہوگا اور نہ ہی شہادت پر اثرانداز ہوگا۔

5. یہ کہ سائل کی جانب سے اس مقدمہ میں یہ پہلی درخواست ضمانت قبل از گرفتاری ہے۔

استدعا (PRAYER):
لہٰذا استدعا ہے کہ سائل کو فوری طور پر عبوری ضمانت قبل از گرفتاری (Ad-Interim Pre-Arrest Bail) عطا فرمائی جائے اور پولیس ریکارڈ طلب کر کے سماعت کے بعد ضمانت قبل از گرفتاری کی توثیق فرمائی جائے۔ عین نوازش ہوگی۔

المعروض:
سائل: [سائل کا مکمل نام]
بذریعہ کونسل: [وکیل کا نام]، ایڈووکیٹ ہائی کورٹ / ڈسٹرکٹ کورٹس
رحمت لاء ایسوسی ایٹس، لاہور
مورخہ: [تاریخ]

---

بیان حلفی (تائیداً درخواست ضمانت قبل از گرفتاری)

منکہ [سائل کا نام] ولد / زوجہ [والد / شوہر کا نام]، شناختی کارڈ نمبر [شناختی کارڈ نمبر]، ساکن [پتہ] حلفاً بیان کرتا/کرتی ہوں کہ لف ہٰذا درخواست ضمانت قبل از گرفتاری کے تمام مندرجات میرے علم و یقین کے مطابق بالکل درست ہیں اور کوئی حقیقت پوشیدہ نہیں رکھی گئی۔

دستخط محلف: ________________________
تصدیق بمقام [شہر، مثلاً لاہور] بتاریخ [تاریخ]`,
    },
  },

  // ===========================================================================
  // 10. POST-ARREST BAIL APPLICATION (SECTION 497 Cr.P.C.)
  // ===========================================================================
  {
    id: "post-arrest-bail-497",
    slug: "post-arrest-bail-application-section-497-crpc",
    fileStem: "Post-Arrest-Bail-Application-Section-497-CrPC",
    category: "petitions",
    code: "COURT-02",
    keywords: [
      "post-arrest bail",
      "497 crpc",
      "judicial lockup",
      "further inquiry",
      "criminal defense",
      "درخواست ضمانت بعد از گرفتاری",
      "دفعہ 497",
      "جوڈیشل ریمانڈ",
    ],
    en: {
      title: "Post-Arrest Bail Application (Section 497 Cr.P.C.)",
      subtitle: "Regular Bail Petition for Accused in Judicial Custody",
      governingLaw: "Section 497, Code of Criminal Procedure, 1898 (Pakistan)",
      summary:
        "Complete regular post-arrest bail application invoking Section 497(2) further inquiry, completion of investigation, judicial custody, and non-prohibitory offences.",
      content: `IN THE COURT OF THE LEARNED [AREA MAGISTRATE / SESSIONS JUDGE], [COURT CITY, e.g., LAHORE]

Criminal Miscellaneous No. ________ / [Year]

[Petitioner / Accused Full Name], son/daughter/wife of [Father/Husband Name], resident of [Address], presently confined in [Central / Camp Jail, Lahore]
                                                                ... PETITIONER

VERSUS

1. The State
2. [Complainant Full Name], son/daughter of [Father Name], resident of [Complainant Address]
                                                                ... RESPONDENTS

FIR No.: [FIR Number] / [Year] | Dated: [FIR Date]
Offences under Sections: [PPC / Statutory Sections]
Police Station: [Police Station Name], District [District, e.g., Lahore]

PETITION UNDER SECTION 497 OF THE CODE OF CRIMINAL PROCEDURE, 1898 FOR THE GRANT OF POST-ARREST BAIL

Respectfully Sheweth:

1. That the Petitioner has been falsely implicated in the above-mentioned FIR registered at Police Station [Police Station Name], District [District] under Sections [Sections] and was arrested on [Date of Arrest]. (Copy of FIR is annexed as Annexure "A".)

2. That after completion of physical remand, the Petitioner was sent to judicial lockup on [Judicial Remand Date] and is presently confined in [Jail Name], serving no useful purpose to the prosecution.

3. That the Petitioner seeks release on post-arrest bail on the following solid factual and legal grounds:

GROUNDS

(a) That the Petitioner is completely innocent and has been dragged into this false criminal case due to enmity, misunderstanding, and ulterior motives of the Complainant.
(b) That the prosecution story suffers from glaring contradictions, lack of independent eyewitnesses, and absence of incriminating forensic or documentary evidence linking the Petitioner to the alleged offence.
(c) That the investigation qua the Petitioner stands completed, physical remand has already been exhausted without any incriminating recovery, and the Petitioner's person is no longer required by the police for further investigation.
(d) That the offences alleged do not fall within the prohibitory clause of Section 497(1) Cr.P.C., where grant of bail is the settled rule and refusal is an exception as held repeatedly by the Hon'ble Supreme Court of Pakistan.
(e) That the case against the Petitioner strictly warrants "further inquiry" into his guilt within the purview of Section 497(2) Cr.P.C.
(f) That the Petitioner is a previous non-convict, the sole breadwinner of a respectable family, and prolonged incarceration prior to conclusion of trial would amount to pre-trial punishment, which is repugnant to constitutional guarantees of liberty and due process.
(g) That the Petitioner is ready to furnish reliable and solvent surety bonds to the satisfaction of this Honorable Court and undertakes to attend every date of hearing regularly.

4. That no earlier post-arrest bail petition has been decided by this Honorable Court [or state details of Magistrate's dismissal order with certified copy attached as Annexure "B" if filing before Sessions Judge].

PRAYER

It is, therefore, most respectfully prayed that this Honorable Court may graciously be pleased to release the Petitioner on post-arrest bail in the above-noted FIR upon furnishing surety bonds to the satisfaction of this Honorable Court, in the supreme interest of justice.

PETITIONER
[Petitioner Full Name] (Through Authorized Pairvikar / Counsel)

THROUGH COUNSEL:
[Advocate Name], Advocate
Rehmat Law Associates, Lahore
Date: [Date]`,
    },
    ur: {
      title: "درخواست ضمانت بعد از گرفتاری (دفعہ 497 ضابطہ فوجداری)",
      subtitle: "جوڈیشل حوالات میں مقید ملزم کی رہائی کے لیے باقاعدہ عدالتی درخواست",
      governingLaw: "دفعہ 497 ضابطہ فوجداری 1898 (پاکستان)",
      summary:
        "مکمل تفتیش، جوڈیشل ریمانڈ، مزید تفتیش (Further Inquiry) اور عدم ممانعتی شق کی بنیاد پر ضمانت بعد از گرفتاری کی مستند اردو عدالتی درخواست۔",
      content: `بعدالت جناب [علاقہ مجسٹریٹ / سیشن جج صاحب]، [شہر، مثلاً لاہور]

فوجداری متفرق نمبر ________ / [سال]

[سائل / ملزم کا مکمل نام] ولد / زوجہ [والد / شوہر کا نام]، ساکن [پتہ]، حال اسیر [کیمپ جیل / کوٹ لکھپت جیل لاہور]
                                                                ... سائل

بنام

1. سرکار
2. [مدعی کا نام] ولد [والد کا نام]، ساکن [مدعی کا پتہ]
                                                                ... مسئول علیہم

مقدمہ نمبر (FIR): [ایف آئی آر نمبر] / [سال] | مورخہ: [تاریخ]
بجرم زیر دفعات: [دفعات]
تھانہ: [تھانہ کا نام]، ضلع [ضلع، مثلاً لاہور]

درخواست ضمانت بعد از گرفتاری زیر دفعہ 497 ضابطہ فوجداری 1898

جناب عالی! سائل حسب ذیل گزارش گزار ہے:

1. یہ کہ سائل کو مقدمہ بالا نمبر [ایف آئی آر نمبر]/[سال] مورخہ [تاریخ] تھانہ [تھانہ کا نام] میں بے گناہ اور جھوٹے الزامات کے تحت ملوث کر کے بتاریخ [گرفتاری کی تاریخ] کو گرفتار کیا گیا (نقل ایف آئی آر لف ہٰذا ہے)۔

2. یہ کہ جسمانی ریمانڈ کے بعد سائل کو بتاریخ [جوڈیشل ریمانڈ کی تاریخ] کو جوڈیشل حوالات بھجوا دیا گیا اور سائل تاحال جیل میں مقید ہے۔

3. یہ کہ سائل درج ذیل قانونی و واقعاتی وجوہات پر ضمانت بعد از گرفتاری کا حقدار ہے:

وجوہات (GROUNDS):
(الف) یہ کہ سائل بالکل بے گناہ ہے اور اسے ذاتی رنجش اور غلط فہمی کی بنا پر مقدمہ بالا میں ملوث کیا گیا ہے۔
(ب) یہ کہ استغاثہ کی کہانی تضادات سے بھرپور ہے اور سائل کو مبینہ جرم سے جوڑنے کے لیے کوئی آزاد گواہ یا ٹھوس شہادت ریکارڈ پر موجود نہیں۔
(ج) یہ کہ سائل کی حد تک پولیس تفتیش مکمل ہو چکی ہے، کوئی برآمدگی عمل میں نہیں آئی اور سائل کی ذات مزید تفتیش کے لیے پولیس کو درکار نہیں۔
(د) یہ کہ عائد کردہ دفعات دفعہ 497(1) ضابطہ فوجداری کی ممانعتی شق (Prohibitory Clause) میں نہیں آتیں، اور عدالت عظمیٰ پاکستان کے طے شدہ فیصلوں کے مطابق ایسے مقدمات میں ضمانت دینا اصول اور انکار استثناء ہے۔
(ہ) یہ کہ سائل کا مقدمہ دفعہ 497(2) ضابطہ فوجداری کے تحت مزید تفتیش (Further Inquiry) کے زمرے میں آتا ہے۔
(و) یہ کہ سائل کا کوئی سابقہ مجرمانہ ریکارڈ نہیں، وہ اپنے خاندان کا واحد کفیل ہے اور ٹرائل مکمل ہونے سے قبل طویل قید سزا کے مترادف ہے۔
(ز) یہ کہ سائل عدالت کی تسلی کے مطابق معتبر ضمانتی مچلکے پیش کرنے اور ہر تاریخ پیشی پر حاضر ہونے کا پابند ہے۔

4. یہ کہ اس سے قبل اس عدالت میں سائل کی کوئی درخواست ضمانت بعد از گرفتاری دائر یا خارج نہیں ہوئی [اگر مجسٹریٹ سے خارج ہو چکی ہو تو اس حکم کی تفصیل درج کریں]۔

استدعا (PRAYER):
لہٰذا استدعا ہے کہ مقدمہ بالا میں سائل کی درخواست ضمانت بعد از گرفتاری منظور فرما کر اسے ضمانتی مچلکوں کے عوض رہائی کا حکم صادر فرمایا جائے۔ عین نوازش ہوگی۔

المعروض:
سائل: [سائل کا نام] (بذریعہ پیروکار / کونسل)
بذریعہ کونسل: [وکیل کا نام]، ایڈووکیٹ
رحمت لاء ایسوسی ایٹس، لاہور
مورخہ: [تاریخ]`,
    },
  },

  // ===========================================================================
  // 11. CIVIL SUIT FOR PERMANENT INJUNCTION (STAY ORDER — ORDER 39 RULE 1 & 2 CPC)
  // ===========================================================================
  {
    id: "permanent-injunction-stay-order",
    slug: "civil-suit-permanent-injunction-stay-order-cpc",
    fileStem: "Civil-Suit-Permanent-Injunction-Stay-Order-CPC",
    category: "petitions",
    code: "COURT-03",
    keywords: [
      "permanent injunction",
      "stay order",
      "order 39 rule 1 and 2",
      "cpc",
      "civil suit",
      "property stay",
      "دعویٰ حکم امتناعی",
      "دعویٰ استقرار حق و حکم امتناعی",
      "اسٹے آرڈر",
      "آرڈر 39",
    ],
    en: {
      title: "Civil Suit for Permanent Injunction (Stay Order — Order 39 Rule 1 & 2 CPC)",
      subtitle: "Plaint for Declaration / Permanent Injunction + Temporary Stay Application",
      governingLaw: "Specific Relief Act, 1877 (Section 54) & Order XXXIX Rules 1 & 2 CPC, 1908",
      summary:
        "Complete Civil Court plaint seeking permanent injunction against illegal dispossession or interference, paired with an urgent Order 39 Rule 1 & 2 temporary stay application.",
      content: `IN THE COURT OF THE LEARNED SENIOR CIVIL JUDGE, [COURT CITY, e.g., LAHORE]

Civil Suit No. ________ / [Year]

[Plaintiff Full Name], son/daughter/wife of [Father/Husband Name], holding CNIC No. [CNIC No.], resident of [Plaintiff Address, Lahore]
                                                                ... PLAINTIFF

VERSUS

1. [Defendant 1 Full Name], son/daughter of [Father Name], resident of [Defendant 1 Address]
2. [Defendant 2 / Authority Name, if applicable], [Address]
                                                                ... DEFENDANTS

SUIT FOR PERMANENT INJUNCTION (WITH DECLARATION WHERE APPLICABLE)

Respectfully Sheweth:

1. That the Plaintiff is the lawful, absolute owner and in settled, peaceful physical possession of the suit property described as [Plot / House / Land No., Area, Khasra/Khewat No., Housing Society / Mouza, Tehsil & District Lahore], acquired through [Registered Sale Deed / Allotment Letter / Mutation No. & Date] (copies of title and possession documents are annexed as Annexures "A" to "C").

2. That ever since acquisition, the Plaintiff has been enjoying peaceful, uninterrupted possession and ownership of the suit property without any lawful claim or interference from any quarter.

3. That the Defendant(s), who have no legal right, title, interest, or concern whatsoever with the suit property, are illegally attempting to [forcibly dispossess the Plaintiff / encroach upon the property / demolish boundary walls / create third-party interest / issue unlawful coercive threats] without due process of law.

4. That on [Date of Incident], the Defendant(s) came to the suit property along with unknown persons and extended open threats of illegal dispossession and interference. The Plaintiff requested the Defendant(s) to desist from their unlawful designs, whereupon they flatly refused on [Date of Final Refusal].

5. That the Plaintiff has no equally efficacious legal remedy available except to invoke the civil jurisdiction of this Honorable Court for protection of lawful ownership and possession.

6. That the cause of action accrued to the Plaintiff firstly when the Defendant(s) threatened illegal interference on [Date], secondly on [Date of Final Refusal], and continues to recur day by day.

7. That the suit property is situated at [City, e.g., Lahore], the parties reside at [City], and the cause of action arose within the territorial limits of [City], hence this Honorable Court has complete jurisdiction to adjudicate this suit.

8. That the value of the suit for purposes of court fee and jurisdiction is fixed at PKR [Valuation Amount, e.g., 200/- for bare injunction or market value where applicable], and requisite court fee has been affixed in accordance with law.

PRAYER

It is, therefore, most respectfully prayed that a Decree for Permanent Injunction may graciously be passed in favor of the Plaintiff and against the Defendant(s), permanently restraining the Defendant(s), their agents, servants, and associates from illegally dispossessing the Plaintiff, interfering in peaceful possession, raising unauthorized construction, or alienating/encumbering the suit property in any manner whatsoever, with costs of the suit.

PLAINTIFF: [Plaintiff Full Name]
THROUGH COUNSEL: [Advocate Name], Advocate — Rehmat Law Associates, Lahore

VERIFICATION:
Verified on oath at [City, e.g., Lahore] on this [Date] that paragraphs 1 to 5 of the Plaint are true to the best of my knowledge and paragraphs 6 to 8 are true as per legal advice believed to be correct.
PLAINTIFF: _______________________________

====================================================================
APPLICATION UNDER ORDER XXXIX RULES 1 & 2 READ WITH SECTION 151 CPC
FOR GRANT OF AD-INTERIM / TEMPORARY INJUNCTION (STAY ORDER)
====================================================================

IN THE COURT OF THE LEARNED SENIOR CIVIL JUDGE, [COURT CITY, e.g., LAHORE]

[Plaintiff Name]  VERSUS  [Defendant Name(s)]

Respectfully Sheweth:

1. That the Plaintiff/Applicant has filed the accompanying Suit for Permanent Injunction in this Honorable Court, the contents whereof may kindly be read as an integral part of this Application.
2. That the Plaintiff has a strong prima facie arguable case supported by authentic title and possession documents.
3. That the balance of convenience lies wholly in favor of the Plaintiff, who is in settled physical possession of the suit property.
4. That if an urgent ad-interim stay order is not granted restraining the Defendant(s) from illegal dispossession or altering the status quo, the Plaintiff shall suffer irreparable loss and injury that cannot be compensated in terms of money.

PRAYER:
It is respectfully prayed that pending final adjudication of the main suit, this Honorable Court may graciously grant an ad-interim / temporary injunction restraining the Defendant(s) from interfering in the Plaintiff's peaceful possession or changing the nature/status quo of the suit property.

APPLICANT / PLAINTIFF (Through Counsel)
[Attach Supporting Affidavit signed by Plaintiff before Oath Commissioner]`,
    },
    ur: {
      title: "دعویٰ حکم امتناعی دوامی و عارضی (آرڈر 39 رول 1 و 2 ضابطہ دیوانی)",
      subtitle: "ناجائز قبضہ و مداخلت روکنے کا دیوانی دعویٰ مع درخواست اسٹے آرڈر",
      governingLaw: "اسپیسیفک ریلیف ایکٹ 1877 (دفعہ 54) اور آرڈر 39 رول 1 و 2 ضابطہ دیوانی 1908",
      summary:
        "جائیداد پر ناجائز مداخلت، بیدخلی یا غیر قانونی تعمیرات روکنے کے لیے سول جج کی عدالت میں دعویٰ حکم امتناعی دوامی اور فوری اسٹے آرڈر کی مکمل اردو درخواست۔",
      content: `بعدالت جناب سینئر سول جج صاحب، [شہر، مثلاً لاہور]

دیوانی دعویٰ نمبر ________ / [سال]

[مدعی کا مکمل نام] ولد / زوجہ [والد / شوہر کا نام]، شناختی کارڈ نمبر [شناختی کارڈ نمبر]، ساکن [مدعی کا مکمل پتہ، لاہور]
                                                                ... مدعی

بنام

1. [مدعا علیہ اول کا نام] ولد [والد کا نام]، ساکن [مدعا علیہ کا پتہ]
2. [مدعا علیہ دوم / متعلقہ ادارہ اگر ہو]، [پتہ]
                                                                ... مدعا علیہم

دعویٰ حکم امتناعی دوامی (مع استقرارِ حق جہاں ضروری ہو)

جناب عالی! مدعی حسب ذیل عرض پرداز ہے:

1. یہ کہ مدعی جائیداد متدعویہ [پلاٹ / مکان / اراضی نمبر، رقبہ، خسرہ/کھیوٹ نمبر، سوسائٹی یا موضع، تحصیل و ضلع لاہور] کا بمطابق [رجسٹری / الاٹمنٹ لیٹر / انتقال نمبر و تاریخ] قانونی مالک اور پرامن قابض ہے (نقول ملکیتی کاغذات لف ہٰذا ہیں)۔

2. یہ کہ حصولِ ملکیت سے آج تک مدعی جائیداد متدعویہ پر پرامن اور بلا شرکتِ غیرے قابض و متصرف چلا آ رہا ہے۔

3. یہ کہ مدعا علیہم کا جائیداد متدعویہ سے کوئی قانونی حق، ملکیت یا واسطہ نہ ہے، لیکن مدعا علیہم غیر قانونی طور پر مدعی کو [بیدخل کرنے / ناجائز قبضہ کرنے / چار دیواری گرانے / مداخلت بیجا کرنے] کے درپے ہیں۔

4. یہ کہ بتاریخ [واقعہ کی تاریخ] مدعا علیہم نے موقع پر آ کر ناجائز مداخلت اور قبضہ کی دھمکیاں دیں۔ مدعی نے مدعا علیہم کو اپنے غیر قانونی عزائم سے باز رہنے کے لیے کہا لیکن مدعا علیہم نے بتاریخ [حتمی انکار کی تاریخ] کو صاف انکار کر دیا۔

5. یہ کہ مدعی کے پاس عدالت عالیہ سے رجوع کرنے کے سوا کوئی اور مؤثر قانونی چارہ کار دستیاب نہیں۔

6. یہ کہ بنائے دعویٰ مدعی کو اولاً بتاریخ [تاریخ] اور آخرکار بتاریخ [تاریخ انکار] کو حاصل ہوئی اور تاحال روز بروز جاری و ساری ہے۔

7. یہ کہ جائیداد متدعویہ بمقام [شہر، مثلاً لاہور] واقع ہے اور فریقین بھی یہیں مقیم ہیں، لہٰذا عدالت عالیہ کو مکمل اختیار سماعت حاصل ہے۔

8. یہ کہ مالیت دعویٰ بغرض اختیار سماعت و کورٹ فیس مبلغ [مالیت، مثلاً 200/- روپے] مقرر کی جاتی ہے اور حسب ضابطہ کورٹ فیس چسپاں کر دی گئی ہے۔

استدعا (PRAYER):
لہٰذا استدعا ہے کہ بحق مدعی برخلاف مدعا علیہم ڈگری حکم امتناعی دوامی صادر فرمائی جائے کہ مدعا علیہم بذات خود یا بذریعہ اپنے کارندوں کے مدعی کے پرامن قبضہ و ملکیت میں کسی قسم کی ناجائز مداخلت نہ کریں، نہ بیدخل کریں اور نہ ہی جائیداد متدعویہ کی نوعیت تبدیل یا منتقل کریں، مع خرچہ مقدمہ۔

مدعی: [مدعی کا نام]
بذریعہ کونسل: [وکیل کا نام]، ایڈووکیٹ — رحمت لاء ایسوسی ایٹس، لاہور

تصدیق:
تصدیق کی جاتی ہے کہ دعویٰ ہٰذا کے پیراگراف 1 تا 5 میرے علم کے مطابق درست ہیں اور پیراگراف 6 تا 8 قانونی مشورہ کے مطابق درست باور کیے گئے ہیں۔ بمقام [شہر] بتاریخ [تاریخ]۔
دستخط مدعی: ________________________

====================================================================
درخواست زیر آرڈر 39 رول 1 و 2 بمطابق دفعہ 151 ضابطہ دیوانی
برائے عطائے حکم امتناعی عارضی (اسٹے آرڈر)
====================================================================

بعدالت جناب سینئر سول جج صاحب، [شہر، مثلاً لاہور]
[مدعی کا نام]  بنام  [مدعا علیہم]

جناب عالی!
1. یہ کہ سائل نے لف ہٰذا دعویٰ حکم امتناعی دوامی دائر کیا ہے جس کے مندرجات اس درخواست کا حصہ تصور کیے جائیں۔
2. یہ کہ سائل کے حق میں بادی النظر میں مضبوط مقدمہ (Prima Facie Case) موجود ہے۔
3. یہ کہ توازنِ سہولت (Balance of Convenience) مکمل طور پر سائل کے حق میں ہے۔
4. یہ کہ اگر فوری حکم امتناعی عارضی (Stay Order) جاری نہ کیا گیا تو سائل کو ناقابل تلافی نقصان (Irreparable Loss) پہنچے گا۔

استدعا:
تا فیصلہ دعویٰ ہٰذا مدعا علیہم کو حکم امتناعی عارضی کے ذریعے جائیداد متدعویہ میں مداخلت، بیدخلی یا نوعیت کی تبدیلی سے باز رکھا جائے۔ عین نوازش ہوگی۔

المعروض: سائل / مدعی (بذریعہ کونسل)
[سائل کا تصدیق شدہ بیان حلفی لف کریں]`,
    },
  },

  // ===========================================================================
  // 12. SUCCESSION CERTIFICATE APPLICATION (WIRASAT NAMA)
  // ===========================================================================
  {
    id: "succession-certificate-application",
    slug: "succession-certificate-application-wirasat-nama",
    fileStem: "Succession-Certificate-Application-Wirasat-Nama",
    category: "petitions",
    code: "COURT-04",
    keywords: [
      "succession certificate",
      "wirasat nama",
      "inheritance",
      "section 372 succession act",
      "nadra",
      "bank accounts",
      "درخواست سرٹیفکیٹ جانشینی",
      "وراثت",
      "جانشینی سرٹیفکیٹ",
    ],
    en: {
      title: "Succession Certificate Application (Wirasat Nama)",
      subtitle: "Petition Under Section 372 of the Succession Act, 1925 for Movable Assets",
      governingLaw: "Succession Act, 1925 (Section 372) & Punjab Letters of Administration and Succession Certificates Act, 2021",
      summary:
        "Complete Succession Certificate petition detailing deceased particulars, legal heirs schedule, bank/savings assets, and statutory verification.",
      content: `IN THE COURT OF THE LEARNED CIVIL JUDGE / SUCCESSION COURT, [COURT CITY, e.g., LAHORE]

Succession Petition No. ________ / [Year]

1. [Petitioner 1 Full Name], [Relation with Deceased, e.g., Widow / Son], CNIC No. [CNIC No.]
2. [Petitioner 2 Full Name], [Relation with Deceased, e.g., Son / Daughter], CNIC No. [CNIC No.]
All residents of [Complete Address, Lahore]
                                                                ... PETITIONERS

VERSUS

1. Public at Large (General Public)
2. [Any Non-Joining Legal Heir / Bank / Institution Name, if applicable]
                                                                ... RESPONDENTS

APPLICATION UNDER SECTION 372 OF THE SUCCESSION ACT, 1925 FOR THE GRANT OF SUCCESSION CERTIFICATE

Respectfully Sheweth:

1. That late [Deceased Full Name], son/daughter/wife of [Father/Husband Name], holding CNIC No. [Deceased CNIC No.], ordinary resident of [Last Permanent Address, Lahore], departed from this mortal world on [Date of Death] at [Place of Death]. (Original / attested NADRA Death Certificate is annexed as Annexure "A".)

2. That at the time of demise, the deceased was a Pakistani Muslim governed by [Sunni / Shia] Personal Law of Inheritance and ordinarily resided within the territorial jurisdiction of this Honorable Court.

3. That the deceased left behind ONLY the following surviving legal heirs as per the NADRA Family Registration Certificate (FRC annexed as Annexure "B"):
(i) [Legal Heir 1 Name] — [Relationship, e.g., Widow] — Age: [Age] — CNIC: [CNIC No.]
(ii) [Legal Heir 2 Name] — [Relationship, e.g., Son] — Age: [Age] — CNIC: [CNIC No.]
(iii) [Legal Heir 3 Name] — [Relationship, e.g., Daughter] — Age: [Age] — CNIC: [CNIC No.]
[Confirm whether parents of the deceased predeceased him/her, and attach death certificates if applicable.]

4. That there are no other legal heirs of the deceased besides those mentioned above.

5. That the deceased left behind the following movable assets, bank balances, National Savings Certificates, shares, or terminal service dues (detailed in Schedule "A" attached herewith):
- [Bank Name & Branch], Account / IBAN No. [Account No.] — Balance: PKR [Amount]
- [National Savings / CDC Shares / Pension / Benevolent Fund Details] — Value: PKR [Amount]
Total Approximate Value of Movable Assets: PKR [Total Amount].

6. That the concerned banks and institutions require a formal Succession Certificate issued by a Court of competent jurisdiction (or NADRA Succession Facilitation Unit where uncontested) to release the aforesaid funds strictly in accordance with Islamic law of inheritance.

7. That there is no legal impediment under Section 370 or any other provision of the Succession Act, 1925 against the grant of this Succession Certificate, nor has any prior application been filed before any other court.

8. That the deceased ordinarily resided and held the aforesaid assets at [City, e.g., Lahore], conferring full territorial and pecuniary jurisdiction upon this Honorable Court.

PRAYER

It is, therefore, most respectfully prayed that after publication of notice to the Public at Large and recording necessary evidence, a Succession Certificate may graciously be issued in favor of the Petitioners and surviving legal heirs in respect of the movable assets detailed in Schedule "A", strictly according to their respective legal shares under Islamic law of inheritance.

PETITIONERS:
1. [Petitioner 1 Name] — Signature: ___________________
2. [Petitioner 2 Name] — Signature: ___________________

THROUGH COUNSEL:
[Advocate Name], Advocate — Rehmat Law Associates, Lahore
Date: [Date]

VERIFICATION:
Verified on oath at [City, e.g., Lahore] on this [Date] that the contents of paragraphs 1 to 8 of this Petition and Schedule "A" are true and correct to the best of our knowledge and belief, and no legal heir or material fact has been concealed.
PETITIONERS: _______________________________`,
    },
    ur: {
      title: "درخواست سرٹیفکیٹ جانشینی و وراثت (دفعہ 372 سکسشن ایکٹ)",
      subtitle: "مرحوم کے بینک اکاؤنٹس، بچت سرٹیفکیٹس اور منقولہ اثاثہ جات کی وصولی کی درخواست",
      governingLaw: "سکسشن ایکٹ 1925 (دفعہ 372) اور پنجاب لیٹرز آف ایڈمنسٹریشن اینڈ سکسشن ایکٹ 2021",
      summary:
        "مرحوم کے قانونی ورثاء کی فہرست، بینک بیلنس، سیونگ سرٹیفکیٹس اور دیگر منقولہ اثاثوں کے حصول کے لیے مکمل عدالتی اردو درخواست سرٹیفکیٹ جانشینی۔",
      content: `بعدالت جناب سول جج صاحب (سکسشن کورٹ)، [شہر، مثلاً لاہور]

درخواست جانشینی نمبر ________ / [سال]

1. [سائل اول کا نام]، [مرحوم سے رشتہ، مثلاً بیوہ / بیٹا]، شناختی کارڈ نمبر [شناختی کارڈ نمبر]
2. [سائل دوم کا نام]، [رشتہ، مثلاً بیٹا / بیٹی]، شناختی کارڈ نمبر [شناختی کارڈ نمبر]
جملہ ساکنان [مکمل پتہ، لاہور]
                                                                ... سائلان

بنام

1. عوام الناس (Public at Large)
2. [اگر کوئی دیگر قانونی وارث یا متعلقہ بینک ہو]
                                                                ... مسئول علیہم

درخواست زیر دفعہ 372 سکسشن ایکٹ 1925 برائے عطائے سرٹیفکیٹ جانشینی (Succession Certificate)

جناب عالی! سائلان حسب ذیل عرض پرداز ہیں:

1. یہ کہ مرحوم [مرحوم کا مکمل نام] ولد / زوجہ [والد / شوہر کا نام]، شناختی کارڈ نمبر [مرحوم کا شناختی کارڈ نمبر]، مستقل ساکن [مرحوم کا پتہ، لاہور] بتاریخ [تاریخ وفات] بمقام [مقام وفات] انتقال فرما گئے (نقل نادرا ڈیتھ سرٹیفکیٹ لف ہٰذا ہے)۔

2. یہ کہ بوقت وفات مرحوم پاکستانی مسلمان اور [سنی / شیعہ] فقہ کے پیروکار تھے اور عدالت عالیہ کے دائرہ اختیار میں مقیم تھے۔

3. یہ کہ مرحوم نے پسماندگان میں بمطابق نادرا فیملی رجسٹریشن سرٹیفکیٹ (FRC لف ہٰذا) صرف درج ذیل قانونی ورثاء چھوڑے ہیں:
(i) [وارث اول کا نام] — [رشتہ، مثلاً بیوہ] — عمر: [عمر] — شناختی کارڈ: [شناختی کارڈ نمبر]
(ii) [وارث دوم کا نام] — [رشتہ، مثلاً بیٹا] — عمر: [عمر] — شناختی کارڈ: [شناختی کارڈ نمبر]
(iii) [وارث سوم کا نام] — [رشتہ، مثلاً بیٹی] — عمر: [عمر] — شناختی کارڈ: [شناختی کارڈ نمبر]
[واضح کریں کہ مرحوم کے والدین حیات ہیں یا پہلے وفات پا چکے ہیں]۔

4. یہ کہ درج بالا ورثاء کے علاوہ مرحوم کا کوئی اور شرعی یا قانونی وارث موجود نہیں ہے۔

5. یہ کہ مرحوم نے درج ذیل منقولہ اثاثہ جات / بینک رقوم (شیڈول الف) چھوڑی ہیں:
- [بینک کا نام و برانچ]، اکاؤنٹ نمبر [اکاؤنٹ نمبر] — موجودہ رقم: مبلغ [رقم] روپے
- [قومی بچت / شیئرز / پنشن یا بقایاجات کی تفصیل] — مالیت: مبلغ [رقم] روپے
مجموعی تخمینی مالیت: مبلغ [کل رقم] روپے۔

6. یہ کہ متعلقہ بینک اور مالیاتی ادارے مذکورہ رقوم کی ادائیگی کے لیے مجاز عدالت سے جاری کردہ سرٹیفکیٹ جانشینی کا مطالبہ کر رہے ہیں۔

7. یہ کہ سکسشن ایکٹ 1925 کے تحت اس سرٹیفکیٹ کے اجراء میں کوئی قانونی رکاوٹ نہیں ہے اور نہ ہی اس سے قبل کسی اور عدالت میں ایسی کوئی درخواست دائر کی گئی ہے۔

8. یہ کہ مرحوم کی مستقل رہائش اور اثاثہ جات [شہر، مثلاً لاہور] میں واقع ہیں، لہٰذا عدالت عالیہ کو مکمل اختیار سماعت حاصل ہے۔

استدعا (PRAYER):
لہٰذا استدعا ہے کہ اشتہار برائے عوام الناس اور ضروری شہادت قلمبند کرنے کے بعد شیڈول الف میں درج منقولہ اثاثہ جات کی وصولی کے لیے سائلان و دیگر قانونی ورثاء کے حق میں ان کے شرعی حصص کے مطابق سرٹیفکیٹ جانشینی جاری فرمایا جائے۔ عین نوازش ہوگی۔

سائلان:
1. [سائل اول کا نام] — دستخط: ___________________
2. [سائل دوم کا نام] — دستخط: ___________________

بذریعہ کونسل: [وکیل کا نام]، ایڈووکیٹ — رحمت لاء ایسوسی ایٹس، لاہور
مورخہ: [تاریخ]

تصدیق:
حلفاً تصدیق کی جاتی ہے کہ درخواست ہٰذا کے تمام پیراگراف اور شیڈول الف ہمارے علم و یقین کے مطابق درست ہیں اور کوئی وارث یا حقیقت پوشیدہ نہیں رکھی گئی۔ بمقام [شہر] بتاریخ [تاریخ]۔
دستخط سائلان: ________________________`,
    },
  },
];

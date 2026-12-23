import type { LegalTemplateItem } from "./types";

export const CORPORATE_TEMPLATES: LegalTemplateItem[] = [
  // ===========================================================================
  // 1. MUTUAL NON-DISCLOSURE AGREEMENT (NDA)
  // ===========================================================================
  {
    id: "mutual-nda",
    slug: "mutual-non-disclosure-agreement",
    fileStem: "Mutual-Non-Disclosure-Agreement-NDA",
    category: "corporate",
    code: "CORP-01",
    keywords: [
      "nda",
      "confidentiality",
      "non disclosure",
      "trade secrets",
      "معاہدہ رازداری",
      "رازداری",
      "خفیہ معلومات",
    ],
    en: {
      title: "Mutual Non-Disclosure Agreement (NDA)",
      subtitle: "Bilateral Commercial Confidentiality & Trade Secret Protection Deed",
      governingLaw: "Contract Act, 1872 (Pakistan) & International Commercial Standards",
      summary:
        "Protects sensitive commercial data, technical architectures, pricing, and client lists exchanged during business negotiations or joint ventures.",
      content: `MUTUAL NON-DISCLOSURE AND CONFIDENTIALITY AGREEMENT

THIS MUTUAL NON-DISCLOSURE AGREEMENT (the "Agreement") is made and entered into on this [Date] at [City, e.g., Lahore, Pakistan]:

BETWEEN

[First Party Legal Name / Company Name], having CNIC / SECP Registration No. [CNIC / Registration No.], with its principal office / residence at [First Party Address], acting through its authorized representative [Authorized Signatory Name] (hereinafter referred to as "Party A");

AND

[Second Party Legal Name / Company Name], having CNIC / SECP Registration No. [CNIC / Registration No.], with its principal office / residence at [Second Party Address], acting through its authorized representative [Authorized Signatory Name] (hereinafter referred to as "Party B").

(Party A and Party B are individually referred to as a "Party" and collectively as the "Parties".)

RECITALS

WHEREAS the Parties wish to explore and evaluate a potential commercial collaboration, transaction, or business relationship relating to [Describe Business Purpose / Project Name] (the "Purpose"); and

WHEREAS in connection with the Purpose, each Party (as the "Disclosing Party") may disclose certain proprietary, commercial, technical, or financial information to the other Party (as the "Receiving Party") strictly on a confidential basis.

NOW, THEREFORE, in consideration of the mutual covenants and promises contained herein, the Parties hereby agree as follows:

1. DEFINITION OF CONFIDENTIAL INFORMATION
"Confidential Information" means all non-public information disclosed directly or indirectly by the Disclosing Party to the Receiving Party, whether orally, in writing, electronically, or by inspection, including but not limited to business plans, financial statements, pricing models, customer and vendor lists, software source code, trade secrets, legal strategies, marketing plans, designs, specifications, and any notes, analyses, or summaries derived therefrom.

2. EXCLUSIONS FROM CONFIDENTIAL INFORMATION
The obligations under this Agreement shall not apply to information that the Receiving Party can demonstrate by written record:
(a) was lawfully in the Receiving Party's possession prior to disclosure without any confidentiality obligation;
(b) is or becomes generally available to the public through no breach of this Agreement by the Receiving Party;
(c) is lawfully received from a third party who is not bound by an obligation of confidentiality; or
(d) is independently developed by the Receiving Party without reference to or use of the Disclosing Party's Confidential Information.

3. OBLIGATIONS OF CONFIDENTIALITY AND RESTRICTED USE
The Receiving Party undertakes and agrees to:
(a) use the Confidential Information solely and exclusively for evaluating and carrying out the Purpose;
(b) protect the Confidential Information with at least the same degree of care it exercises to safeguard its own confidential information, and in no event less than reasonable commercial care;
(c) restrict disclosure of Confidential Information strictly to its directors, officers, employees, legal counsel, or financial advisors ("Representatives") who have a legitimate need to know for the Purpose and who are bound by written confidentiality obligations no less restrictive than this Agreement; and
(d) remain directly liable for any unauthorized disclosure or misuse by its Representatives.

4. COMPELLED LEGAL DISCLOSURE
If the Receiving Party is legally compelled by a court of competent jurisdiction, statutory authority, or regulatory tribunal to disclose any Confidential Information, it shall, to the extent lawfully permissible, provide prompt written notice to the Disclosing Party to enable the Disclosing Party to seek an appropriate protective order, and shall disclose only that portion strictly required by law.

5. NO LICENSE OR OBLIGATION TO PROCEED
All Confidential Information remains the sole and exclusive property of the Disclosing Party. Nothing in this Agreement grants the Receiving Party any intellectual property right, license, or ownership interest in the Confidential Information, nor obligates either Party to enter into any definitive agreement.

6. RETURN OR DESTRUCTION OF MATERIALS
Upon written request of the Disclosing Party or termination of discussions relating to the Purpose, the Receiving Party shall promptly return or securely destroy all tangible and electronic copies of Confidential Information within [Number, e.g., 10] business days and certify such destruction in writing.

7. TERM AND SURVIVAL
This Agreement shall remain effective for a period of [Duration, e.g., 2 Years] from the Effective Date. The confidentiality and non-use obligations herein shall survive expiration or termination of this Agreement for a further period of [Survival Period, e.g., 3 Years] (and indefinitely with respect to trade secrets).

8. EQUITABLE RELIEF AND REMEDIES
Each Party acknowledges that unauthorized disclosure or misuse of Confidential Information may cause irreparable harm for which monetary damages alone would be inadequate. Accordingly, the Disclosing Party shall be entitled to seek immediate injunctive relief, specific performance, and all other equitable and legal remedies before a competent court without prejudice to claims for damages.

9. GOVERNING LAW AND JURISDICTION
This Agreement shall be governed by and construed in accordance with the laws of [Jurisdiction, e.g., the Islamic Republic of Pakistan]. The Parties submit to the exclusive jurisdiction of the competent courts at [City, e.g., Lahore, Pakistan].

10. ENTIRE AGREEMENT AND AMENDMENTS
This Agreement constitutes the entire understanding between the Parties regarding confidentiality and supersedes all prior discussions. No amendment or waiver shall be valid unless executed in writing and signed by duly authorized representatives of both Parties.

IN WITNESS WHEREOF, the Parties have executed this Mutual Non-Disclosure Agreement on the date first written above.

FOR AND ON BEHALF OF PARTY A:
Signature: _______________________________
Name: [Party A Signatory Name]
Designation: [Designation]
CNIC / Passport No.: [CNIC No.]
Date: [Date]

FOR AND ON BEHALF OF PARTY B:
Signature: _______________________________
Name: [Party B Signatory Name]
Designation: [Designation]
CNIC / Passport No.: [CNIC No.]
Date: [Date]

WITNESSES:
1. Name: [Witness 1 Name] | CNIC No.: [CNIC No.] | Signature: ___________________
2. Name: [Witness 2 Name] | CNIC No.: [CNIC No.] | Signature: ___________________`,
    },
    ur: {
      title: "معاہدہ رازداری (باہمی این ڈی اے)",
      subtitle: "تجارتی و کاروباری خفیہ معلومات کے تحفظ کا دو طرفہ معاہدہ",
      governingLaw: "کانٹریکٹ ایکٹ 1872 (پاکستان) اور بین الاقوامی تجارتی اصول",
      summary:
        "کاروباری مذاکرات، شراکت یا منصوبوں کے دوران تبادلہ ہونے والی حساس تجارتی، مالی اور تکنیکی معلومات کے تحفظ کا مکمل اردو مسودہ۔",
      content: `باہمی معاہدہ رازداری (NON-DISCLOSURE AGREEMENT)

یہ باہمی معاہدہ رازداری بمقام [شہر، مثلاً لاہور] بتاریخ [تاریخ] درج ذیل فریقین کے مابین تحریر و طے پایا:

فریق اول:
[فریق اول کا نام / کمپنی کا نام]، شناختی کارڈ / رجسٹریشن نمبر [شناختی کارڈ نمبر]، پتہ / دفتر [فریق اول کا مکمل پتہ]، بذریعہ مجاز نمائندہ [نمائندے کا نام] (جسے بعد ازاں "فریق اول" کہا جائے گا)۔

اور

فریق دوم:
[فریق دوم کا نام / کمپنی کا نام]، شناختی کارڈ / رجسٹریشن نمبر [شناختی کارڈ نمبر]، پتہ / دفتر [فریق دوم کا مکمل پتہ]، بذریعہ مجاز نمائندہ [نمائندے کا نام] (جسے بعد ازاں "فریق دوم" کہا جائے گا)۔

تمہید:
چونکہ فریقین باہمی کاروباری تعاون، تجارتی لین دین یا منصوبے بعنوان [منصوبے یا کاروباری مقصد کی تفصیل] (جسے "مقصودہ کام" کہا جائے گا) کے امکانات کا جائزہ لینا چاہتے ہیں؛ اور اس سلسلے میں دونوں فریقین ایک دوسرے کے ساتھ حساس تجارتی، مالی، قانونی یا تکنیکی معلومات کا تبادلہ کریں گے؛ لہٰذا فریقین درج ذیل شرائط پر باہمی رضامندی سے متفق ہوتے ہیں:

1. خفیہ معلومات کی تعریف:
"خفیہ معلومات" سے مراد وہ تمام غیر عوامی معلومات ہیں جو ایک فریق ("معلومات فراہم کنندہ") دوسرے فریق ("معلومات وصول کنندہ") کو تحریری، زبانی، الیکٹرانک یا کسی بھی شکل میں فراہم کرے، جن میں کاروباری منصوبے، مالی کھاتے، نرخ نامے، گاہکوں اور سپلائرز کی فہرستیں، سافٹ ویئر کوڈ، تجارتی راز، معاہدات، ڈیزائن اور ان سے اخذ کردہ نوٹس شامل ہیں۔

2. مستثنیٰ معلومات:
مندرجہ ذیل معلومات اس معاہدے کی پابندی سے مستثنیٰ ہوں گی بشرطیکہ وصول کنندہ فریق تحریری ثبوت پیش کرے:
(الف) وہ معلومات جو اس معاہدے سے قبل ہی وصول کنندہ کے پاس قانونی طور پر موجود تھیں؛
(ب) وہ معلومات جو وصول کنندہ کی کسی خلاف ورزی کے بغیر عام طور پر دستیاب ہو چکی ہوں؛
(ج) وہ معلومات جو کسی تیسرے فریق سے قانونی طور پر بغیر کسی رازداری کی شرط کے حاصل ہوں؛ یا
(د) وہ معلومات جو وصول کنندہ نے خفیہ معلومات کے استعمال کے بغیر آزادانہ طور پر تیار کی ہوں۔

3. رازداری اور محدود استعمال کی ذمہ داریاں:
معلومات وصول کرنے والا فریق پابند ہوگا کہ:
(الف) خفیہ معلومات کو صرف اور صرف مقصودہ کام کے جائزے اور تکمیل کے لیے استعمال کرے گا؛
(ب) ان معلومات کی حفاظت اسی طرح یا اس سے بہتر احتیاط سے کرے گا جس طرح وہ اپنی ذاتی خفیہ معلومات کی حفاظت کرتا ہے؛
(ج) یہ معلومات صرف اپنے ان ڈائریکٹرز، ملازمین یا قانونی و مالی مشیروں کو فراہم کرے گا جنہیں مقصودہ کام کے لیے ان کی اشد ضرورت ہو اور وہ بھی رازداری کے تحریری پابند ہوں؛
(د) اپنے نمائندوں یا ملازمین کی جانب سے کسی بھی غیر مجاز افشاء کی صورت میں وصول کنندہ فریق خود ذمہ دار ہوگا۔

4. قانونی یا عدالتی حکم کے تحت افشاء:
اگر کسی مجاز عدالت یا قانونی ادارے کے حکم پر خفیہ معلومات فراہم کرنا لازم ہو جائے تو وصول کنندہ فریق قانون کے دائرے میں رہتے ہوئے فوراً دوسرے فریق کو تحریری اطلاع دے گا تاکہ وہ مناسب قانونی تحفظ حاصل کر سکے، اور صرف وہی معلومات فراہم کرے گا جو قانوناً ناگزیر ہوں۔

5. ملکیت اور لائسنس کی نفی:
تمام خفیہ معلومات بدستور فراہم کنندہ فریق کی خالص ملکیت رہیں گی۔ اس معاہدے سے دوسرے فریق کو کوئی دانشورانہ ملکیت، لائسنس یا مستقل تجارتی معاہدہ کرنے کا حق حاصل نہیں ہوگا۔

6. دستاویزات کی واپسی یا تلفی:
مقصودہ کام کے اختتام یا فراہم کنندہ فریق کے تحریری مطالبے پر، وصول کنندہ فریق [مدت، مثلاً 10] ایام کار کے اندر تمام کاغذی اور ڈیجیٹل خفیہ معلومات واپس یا مکمل طور پر تلف کرے گا اور اس کی تحریری تصدیق فراہم کرے گا۔

7. مدت اور تسلسل:
یہ معاہدہ تاریخ دستخط سے [مدت، مثلاً 2 سال] تک نافذ العمل رہے گا، جبکہ رازداری کی ذمہ داریاں معاہدے کے خاتمے کے بعد مزید [مدت، مثلاً 3 سال] تک (اور تجارتی رازوں کے معاملے میں غیر معینہ مدت تک) برقرار رہیں گی۔

8. خلاف ورزی کی صورت میں قانونی چارہ جوئی:
فریقین تسلیم کرتے ہیں کہ خفیہ معلومات کے غیر مجاز افشاء سے ناقابل تلافی نقصان ہو سکتا ہے، جس کی صورت میں متاثرہ فریق کو مجاز عدالت سے فوری حکم امتناعی (Stay Order) اور ہرجانے کا دعویٰ دائر کرنے کا مکمل حق حاصل ہوگا۔

9. نافذ العمل قانون اور عدالتی اختیار سماعت:
یہ معاہدہ اسلامی جمہوریہ پاکستان کے قوانین کے تابع ہوگا اور کسی بھی تنازعے کی صورت میں [شہر، مثلاً لاہور] کی مجاز عدالتوں کو اختیار سماعت حاصل ہوگا۔

گواہان کی موجودگی میں فریقین نے بقائمی ہوش و حواس بلا جبر و اکراہ اس معاہدہ رازداری کو پڑھ سن اور سمجھ کر دستخط ثبت کر دیے ہیں۔

دستخط فریق اول: ________________________
نام: [فریق اول کا نام]
عہدہ: [عہدہ]
شناختی کارڈ نمبر: [شناختی کارڈ نمبر]
تاریخ: [تاریخ]

دستخط فریق دوم: ________________________
نام: [فریق دوم کا نام]
عہدہ: [عہدہ]
شناختی کارڈ نمبر: [شناختی کارڈ نمبر]
تاریخ: [تاریخ]

گواہ شد:
1. نام گواہ اول: [گواہ اول کا نام] | ولد: [ولدیت] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________
2. نام گواہ دوم: [گواہ دوم کا نام] | ولد: [ولدیت] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________`,
    },
  },

  // ===========================================================================
  // 2. FREELANCE / SOFTWARE & SERVICE LEVEL AGREEMENT (SLA)
  // ===========================================================================
  {
    id: "service-level-agreement",
    slug: "freelance-software-service-level-agreement",
    fileStem: "Freelance-Software-Service-Level-Agreement-SLA",
    category: "corporate",
    code: "CORP-02",
    keywords: [
      "sla",
      "freelance",
      "software",
      "service agreement",
      "milestones",
      "intellectual property",
      "معاہدہ خدمات",
      "سافٹ ویئر",
      "فری لانس",
    ],
    en: {
      title: "Freelance / Software & Service Level Agreement (SLA)",
      subtitle: "Comprehensive Independent Contractor, Deliverables & Service Level Contract",
      governingLaw: "Contract Act, 1872 (Pakistan) & Digital Commercial Best Practices",
      summary:
        "Defines project scope, milestone payments, service uptime/response SLAs, IP ownership transfer, revisions, and termination rights.",
      content: `FREELANCE SOFTWARE DEVELOPMENT & SERVICE LEVEL AGREEMENT (SLA)

THIS SERVICE LEVEL AND INDEPENDENT CONTRACTOR AGREEMENT (the "Agreement") is entered into on [Date] at [City, e.g., Lahore, Pakistan]:

BETWEEN

[Client Name / Company Name], having CNIC / Registration No. [CNIC / Registration No.], located at [Client Address] (hereinafter referred to as the "Client");

AND

[Service Provider / Agency / Freelancer Name], having CNIC / Registration No. [CNIC / Registration No.], located at [Service Provider Address] (hereinafter referred to as the "Service Provider").

1. SCOPE OF SERVICES AND DELIVERABLES
1.1 The Service Provider agrees to design, develop, deliver, and support the following project / services: [Detailed Description of Software, Website, Application, or Consultancy Deliverables] (the "Services").
1.2 Any work outside the agreed scope shall constitute a "Change Request" requiring a separate written quotation and timeline extension signed by both Parties.

2. TIMELINE AND MILESTONES
The Services shall commence on [Start Date] and be completed according to the following milestone schedule:
- Milestone 1 ([Milestone Description]): Due [Date] — Fee: [Amount & Currency]
- Milestone 2 ([Milestone Description]): Due [Date] — Fee: [Amount & Currency]
- Final Delivery & Handover: Due [Date] — Fee: [Amount & Currency]
Total Contract Value: [Total Amount in PKR / USD].

3. PAYMENT TERMS AND LATE FEES
3.1 The Client shall pay [Advance Percentage, e.g., 30%] upfront prior to commencement. Remaining milestone invoices are payable within [Number, e.g., 7] business days of invoice receipt via [Bank Transfer / Wire Details].
3.2 All payments are exclusive of applicable withholding taxes unless expressly stated otherwise. Late payments beyond [Number, e.g., 14] days may result in temporary suspension of work and delivery handover until overdue balances are cleared.

4. SERVICE LEVELS, REVISIONS AND ACCEPTANCE
4.1 The Service Provider shall include up to [Number, e.g., 2] rounds of reasonable revisions per milestone within the agreed scope.
4.2 Following delivery of each milestone, the Client shall have [Number, e.g., 5] business days to inspect and either issue written acceptance or specify objective defects in writing. Failure to respond within the review window shall be deemed acceptance.
4.3 Support & Response SLA (if maintenance is included): Critical system outages shall receive an initial response within [Hours, e.g., 4 Hours], and routine support requests within [Hours, e.g., 24 Business Hours]. Target service availability shall be [Percentage, e.g., 99.5%], excluding scheduled maintenance and third-party hosting outages.

5. INTELLECTUAL PROPERTY RIGHTS
5.1 Subject to full and final receipt of all undisputed fees payable under this Agreement, all right, title, and interest in the custom deliverables created specifically for the Client (excluding pre-existing tools, open-source libraries, and generic frameworks owned by the Service Provider) shall vest in the Client.
5.2 Until full payment is received, ownership of all source code, designs, and deliverables shall remain exclusively with the Service Provider.

6. INDEPENDENT CONTRACTOR STATUS
The Service Provider acts solely as an independent contractor and not as an employee, partner, or agent of the Client. The Service Provider is responsible for its own income taxes, equipment, and statutory obligations.

7. CONFIDENTIALITY
Each Party shall keep strictly confidential all non-public business, technical, credential, and client data disclosed during the engagement and shall not disclose such information to any third party without prior written consent.

8. WARRANTY AND LIMITATION OF LIABILITY
8.1 The Service Provider warrants that deliverables will substantially conform to the agreed specifications for [Warranty Period, e.g., 30 Days] after final handover and will rectify reproducible defects at no additional charge.
8.2 Neither Party shall be liable for indirect, incidental, or consequential damages (including loss of profits or data). The Service Provider's aggregate liability under this Agreement shall not exceed the total fees actually paid by the Client during the preceding [Months, e.g., 6 Months].

9. TERMINATION
Either Party may terminate this Agreement for material breach if the breaching Party fails to cure such breach within [Days, e.g., 14 Days] of written notice. Upon termination, the Client shall pay for all completed milestones and documented work-in-progress performed up to the effective termination date.

10. DISPUTE RESOLUTION AND GOVERNING LAW
The Parties shall first attempt good-faith negotiation to resolve any dispute within 15 days. Unresolved disputes shall be governed by the laws of [Jurisdiction, e.g., Pakistan] and adjudicated exclusively before the competent courts of [City, e.g., Lahore].

IN WITNESS WHEREOF, the Parties have signed this Agreement on the date first written above.

CLIENT:
Name: [Client Name] | CNIC / Reg. No.: [CNIC No.]
Signature: _______________________________ | Date: [Date]

SERVICE PROVIDER:
Name: [Service Provider Name] | CNIC / Reg. No.: [CNIC No.]
Signature: _______________________________ | Date: [Date]

WITNESSES:
1. Name: [Witness 1 Name] | CNIC No.: [CNIC No.] | Signature: ___________________
2. Name: [Witness 2 Name] | CNIC No.: [CNIC No.] | Signature: ___________________`,
    },
    ur: {
      title: "معاہدہ خدمات و سافٹ ویئر ڈویلپمنٹ (ایس ایل اے)",
      subtitle: "فری لانس، آئی ٹی، سافٹ ویئر اور پیشہ ورانہ خدمات کا مکمل معاہدہ",
      governingLaw: "کانٹریکٹ ایکٹ 1872 (پاکستان) اور تجارتی معاہداتی ضوابط",
      summary:
        "سافٹ ویئر، ویب سائٹ یا فری لانس خدمات کے دائرہ کار، اقساط ادائیگی، سروس لیول (SLA)، ترامیم اور دانشورانہ ملکیت کی منتقلی کا جامع معاہدہ۔",
      content: `معاہدہ خدمات و سافٹ ویئر ڈویلپمنٹ (SERVICE LEVEL AGREEMENT)

یہ معاہدہ خدمات بمقام [شہر، مثلاً لاہور] بتاریخ [تاریخ] درج ذیل فریقین کے مابین طے پایا:

فریق اول (کلائنٹ / سروس حاصل کنندہ):
[کلائنٹ / کمپنی کا نام]، شناختی کارڈ / رجسٹریشن نمبر [شناختی کارڈ نمبر]، پتہ [کلائنٹ کا مکمل پتہ]۔

فریق دوم (سروس فراہم کنندہ / فری لانسر / ایجنسی):
[سروس فراہم کنندہ کا نام]، شناختی کارڈ / رجسٹریشن نمبر [شناختی کارڈ نمبر]، پتہ [فریق دوم کا مکمل پتہ]۔

1. خدمات کا دائرہ کار:
فریق دوم اس بات کا اقرار کرتا ہے کہ وہ فریق اول کے لیے درج ذیل منصوبہ / خدمات مکمل کرے گا: [سافٹ ویئر، ویب سائٹ، ایپ یا مشاورتی خدمات کی مکمل تفصیل]۔ طے شدہ دائرہ کار سے باہر کسی بھی اضافی کام کے لیے الگ تحریری منظوری، اضافی فیس اور وقت میں توسیع ضروری ہوگی۔

2. تکمیل کا شیڈول اور مراحل (Milestones):
کام کا آغاز بتاریخ [آغاز کی تاریخ] ہوگا اور تکمیل حسب ذیل مراحل میں کی جائے گی:
- مرحلہ اول ([پہلے مرحلے کی تفصیل]): تاریخ تکمیل [تاریخ] — معاوضہ [رقم]
- مرحلہ دوم ([دوسرے مرحلے کی تفصیل]): تاریخ تکمیل [تاریخ] — معاوضہ [رقم]
- حتمی حوالگی اور تکمیل: تاریخ [تاریخ] — بقایا معاوضہ [رقم]
کل طے شدہ معاوضہ: [کل رقم روپے / ڈالر میں]۔

3. ادائیگی کی شرائط:
فریق اول کام کے آغاز سے قبل [فیصد، مثلاً 30 فیصد] پیشگی رقم ادا کرے گا۔ ہر مرحلے کی تکمیل اور انوائس کی وصولی کے [دن، مثلاً 7] یوم کار کے اندر ادائیگی بذریعہ [بینک اکاؤنٹ / آن لائن ٹرانسفر] کی جائے گی۔ ادائیگی میں [دن، مثلاً 14] یوم سے زائد تاخیر کی صورت میں فریق دوم کو کام اور سورس کوڈ کی حوالگی عارضی طور پر معطل کرنے کا حق حاصل ہوگا۔

4. معیارِ خدمات (SLA)، ترامیم اور منظوری:
ہر مرحلے میں طے شدہ دائرہ کار کے اندر [تعداد، مثلاً 2] مرتبہ معقول ترامیم شامل ہوں گی۔ فریق اول ہر مرحلے کی حوالگی کے [دن، مثلاً 5] یوم کار کے اندر جائزہ لے کر تحریری منظوری یا نقائص کی نشاندہی کرے گا، بصورت دیگر مرحلہ منظور تصور ہوگا۔ سپورٹ شامل ہونے کی صورت میں ہنگامی تکنیکی خرابی کا ابتدائی جواب [گھنٹے، مثلاً 4 گھنٹے] اور عمومی درخواست کا جواب [گھنٹے، مثلاً 24 گھنٹے] میں دیا جائے گا۔

5. دانشورانہ ملکیت (Intellectual Property):
اس معاہدے کے تحت تمام واجب الادا رقوم کی مکمل ادائیگی کے بعد خاص طور پر فریق اول کے لیے تیار کردہ سورس کوڈ، ڈیزائن اور مواد کی ملکیت فریق اول کو منتقل ہو جائے گی (سوائے فریق دوم کے پہلے سے موجود لائبریریز یا اوپن سورس ٹولز کے)۔ مکمل ادائیگی تک تمام حقوق فریق دوم کے پاس محفوظ رہیں گے۔

6. آزاد ٹھیکیدار کی حیثیت:
فریق دوم ایک آزاد سروس فراہم کنندہ (Independent Contractor) ہے اور فریق اول کا ملازم یا شراکت دار تصور نہیں ہوگا۔

7. رازداری کی پابندی:
دونوں فریقین منصوبے کے دوران حاصل ہونے والے لاگ ان پاس ورڈز، تجارتی ڈیٹا، کسٹمر ریکارڈ اور کاروباری معلومات کو مکمل طور پر خفیہ رکھنے کے پابند ہوں گے۔

8. وارنٹی اور ذمہ داری کی حد:
حتمی حوالگی کے بعد [مدت، مثلاً 30 یوم] تک کسی بھی تکنیکی خرابی کی درستی فریق دوم بلا اضافی معاوضہ کرے گا۔ کسی بھی صورت میں فریق دوم کی مجموعی مالی ذمہ داری اس معاہدے کے تحت وصول کردہ کل فیس سے زیادہ نہیں ہوگی۔

9. معاہدے کی تنسیخ:
کسی بھی بنیادی شرط کی خلاف ورزی کی صورت میں متاثرہ فریق دوسرے فریق کو [دن، مثلاً 14] یوم کا تحریری نوٹس دے گا۔ اصلاح نہ ہونے پر معاہدہ منسوخ کیا جا سکے گا اور فریق اول اس تاریخ تک کیے گئے کام کا متناسب معاوضہ ادا کرنے کا پابند ہوگا۔

10. تصفیہ تنازعات و عدالتی اختیار:
کسی تنازعے کی صورت میں فریقین پہلے 15 یوم کے اندر باہمی افہام و تفہیم سے حل تلاش کریں گے، بصورت دیگر معاملہ [شہر، مثلاً لاہور] کی مجاز عدالتوں کے دائرہ اختیار میں پاکستان کے قوانین کے تحت طے کیا جائے گا۔

فریقین نے درج بالا تمام شرائط کو پڑھ اور سمجھ کر گواہان کی موجودگی میں دستخط ثبت کر دیے ہیں۔

دستخط فریق اول (کلائنٹ): ________________________
نام: [کلائنٹ کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | تاریخ: [تاریخ]

دستخط فریق دوم (سروس فراہم کنندہ): ________________________
نام: [سروس فراہم کنندہ کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | تاریخ: [تاریخ]

گواہ شد:
1. نام: [گواہ اول کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________
2. نام: [گواہ دوم کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________`,
    },
  },

  // ===========================================================================
  // 3. BUSINESS PARTNERSHIP DEED
  // ===========================================================================
  {
    id: "partnership-deed",
    slug: "business-partnership-deed",
    fileStem: "Business-Partnership-Deed-Shirakat-Nama",
    category: "corporate",
    code: "CORP-03",
    keywords: [
      "partnership",
      "deed",
      "firm",
      "registrar of firms",
      "profit sharing",
      "شراکت نامہ",
      "پارٹنرشپ",
      "پارٹنرشپ ڈیڈ",
    ],
    en: {
      title: "Business Partnership Deed",
      subtitle: "Partnership Agreement Compliant with the Partnership Act, 1932 (Pakistan)",
      governingLaw: "Partnership Act, 1932 (Pakistan)",
      summary:
        "Complete partnership deed covering firm name, capital contributions, profit/loss ratio, banking authority, accounting, retirement, and dissolution.",
      content: `DEED OF PARTNERSHIP

THIS DEED OF PARTNERSHIP is made and executed at [City, e.g., Lahore] on this [Date]:

BETWEEN

1. [Partner 1 Full Name], son/daughter/wife of [Father/Husband Name], holding CNIC No. [CNIC No.], resident of [Address] (hereinafter called the "First Partner");

AND

2. [Partner 2 Full Name], son/daughter/wife of [Father/Husband Name], holding CNIC No. [CNIC No.], resident of [Address] (hereinafter called the "Second Partner").

(The expressions "First Partner" and "Second Partner" shall, unless repugnant to the context, include their respective legal heirs, executors, and assigns.)

WHEREAS the Parties have mutually agreed to carry on business in partnership under the terms and conditions recorded in this Deed pursuant to the provisions of the Partnership Act, 1932.

NOW THIS DEED WITNESSETH AS FOLLOWS:

1. FIRM NAME AND PRINCIPAL PLACE OF BUSINESS
The partnership business shall be carried on under the name and style of M/s [Partnership Firm Name] (the "Firm"), with its principal office located at [Complete Office / Commercial Address, Lahore], and may establish branches at such other places in Pakistan or abroad as mutually agreed in writing.

2. NATURE OF BUSINESS
The business of the Firm shall comprise [Describe Commercial / Trading / Consultancy / Manufacturing Activities], along with any allied or ancillary business mutually agreed upon by the Partners in writing.

3. COMMENCEMENT AND DURATION
The partnership shall be deemed to have commenced on [Commencement Date] and shall be a "Partnership at Will" (or for a fixed term of [Duration, if applicable]) subject to the retirement and dissolution clauses herein.

4. CAPITAL CONTRIBUTION
The initial capital of the Firm shall be PKR [Total Capital Amount], contributed by the Partners as follows:
- First Partner ([Partner 1 Name]): PKR [Amount] ([Percentage]%)
- Second Partner ([Partner 2 Name]): PKR [Amount] ([Percentage]%)
Additional capital required for business expansion shall be contributed in the same proportion unless otherwise recorded in writing.

5. PROFIT AND LOSS SHARING RATIO
After deducting all legitimate operational expenses, salaries, taxes, rent, and liabilities, the net profits and net losses of the Firm shall be shared between the Partners in the following ratio:
- First Partner: [Percentage, e.g., 50%]
- Second Partner: [Percentage, e.g., 50%]

6. BANK ACCOUNT AND FINANCIAL AUTHORITY
One or more bank accounts shall be opened in the name of the Firm with [Bank Name & Branch]. All cheques, banking instruments, and withdrawals shall be operated [jointly by both Partners / singly up to PKR Limit and jointly above PKR Limit].

7. MANAGEMENT, DUTIES AND RESTRICTIONS
7.1 Both Partners shall devote diligent time and attention to the Firm's business, maintain utmost good faith, and render true accounts to one another.
7.2 Neither Partner shall, without the prior written consent of the other Partner:
(a) borrow money, mortgage, or pledge any Firm asset or provide third-party guarantees in the Firm's name;
(b) assign, sell, or transfer their partnership share to any outsider;
(c) compromise, relinquish, or withdraw any claim or suit belonging to the Firm; or
(d) engage directly or indirectly in any competing business.

8. BOOKS OF ACCOUNT AND AUDIT
Proper books of account shall be maintained at the principal office of the Firm and closed annually on 30th June each financial year. Each Partner shall have unrestricted access to inspect and copy all accounts and financial vouchers.

9. RETIREMENT, DEATH OR EXPULSION OF A PARTNER
9.1 Any Partner wishing to retire from the Firm shall serve at least [Notice Period, e.g., 60 Days] prior written notice to the other Partner.
9.2 Upon retirement or death of a Partner, the Firm shall not automatically stand dissolved if continuing Partners elect to continue business; the outgoing Partner's or legal heirs' capital account and accrued share of profit up to the date of retirement/death shall be settled based on a finalized balance sheet within [Days, e.g., 90 Days].

10. DISSOLUTION AND ARBITRATION
Upon dissolution of the Firm, assets shall first discharge external debts and statutory tax liabilities, next repay Partner advances and capital, and any surplus shall be distributed in the profit-sharing ratio. Any dispute arising out of this Deed shall first be referred to arbitration under the Arbitration Act, 1940 at [City, e.g., Lahore].

IN WITNESS WHEREOF, the Partners have set their hands to this Deed of Partnership on the day and year first written above in the presence of the attesting witnesses.

FIRST PARTNER:
Name: [Partner 1 Name] | CNIC No.: [CNIC No.]
Signature: _______________________________

SECOND PARTNER:
Name: [Partner 2 Name] | CNIC No.: [CNIC No.]
Signature: _______________________________

WITNESSES:
1. Name: [Witness 1 Name] | S/o [Father Name] | CNIC No.: [CNIC No.] | Signature: ___________________
2. Name: [Witness 2 Name] | S/o [Father Name] | CNIC No.: [CNIC No.] | Signature: ___________________`,
    },
    ur: {
      title: "شراکت نامہ کاروبار (پارٹنرشپ ڈیڈ)",
      subtitle: "پارٹنرشپ ایکٹ 1932 کے مطابق رجسٹرڈ کاروباری شراکت نامہ",
      governingLaw: "پارٹنرشپ ایکٹ 1932 (پاکستان)",
      summary:
        "فرم کے نام، سرمایہ کاری، نفع و نقصان کے تناسب، بینک اکاؤنٹ چلانے، حساب کتاب، علیحدگی اور تحلیل شراکت کا مکمل قانونی اردو مسودہ۔",
      content: `شراکت نامہ کاروبار (PARTNERSHIP DEED)

یہ شراکت نامہ بمقام [شہر، مثلاً لاہور] بتاریخ [تاریخ] درج ذیل فریقین کے مابین تحریر و طے پایا:

فریق اول (شریک اول):
[شریک اول کا مکمل نام] ولد / زوجہ [والد / شوہر کا نام]، شناختی کارڈ نمبر [شناختی کارڈ نمبر]، ساکن [مکمل پتہ]۔

فریق دوم (شریک دوم):
[شریک دوم کا مکمل نام] ولد / زوجہ [والد / شوہر کا نام]، شناختی کارڈ نمبر [شناختی کارڈ نمبر]، ساکن [مکمل پتہ]۔

چونکہ فریقین نے پارٹنرشپ ایکٹ 1932 کے تحت باہمی رضامندی سے مشترکہ کاروبار کرنے کا فیصلہ کیا ہے، لہٰذا درج ذیل شرائط تحریر کی جاتی ہیں:

1. فرم کا نام اور کاروباری مقام:
مشترکہ کاروبار میسرز [فرم کا نام] کے نام سے چلایا جائے گا جس کا مرکزی دفتر بمقام [دفتر / دکان کا مکمل پتہ، لاہور] ہوگا۔ فریقین کی باہمی تحریری رضامندی سے پاکستان یا بیرون ملک شاخیں کھولی جا سکیں گی۔

2. کاروبار کی نوعیت:
فرم کا کاروبار [کاروبار، تجارت یا خدمات کی مکمل نوعیت] پر مشتمل ہوگا، نیز فریقین کی باہمی رضامندی سے دیگر جائز کاروبار بھی شامل کیے جا سکیں گے۔

3. آغاز اور مدت شراکت:
اس شراکت کا آغاز بتاریخ [آغاز کی تاریخ] سے تصور ہوگا اور یہ شراکت برضائے فریقین (Partnership at Will) جاری رہے گی۔

4. سرمایہ کی فراہمی:
فرم کا ابتدائی کل سرمایہ مبلغ [کل رقم] روپے ہوگا جو حسب ذیل فریقین فراہم کریں گے:
- فریق اول ([شریک اول کا نام]): مبلغ [رقم] روپے ([فیصد] فیصد)
- فریق دوم ([شریک دوم کا نام]): مبلغ [رقم] روپے ([فیصد] فیصد)
مزید سرمایہ کی ضرورت پڑنے پر فریقین اسی تناسب سے رقم فراہم کریں گے۔

5. نفع و نقصان کی تقسیم:
کاروبار کے تمام جائز اخراجات، کرایہ، تنخواہیں، بل اور ٹیکس منہا کرنے کے بعد خالص منافع اور نقصان فریقین میں حسب ذیل تناسب سے تقسیم ہوگا:
- فریق اول: [فیصد، مثلاً 50 فیصد]
- فریق دوم: [فیصد، مثلاً 50 فیصد]

6. بینک اکاؤنٹ اور مالی اختیارات:
فرم کے نام سے [بینک کا نام اور برانچ] میں بینک اکاؤنٹ کھولا جائے گا جو [دونوں فریقین کے مشترکہ دستخطوں / متعین شدہ حد کے مطابق] چلایا جائے گا۔

7. انتظام و انصرام اور پابندیاں:
دونوں فریقین ایمانداری اور دیانتداری سے کاروبار چلائیں گے۔ کوئی بھی شریک دوسرے شریک کی تحریری اجازت کے بغیر:
(الف) فرم کے نام پر قرض نہیں لے گا اور نہ ہی فرم کے اثاثے رہن یا گروی رکھے گا؛
(ب) اپنا حصہ کسی غیر شخص کو فروخت یا منتقل نہیں کرے گا؛
(ج) فرم کے کسی قانونی دعوے یا واجب الوصول رقم سے دستبردار نہیں ہوگا؛
(د) فرم کے مقابلے میں کوئی علیحدہ یا متوازی کاروبار نہیں کرے گا۔

8. حساب کتاب اور آڈٹ:
فرم کے باقاعدہ حسابات مرکزی دفتر میں محفوظ رکھے جائیں گے اور ہر مالی سال کے اختتام (30 جون) پر سالانہ بیلنس شیٹ تیار کی جائے گی۔ ہر شریک کو تمام رجسٹرز اور واؤچرز کے معائنے کا مکمل حق ہوگا۔

9. شراکت سے علیحدگی یا وفات:
اگر کوئی شریک شراکت سے علیحدہ ہونا چاہے تو وہ کم از کم [مدت، مثلاً 60 یوم] قبل تحریری نوٹس دے گا۔ علیحدگی یا کسی شریک کی وفات کی صورت میں حتمی حساب کتاب مکمل کر کے اس کے سرمایہ اور واجب الادا نفع کی ادائیگی [مدت، مثلاً 90 یوم] کے اندر اسے یا اس کے قانونی ورثاء کو کی جائے گی۔

10. تحلیل شراکت اور ثالثی:
شراکت ختم ہونے کی صورت میں پہلے بیرونی قرضے اور سرکاری ٹیکس ادا کیے جائیں گے اور بقایا اثاثے نفع و نقصان کے تناسب سے تقسیم ہوں گے۔ کسی بھی تنازعے کی صورت میں معاملہ ثالثی ایکٹ 1940 کے تحت بمقام [شہر، مثلاً لاہور] طے کیا جائے گا۔

فریقین نے گواہان کی موجودگی میں بقائمی ہوش و حواس اس شراکت نامہ پر دستخط و انگوٹھے ثبت کر دیے ہیں۔

دستخط فریق اول: ________________________
نام: [شریک اول کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر]

دستخط فریق دوم: ________________________
نام: [شریک دوم کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر]

گواہ شد:
1. نام: [گواہ اول کا نام] | ولد: [ولدیت] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________
2. نام: [گواہ دوم کا نام] | ولد: [ولدیت] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________`,
    },
  },

  // ===========================================================================
  // 4. MEMORANDUM OF UNDERSTANDING (MoU)
  // ===========================================================================
  {
    id: "memorandum-of-understanding",
    slug: "memorandum-of-understanding-mou",
    fileStem: "Memorandum-of-Understanding-MoU",
    category: "corporate",
    code: "CORP-04",
    keywords: [
      "mou",
      "memorandum of understanding",
      "joint venture",
      "collaboration",
      "یادداشت مفاہمت",
      "مفاہمت",
      "معاہدہ تعاون",
    ],
    en: {
      title: "Memorandum of Understanding (MoU)",
      subtitle: "Strategic Collaboration & Preliminary Framework Agreement",
      governingLaw: "Contract Act, 1872 (Pakistan) & Commercial Practice",
      summary:
        "Establishes clear intentions, roles, confidentiality, exclusivity window, and roadmap toward a definitive commercial or institutional agreement.",
      content: `MEMORANDUM OF UNDERSTANDING (MoU)

THIS MEMORANDUM OF UNDERSTANDING (the "MoU") is executed on [Date] at [City, e.g., Lahore, Pakistan]:

BETWEEN

[First Organization / Party Name], registered / located at [Address], acting through [Authorized Representative Name & Designation] (hereinafter referred to as "First Party");

AND

[Second Organization / Party Name], registered / located at [Address], acting through [Authorized Representative Name & Designation] (hereinafter referred to as "Second Party").

1. PURPOSE AND OBJECTIVES
The purpose of this MoU is to establish a formal framework of cooperation between the First Party and the Second Party to collaborate on [Describe Joint Initiative, Commercial Project, Investment, or Institutional Program] (the "Initiative") with a view to executing a definitive binding agreement upon satisfactory due diligence.

2. ROLES AND RESPONSIBILITIES
2.1 Responsibilities of the First Party:
- [Responsibility 1, e.g., Technical infrastructure, premises, or domain expertise]
- [Responsibility 2, e.g., Regulatory coordination and operational oversight]

2.2 Responsibilities of the Second Party:
- [Responsibility 1, e.g., Capital deployment, distribution network, or engineering delivery]
- [Responsibility 2, e.g., Commercial marketing and project reporting]

3. FINANCIAL ARRANGEMENTS AND EXPENSES
Each Party shall bear its own legal, due diligence, travel, and administrative expenses incurred in connection with this MoU. No financial commitment or revenue-sharing obligation shall bind either Party until a Definitive Agreement is duly signed by both Parties.

4. CONFIDENTIALITY (BINDING CLAUSE)
All non-public commercial, technical, and financial information shared under this MoU shall be treated as strictly confidential and shall not be disclosed to any third party without prior written approval, except as required by law. This confidentiality covenant is legally binding and shall survive termination for [Years, e.g., 3 Years].

5. EXCLUSIVITY / GOOD-FAITH NEGOTIATION WINDOW (OPTIONAL BINDING CLAUSE)
During a period of [Days, e.g., 45 Days] from the date of this MoU, both Parties agree to negotiate in good faith toward finalizing the Definitive Agreement and shall refrain from soliciting conflicting proposals for the identical Initiative.

6. INTELLECTUAL PROPERTY
Each Party retains full ownership of its pre-existing trademarks, copyrights, trade secrets, and intellectual property. Neither Party may use the other Party's logo or trade name in public announcements without prior written consent.

7. LEGAL EFFECT (NON-BINDING EXCEPT SPECIFIED CLAUSES)
Except for Clauses 3 (Expenses), 4 (Confidentiality), 5 (Exclusivity), 6 (Intellectual Property), and 9 (Governing Law), which are intended to be legally binding, this MoU records the mutual understanding of the Parties and does not create a partnership, agency, or joint liability.

8. DURATION AND TERMINATION
This MoU shall remain valid for [Duration, e.g., 6 Months] unless earlier superseded by a Definitive Agreement or terminated by either Party upon [Days, e.g., 15 Days] prior written notice.

9. GOVERNING LAW
This MoU shall be governed by the laws of [Jurisdiction, e.g., Pakistan], and any dispute concerning its binding clauses shall be subject to the courts of [City, e.g., Lahore].

IN WITNESS WHEREOF, the authorized representatives of the Parties have executed this MoU on the date written above.

FOR FIRST PARTY:
Signature: _______________________________
Name & Designation: [Name & Designation]
CNIC No.: [CNIC No.] | Date: [Date]

FOR SECOND PARTY:
Signature: _______________________________
Name & Designation: [Name & Designation]
CNIC No.: [CNIC No.] | Date: [Date]

WITNESSES:
1. Name: [Witness 1 Name] | CNIC No.: [CNIC No.] | Signature: ___________________
2. Name: [Witness 2 Name] | CNIC No.: [CNIC No.] | Signature: ___________________`,
    },
    ur: {
      title: "یادداشتِ مفاہمت (ایم او یو)",
      subtitle: "اسٹریٹجک تعاون اور ابتدائی تجارتی یا ادارہ جاتی مفاہمت نامہ",
      governingLaw: "کانٹریکٹ ایکٹ 1872 (پاکستان) اور تجارتی ضوابط",
      summary:
        "کسی مشترکہ منصوبے، سرمایہ کاری یا ادارہ جاتی اشتراک سے قبل فریقین کے فرائض، رازداری اور حتمی معاہدے کے لائحہ عمل کی اردو یادداشت مفاہمت۔",
      content: `یادداشتِ مفاہمت (MEMORANDUM OF UNDERSTANDING)

یہ یادداشتِ مفاہمت بمقام [شہر، مثلاً لاہور] بتاریخ [تاریخ] درج ذیل فریقین کے مابین تحریر و طے پائی:

فریق اول:
[پہلے ادارے / کمپنی کا نام]، پتہ [مکمل پتہ]، بذریعہ مجاز نمائندہ [نمائندے کا نام و عہدہ]۔

فریق دوم:
[دوسرے ادارے / کمپنی کا نام]، پتہ [مکمل پتہ]، بذریعہ مجاز نمائندہ [نمائندے کا نام و عہدہ]۔

1. مقصد و اہداف:
اس یادداشتِ مفاہمت کا مقصد فریقین کے مابین [مشترکہ منصوبے، تجارتی اشتراک یا ادارہ جاتی پروگرام کی تفصیل] کے سلسلے میں باہمی تعاون کا ایک واضح فریم ورک قائم کرنا ہے تاکہ مکمل جانچ پڑتال (Due Diligence) کے بعد حتمی قانونی معاہدہ طے کیا جا سکے۔

2. فریقین کی ذمہ داریاں:
فریق اول کی ذمہ داریاں:
- [فریق اول کی ذمہ داری 1]
- [فریق اول کی ذمہ داری 2]

فریق دوم کی ذمہ داریاں:
- [فریق دوم کی ذمہ داری 1]
- [فریق دوم کی ذمہ داری 2]

3. مالی انتظامات اور اخراجات:
دونوں فریقین اس یادداشت کی تیاری اور جانچ پڑتال سے متعلق اپنے قانونی اور انتظامی اخراجات خود برداشت کریں گے۔ حتمی تحریری معاہدے پر دستخط ہونے تک کسی بھی فریق پر کوئی مالی ذمہ داری یا نفع کی تقسیم عائد نہیں ہوگی۔

4. رازداری (لازمی شق):
اس یادداشت کے تحت تبادلہ ہونے والی تمام خفیہ کاروباری، مالی اور تکنیکی معلومات کو مکمل طور پر راز میں رکھا جائے گا اور دوسرے فریق کی تحریری اجازت کے بغیر کسی تیسرے فریق کو افشاء نہیں کیا جائے گا۔ یہ شق قانونی طور پر پابند ہے اور [مدت، مثلاً 3 سال] تک برقرار رہے گی۔

5. حسنِ نیت سے مذاکرات کی مدت:
تاریخ دستخط سے [دن، مثلاً 45] ایام تک دونوں فریقین خلوص نیت سے حتمی معاہدے کو مکمل کرنے کی کوشش کریں گے۔

6. دانشورانہ ملکیت اور لوگو کا استعمال:
ہر فریق اپنے پہلے سے موجود ٹریڈ مارک، نام اور دانشورانہ ملکیت کا خود مالک رہے گا اور دوسرے فریق کی تحریری اجازت کے بغیر اس کا نام یا لوگو عوامی تشہیر میں استعمال نہیں کرے گا۔

7. قانونی حیثیت:
شق 3 (اخراجات)، شق 4 (رازداری)، شق 6 (دانشورانہ ملکیت) اور شق 9 (قانونی دائرہ اختیار) کے علاوہ یہ یادداشت فریقین کے باہمی ارادے کا اظہار ہے اور اس سے کوئی باقاعدہ شراکت یا ایجنسی قائم نہیں ہوتی۔

8. مدت اور اختتام:
یہ یادداشت [مدت، مثلاً 6 ماہ] تک مؤثر رہے گی، تاہم کوئی بھی فریق [دن، مثلاً 15] یوم کا تحریری نوٹس دے کر اسے ختم کر سکتا ہے۔

9. نافذ العمل قانون:
اس یادداشت کی لازمی شقوں پر پاکستان کے قوانین نافذ ہوں گے اور [شہر، مثلاً لاہور] کی مجاز عدالتوں کو اختیار سماعت حاصل ہوگا۔

فریقین کے مجاز نمائندگان نے گواہان کی موجودگی میں اس یادداشتِ مفاہمت پر دستخط ثبت کر دیے ہیں۔

برائے فریق اول:
دستخط: ________________________
نام و عہدہ: [نام و عہدہ] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | تاریخ: [تاریخ]

برائے فریق دوم:
دستخط: ________________________
نام و عہدہ: [نام و عہدہ] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | تاریخ: [تاریخ]

گواہ شد:
1. نام: [گواہ اول کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________
2. نام: [گواہ دوم کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________`,
    },
  },
];

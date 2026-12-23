import type { LegalTemplateItem } from "./types";

export const PROPERTY_TEMPLATES: LegalTemplateItem[] = [
  // ===========================================================================
  // 5. PROPERTY SALE AGREEMENT (IQRAR NAMA BAY)
  // ===========================================================================
  {
    id: "property-sale-agreement",
    slug: "property-sale-agreement-iqrar-nama-bay",
    fileStem: "Property-Sale-Agreement-Iqrar-Nama-Bay",
    category: "property",
    code: "PROP-01",
    keywords: [
      "sale agreement",
      "iqrar nama",
      "bayana",
      "property",
      "real estate",
      "plot",
      "house",
      "اقرار نامہ",
      "اقرار نامہ بیع",
      "بیعانہ",
      "جائیداد",
    ],
    en: {
      title: "Property Sale Agreement (Iqrar Nama Bay)",
      subtitle: "Agreement to Sell Immovable Property with Earnest Money (Bayana) Receipt",
      governingLaw: "Transfer of Property Act, 1882 & Contract Act, 1872 (Pakistan)",
      summary:
        "Comprehensive property sale agreement recording plot/house boundaries, earnest money (Bayana), balance payment deadline, title warranties, and default remedies.",
      content: `AGREEMENT TO SELL IMMOVABLE PROPERTY (IQRAR NAMA BAY)

THIS AGREEMENT TO SELL is made and executed at [City, e.g., Lahore] on this [Date]:

BETWEEN

[Seller Full Name], son/daughter/wife of [Father/Husband Name], holding CNIC No. [Seller CNIC No.], resident of [Seller Permanent Address] (hereinafter referred to as the "SELLER" / "FIRST PARTY");

AND

[Buyer Full Name], son/daughter/wife of [Father/Husband Name], holding CNIC No. [Buyer CNIC No.], resident of [Buyer Permanent Address] (hereinafter referred to as the "BUYER" / "SECOND PARTY").

(The expressions "SELLER" and "BUYER" include their respective legal heirs, successors-in-interest, executors, and lawful assigns.)

DESCRIPTION OF PROPERTY:
All that piece and parcel of immovable property comprising [House / Residential Plot / Commercial Plot / Agricultural Land], Plot / Khasra / Khewat No. [Plot / Khasra No.], measuring [Area, e.g., 10 Marla / 1 Kanal], situated at [Housing Society / Mouza / Block / Street, Tehsil & District Lahore], registered under [Sale Deed / Allotment Letter / Fard Malkiyat No. & Date], bounded as under:
North: [Boundary] | South: [Boundary] | East: [Boundary] | West: [Boundary] (hereinafter referred to as the "Said Property").

NOW THIS AGREEMENT WITNESSETH AS FOLLOWS:

1. TOTAL SALE CONSIDERATION
The Seller hereby agrees to sell and the Buyer agrees to purchase the Said Property, free from all encumbrances, mortgages, liens, disputes, and claims, for a total agreed sale consideration of PKR [Total Sale Price in Figures] (Rupees [Total Sale Price in Words] only).

2. EARNEST MONEY (BAYANA) AND PAYMENT SCHEDULE
2.1 Out of the total sale consideration, the Buyer has paid to the Seller a sum of PKR [Earnest Money / Bayana Amount] (Rupees [Bayana in Words]) as earnest money (Bayana) via [Pay Order / Bank Cheque No. / Cash Receipt Details], receipt whereof the Seller hereby acknowledges.
2.2 The remaining balance sale consideration of PKR [Balance Amount] (Rupees [Balance in Words]) shall be paid by the Buyer to the Seller on or before [Final Payment / Completion Date] at the time of execution and registration of the Sale Deed (Registry) / official Society Transfer and delivery of vacant physical possession.

3. TITLE WARRANTY AND CLEARANCE OF DUES
3.1 The Seller solemnly declares and warrants that they are the sole, lawful, and absolute owner in possession of the Said Property with marketable title, and that the Said Property is free from all prior sales, litigation, court stay orders, bank mortgages, or third-party claims.
3.2 The Seller shall clear all outstanding utility bills (LESCO, SNGPL, WASA), property taxes, society development/maintenance charges, and government levies up to the date of handover of possession, and shall obtain the required No Demand Certificate (NDC) / Fard-e-Bay prior to transfer.

4. REGISTRATION EXPENSES AND TAXES
Stamp duty, CVT, registration fee, society transfer charges, and statutory withholding taxes (under Sections 236C and 236K of the Income Tax Ordinance, 2001) shall be borne strictly according to statutory law and mutual arrangement: Seller shall pay Section 236C tax and Seller-side dues, while Buyer shall pay Stamp Duty, Registration Fee, and Section 236K tax [modify if mutually agreed otherwise].

5. DELIVERY OF POSSESSION AND ORIGINAL DOCUMENTS
Upon receipt of the full balance sale consideration on the Completion Date, the Seller shall execute the registered Sale Deed / official Transfer Deed in favor of the Buyer (or Buyer's nominee), deliver vacant, peaceful physical possession of the Said Property, and hand over the complete chain of original title documents.

6. CONSEQUENCES OF DEFAULT
6.1 If the Buyer fails to pay the remaining balance consideration within the stipulated date without lawful excuse despite the Seller's readiness and ability to transfer clear title, the earnest money (Bayana) paid herein shall stand forfeited in favor of the Seller, and this Agreement shall stand cancelled.
6.2 If the Seller fails, refuses, or delays in executing the transfer/registration or delivering clear title and possession despite the Buyer's readiness to pay the balance price, the Seller shall be bound to refund double the amount of earnest money (Bayana) to the Buyer, OR the Buyer shall have the absolute legal right to enforce specific performance of this Agreement through the competent Civil Court at the Seller's cost and risk.

7. GOVERNING LAW AND JURISDICTION
This Agreement shall be governed by the laws of Pakistan, and the Civil Courts at [City, e.g., Lahore] shall have exclusive jurisdiction over all disputes arising hereunder.

IN WITNESS WHEREOF, the Parties have executed this Agreement on the date first written above in the presence of two witnesses.

SELLER (FIRST PARTY):
Signature & Thumb Impression: _________________________
Name: [Seller Full Name] | CNIC No.: [Seller CNIC No.]

BUYER (SECOND PARTY):
Signature & Thumb Impression: _________________________
Name: [Buyer Full Name] | CNIC No.: [Buyer CNIC No.]

WITNESSES:
1. Name: [Witness 1 Name] | S/o [Father Name] | CNIC No.: [CNIC No.] | Signature: ___________________
2. Name: [Witness 2 Name] | S/o [Father Name] | CNIC No.: [CNIC No.] | Signature: ___________________`,
    },
    ur: {
      title: "اقرار نامہ بیع جائیداد (مع رسید بیعانہ)",
      subtitle: "مکان، پلاٹ یا زرعی اراضی کی خرید و فروخت کا مکمل قانونی مسودہ",
      governingLaw: "ٹرانسفر آف پراپرٹی ایکٹ 1882 اور کانٹریکٹ ایکٹ 1872 (پاکستان)",
      summary:
        "جائیداد کی حدود اربعہ، کل قیمت، بیعانہ کی وصولی، بقایا ادائیگی کی تاریخ، رجسٹری/انتقال، قبضہ اور خلاف ورزی کی صورت میں قانونی چارہ جوئی کا مکمل اردو اقرار نامہ۔",
      content: `اقرار نامہ بیع جائیداد (مع رسید بیعانہ)

منکہ [فروخت کنندہ کا نام] ولد / زوجہ [والد / شوہر کا نام]، شناختی کارڈ نمبر [شناختی کارڈ نمبر]، ساکن [فروخت کنندہ کا مکمل پتہ] (جسے بعد ازاں "فریق اول / بائع" کہا جائے گا)۔

اور

[خریدار کا نام] ولد / زوجہ [والد / شوہر کا نام]، شناختی کارڈ نمبر [شناختی کارڈ نمبر]، ساکن [خریدار کا مکمل پتہ] (جسے بعد ازاں "فریق دوم / مشتری" کہا جائے گا)۔

تفصیل جائیداد مبیعہ:
ایک قطعہ [مکان / رہائشی پلاٹ / کمرشل پلاٹ / اراضی]، پلاٹ / خسرہ / کھیوٹ نمبر [پلاٹ یا خسرہ نمبر]، رقبہ تعدادی [رقبہ، مثلاً 10 مرلہ / 1 کنال]، واقع [سوسائٹی / موضع / محلہ / بلاک، تحصیل و ضلع لاہور]، بمطابق [رجسٹری / الاٹمنٹ لیٹر / فرد ملکیت نمبر و تاریخ]، حدود اربعہ:
شمال: [حد] | جنوب: [حد] | مشرق: [حد] | مغرب: [حد]۔

بقائمی ہوش و حواس بلا جبر و اکراہ فریقین کے مابین درج ذیل شرائط پر اقرار نامہ بیع تحریر پایا:

1. کل قیمت فروخت:
فریق اول اپنی مذکورہ جائیداد مبیعہ کو ہر قسم کے قانونی بار، قرض، رہن، تنازعہ اور دعویٰ جات سے پاک و صاف حالت میں فریق دوم کے ہاتھ بعوض کل رقم مبلغ [کل قیمت ہندسوں میں] روپے (مبلغ [کل قیمت الفاظ میں] روپے) میں فروخت کرنے کا اقرار کرتا ہے، اور فریق دوم خریدنے کا اقرار کرتا ہے۔

2. بیعانہ کی وصولی اور بقایا ادائیگی:
کل قیمت فروخت میں سے فریق اول نے آج بتاریخ [تاریخ] مبلغ [بیعانہ کی رقم ہندسوں میں] روپے (مبلغ [بیعانہ الفاظ میں] روپے) بطور بیعانہ بذریعہ [پے آرڈر / چیک نمبر / نقد] روبرو گواہان فریق دوم سے وصول پا لیے ہیں۔ بقایا رقم مبلغ [بقایا رقم] روپے فریق دوم بتاریخ [آخری تاریخ ادائیگی] یا اس سے قبل بوقت رجسٹری / انتقال سوسائٹی و حوالگی قبضہ فریق اول کو ادا کرنے کا پابند ہوگا۔

3. ملکیت کی ضمانت اور واجبات کی ادائیگی:
فریق اول حلفاً یقین دہانی کراتا ہے کہ وہ جائیداد مذکورہ کا واحد قانونی مالک و قابض ہے، اس جائیداد کا اس سے قبل کسی اور سے کوئی سودا یا معاہدہ نہیں ہوا، اور نہ ہی کسی عدالت میں کوئی مقدمہ یا حکم امتناعی زیر سماعت ہے۔ تاریخ حوالگی قبضہ تک کے تمام سرکاری ٹیکس، بجلی، گیس، پانی کے بل اور سوسائٹی کے جملہ واجبات (NDC سمیت) ادا کرنا فریق اول کی ذمہ داری ہوگی۔

4. رجسٹری، اسٹامپ ڈیوٹی اور ٹیکس اخراجات:
انکم ٹیکس آرڈیننس کے تحت سیکشن 236-C کا ٹیکس فریق اول ادا کرے گا جبکہ اسٹامپ ڈیوٹی، رجسٹریشن فیس، ٹرانسفر فیس اور سیکشن 236-K کا ٹیکس فریق دوم ادا کرے گا [اگر باہمی طے شدہ صورت مختلف ہو تو درج کریں]۔

5. حوالگی قبضہ اور اصل کاغذات:
بقایا کل رقم کی وصولی پر فریق اول فریق دوم (یا اس کے نامزد کردہ شخص) کے حق میں باقاعدہ رجسٹری / انتقال کرانے، جائیداد کا خالی اور پرامن قبضہ حوالے کرنے اور ملکیت کے تمام اصل کاغذات فراہم کرنے کا پابند ہوگا۔

6. خلاف ورزی کی صورت میں تلافی:
(الف) اگر فریق دوم مقررہ تاریخ تک بغیر کسی معقول وجہ کے بقایا رقم ادا کر کے رجسٹری / انتقال کروانے میں ناکام رہے جبکہ فریق اول جائیداد منتقل کرنے کے لیے تیار ہو، تو فریق دوم کی ادا کردہ بیعانہ کی رقم ضبط تصور ہوگی اور یہ اقرار نامہ منسوخ شمار ہوگا۔
(ب) اگر فریق اول بقایا رقم وصول کر کے جائیداد کی رجسٹری / انتقال یا قبضہ دینے سے انکار یا حیل و حجت کرے، تو فریق اول وصول کردہ بیعانہ کی دوگنی رقم فریق دوم کو واپس ادا کرنے کا پابند ہوگا، یا فریق دوم کو مکمل قانونی حق حاصل ہوگا کہ وہ مجاز دیوانی عدالت کے ذریعے دعویٰ تعمیل مختص (Specific Performance) دائر کر کے جائیداد اپنے نام منتقل کروائے اور تمام عدالتی اخراجات فریق اول کے ذمے ہوں گے۔

لہٰذا یہ اقرار نامہ بیع جائیداد بتاریخ [تاریخ] روبرو گواہان تحریر کر دیا گیا ہے تاکہ سند رہے اور بوقت ضرورت کام آئے۔

دستخط و نشان انگوٹھا فریق اول (فروخت کنندہ): ________________________
نام: [فروخت کنندہ کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر]

دستخط و نشان انگوٹھا فریق دوم (خریدار): ________________________
نام: [خریدار کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر]

گواہ شد:
1. نام گواہ اول: [گواہ اول کا نام] | ولد: [ولدیت] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________
2. نام گواہ دوم: [گواہ دوم کا نام] | ولد: [ولدیت] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________`,
    },
  },

  // ===========================================================================
  // 6. RESIDENTIAL & COMMERCIAL RENT AGREEMENT (KIRAYA NAMA)
  // ===========================================================================
  {
    id: "rent-agreement-kiraya-nama",
    slug: "residential-commercial-rent-agreement-kiraya-nama",
    fileStem: "Rent-Agreement-Kiraya-Nama-Punjab",
    category: "property",
    code: "PROP-02",
    keywords: [
      "rent agreement",
      "kiraya nama",
      "tenancy",
      "punjab rented premises act",
      "landlord",
      "tenant",
      "کرایہ نامہ",
      "پنجاب رینٹڈ پریمسز ایکٹ",
      "مالک مکان",
      "کرایہ دار",
    ],
    en: {
      title: "Residential & Commercial Rent Agreement (Kiraya Nama)",
      subtitle: "Tenancy Agreement Aligned with the Punjab Rented Premises Act, 2009",
      governingLaw: "Punjab Rented Premises Act, 2009 (Sections 5, 6 & 7)",
      summary:
        "Statutory Punjab tenancy agreement featuring monthly rent, security deposit, annual increment, utility duties, subletting prohibition, and Rent Registrar attestation.",
      content: `TENANCY / RENT AGREEMENT (KIRAYA NAMA)
(Under the Punjab Rented Premises Act, 2009)

THIS TENANCY AGREEMENT is made and executed at [City, e.g., Lahore] on this [Date]:

BETWEEN

[Landlord Full Name], son/daughter/wife of [Father/Husband Name], holding CNIC No. [Landlord CNIC No.], resident of [Landlord Address] (hereinafter referred to as the "LANDLORD");

AND

[Tenant Full Name], son/daughter/wife of [Father/Husband Name], holding CNIC No. [Tenant CNIC No.], permanent resident of [Tenant Permanent Address] (hereinafter referred to as the "TENANT").

PARTICULARS OF RENTED PREMISES (Section 6, Punjab Rented Premises Act, 2009):
Property Type: [Residential House / Portion / Apartment / Commercial Shop / Office]
Address: [House / Shop / Floor No., Street, Block, Housing Society / Locality, Lahore]
Purpose of Tenancy: Strictly [Residential / Commercial — specify exact business if commercial].

NOW THIS TENANCY AGREEMENT WITNESSETH AS FOLLOWS:

1. PERIOD OF TENANCY
The tenancy shall be for a fixed period of [Duration, e.g., 11 Months / 1 Year], commencing on [Start Date] and expiring on [End Date]. Renewal beyond the expiry date shall require a fresh written tenancy agreement mutually agreed between the Parties.

2. MONTHLY RENT AND MODE OF PAYMENT
2.1 The monthly rent is fixed at PKR [Monthly Rent in Figures] (Rupees [Monthly Rent in Words] only), payable in advance on or before the [Due Day, e.g., 5th] day of each calendar month into the Landlord's bank account ([Bank Name, Account Title & Account/IBAN No.]) or against a signed written receipt.
2.2 In the event of renewal by mutual written agreement, the monthly rent shall increase by [Increment Percentage, e.g., 10%] per annum.

3. REFUNDABLE SECURITY DEPOSIT
The Tenant has deposited with the Landlord a refundable security deposit of PKR [Security Amount] (equivalent to [Months, e.g., 2 Months] rent). This deposit shall be refunded to the Tenant at the time of handing over vacant, undamaged physical possession of the Premises, after deducting any unpaid rent, utility arrears, or documented repair costs for damage beyond normal wear and tear.

4. UTILITIES, MAINTENANCE AND REPAIRS
4.1 The Tenant shall regularly pay all electricity (LESCO), Sui Gas (SNGPL), water/WASA, internet, and society maintenance charges during the tenancy period and provide paid bill copies to the Landlord upon request.
4.2 Minor day-to-day maintenance shall be the Tenant's responsibility; major structural repairs not caused by the Tenant's negligence shall be undertaken by the Landlord.
4.3 The Tenant shall not carry out any structural alteration, demolition, or permanent modification to the Premises without the Landlord's prior written consent.

5. PROHIBITION OF SUBLETTING AND UNLAWFUL USE
The Tenant shall not sublet, assign, or part with possession of the Premises or any portion thereof to any third party. The Premises shall not be used for any illegal, immoral, hazardous, or nuisance-causing activity, nor for any purpose other than stated above.

6. TERMINATION AND EVICTION
6.1 Either Party may terminate this tenancy prior to expiry by serving [Notice Period, e.g., 1 Month / 2 Months] prior written notice.
6.2 Default in payment of rent for [Days, e.g., 30 Days] after the due date, unauthorized subletting, material damage, or violation of any covenant herein shall entitle the Landlord to immediately terminate the tenancy and seek eviction before the Special Judge (Rent) under the Punjab Rented Premises Act, 2009.

7. POLICE VERIFICATION AND RENT REGISTRAR REGISTRATION
The Tenant shall provide attested CNIC copies and particulars of all occupants for mandatory Police Verification (Punjab Information of Temporary Residents Act, 2015). Both Parties shall present this Agreement before the Rent Registrar for statutory registration under Section 5 of the Punjab Rented Premises Act, 2009.

8. PEACEFUL HANDOVER UPON EXPIRY
Upon expiry or earlier termination of this Agreement, the Tenant shall vacate and deliver peaceful possession of the Premises in good tenantable condition with all keys, fittings, and fixtures intact.

IN WITNESS WHEREOF, the Landlord and Tenant have executed this Tenancy Agreement on the date first written above.

LANDLORD:
Signature & Thumb Impression: _________________________
Name: [Landlord Full Name] | CNIC No.: [Landlord CNIC No.]

TENANT:
Signature & Thumb Impression: _________________________
Name: [Tenant Full Name] | CNIC No.: [Tenant CNIC No.]

WITNESSES:
1. Name: [Witness 1 Name] | S/o [Father Name] | CNIC No.: [CNIC No.] | Signature: ___________________
2. Name: [Witness 2 Name] | S/o [Father Name] | CNIC No.: [CNIC No.] | Signature: ___________________`,
    },
    ur: {
      title: "کرایہ نامہ رہائشی و کمرشل جائیداد",
      subtitle: "پنجاب رینٹڈ پریمسز ایکٹ 2009 کے تقاضوں کے مطابق مکمل کرایہ نامہ",
      governingLaw: "پنجاب رینٹڈ پریمسز ایکٹ 2009 (دفعہ 5، 6 اور 7)",
      summary:
        "ماہانہ کرایہ، سکیورٹی ڈپازٹ، سالانہ اضافہ، بجلی و گیس بل، ذیلی کرایہ داری پر پابندی، پولیس ویریفکیشن اور رینٹ رجسٹرار اندراج کا جامع اردو کرایہ نامہ۔",
      content: `کرایہ نامہ رہائشی / کمرشل جائیداد
(زیر پنجاب رینٹڈ پریمسز ایکٹ 2009)

یہ کرایہ نامہ بمقام [شہر، مثلاً لاہور] بتاریخ [تاریخ] درج ذیل فریقین کے مابین تحریر و طے پایا:

فریق اول (مالک مکان / مالک جائیداد):
[مالک کا مکمل نام] ولد / زوجہ [والد / شوہر کا نام]، شناختی کارڈ نمبر [شناختی کارڈ نمبر]، ساکن [مالک کا مکمل پتہ]۔

فریق دوم (کرایہ دار):
[کرایہ دار کا مکمل نام] ولد / زوجہ [والد / شوہر کا نام]، شناختی کارڈ نمبر [شناختی کارڈ نمبر]، مستقل پتہ [کرایہ دار کا مستقل پتہ]۔

تفصیل کرایہ شدہ جائیداد (بمطابق دفعہ 6 پنجاب رینٹڈ پریمسز ایکٹ 2009):
نوعیت جائیداد: [مکان / پورشن / فلیٹ / دکان / دفتر]
مکمل پتہ: [مکان یا دکان نمبر، گلی، بلاک، سوسائٹی / محلہ، لاہور]
مقصد استعمال: صرف اور صرف [رہائشی استعمال / کمرشل کاروبار کی نوعیت]۔

فریقین کے مابین درج ذیل شرائط پر کرایہ نامہ طے پایا ہے:

1. مدت کرایہ داری:
اس کرایہ نامے کی مدت [مدت، مثلاً 11 ماہ / 1 سال] مقرر کی جاتی ہے جو بتاریخ [آغاز کی تاریخ] سے شروع ہو کر بتاریخ [اختتام کی تاریخ] کو ختم ہوگی۔ مدت ختم ہونے کے بعد تجدید صرف باہمی تحریری معاہدے سے ہو سکے گی۔

2. ماہانہ کرایہ اور طریقہ ادائیگی:
ماہانہ کرایہ مبلغ [ماہانہ کرایہ ہندسوں میں] روپے (مبلغ [کرایہ الفاظ میں] روپے) مقرر کیا گیا ہے جو کرایہ دار ہر انگریزی ماہ کی [تاریخ، مثلاً 5] تاریخ تک پیشگی بذریعہ [بینک اکاؤنٹ نمبر] یا تحریری رسید کے عوض ادا کرنے کا پابند ہوگا۔ باہمی رضامندی سے تجدید کی صورت میں سالانہ [فیصد، مثلاً 10 فیصد] کرایہ میں اضافہ ہوگا۔

3. قابلِ واپسی سکیورٹی ڈپازٹ:
کرایہ دار نے بطور ضمانت (سکیورٹی) مبلغ [سکیورٹی کی رقم] روپے مالک مکان کے پاس جمع کروا دیے ہیں، جو کرایہ نامہ ختم ہونے اور جائیداد کا خالی، درست حالت میں قبضہ واپس دینے پر (بقایا کرایہ، بل اور کسی توڑ پھوڑ کا خرچہ منہا کرنے کے بعد) واپس کر دیے جائیں گے۔

4. یوٹیلیٹی بلز اور مرمت:
مدت کرایہ داری کے دوران بجلی، سوئی گیس، پانی (واسا)، انٹرنیٹ اور سوسائٹی مینٹیننس کے تمام بل کرایہ دار بروقت ادا کرے گا اور ادا شدہ بلوں کی نقول مالک مکان کو فراہم کرے گا۔ کرایہ دار مالک کی تحریری اجازت کے بغیر عمارت میں کوئی توڑ پھوڑ یا مستقل تبدیلی نہیں کرے گا۔

5. ذیلی کرایہ داری (Subletting) اور غیر قانونی استعمال پر پابندی:
کرایہ دار جائیداد مذکورہ یا اس کا کوئی حصہ کسی تیسرے شخص کو مزید کرایہ پر دینے (Sublet) یا قبضہ منتقل کرنے کا ہرگز مجاز نہ ہوگا، اور نہ ہی جائیداد کو کسی غیر قانونی، غیر اخلاقی یا نقص امن کے کام کے لیے استعمال کرے گا۔

6. کرایہ نامے کی تنسیخ اور بیدخلی:
کوئی بھی فریق [مدت، مثلاً 1 ماہ] قبل تحریری نوٹس دے کر کرایہ نامہ ختم کر سکتا ہے۔ کرایہ کی ادائیگی میں [مدت، مثلاً 30 یوم] کی تاخیر یا کسی بھی شرط کی خلاف ورزی کی صورت میں مالک مکان کو پنجاب رینٹڈ پریمسز ایکٹ 2009 کے تحت اسپیشل جج (رینٹ) کی عدالت سے فوری بیدخلی کروانے کا مکمل قانونی حق حاصل ہوگا۔

7. پولیس ویریفکیشن اور رینٹ رجسٹرار کے پاس اندراج:
کرایہ دار قانونِ کرایہ داری و عارضی رہائشی ایکٹ 2015 کے تحت اپنے اور دیگر مکینوں کے شناختی کارڈ کی نقول برائے پولیس ویریفکیشن فراہم کرے گا، اور فریقین اس کرایہ نامہ کو دفعہ 5 کے تحت رینٹ رجسٹرار سے تصدیق و رجسٹر کروائیں گے۔

8. مدت کے اختتام پر قبضہ کی واپسی:
مدت ختم یا منسوخ ہونے پر کرایہ دار جائیداد مذکورہ بمعہ تمام چابیاں، فٹنگز اور سامان درست حالت میں مالک مکان کے حوالے کرنے کا پابند ہوگا۔

فریقین نے گواہان کی موجودگی میں بقائمی ہوش و حواس اس کرایہ نامہ پر دستخط و انگوٹھے ثبت کر دیے ہیں۔

دستخط و نشان انگوٹھا فریق اول (مالک مکان): ________________________
نام: [مالک کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر]

دستخط و نشان انگوٹھا فریق دوم (کرایہ دار): ________________________
نام: [کرایہ دار کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر]

گواہ شد:
1. نام گواہ اول: [گواہ اول کا نام] | ولد: [ولدیت] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________
2. نام گواہ دوم: [گواہ دوم کا نام] | ولد: [ولدیت] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________`,
    },
  },

  // ===========================================================================
  // 7. SPECIAL POWER OF ATTORNEY (MUKHTAR NAMA KHAS)
  // ===========================================================================
  {
    id: "special-power-of-attorney",
    slug: "special-power-of-attorney-mukhtar-nama-khas",
    fileStem: "Special-Power-of-Attorney-Mukhtar-Nama-Khas",
    category: "property",
    code: "PROP-03",
    keywords: [
      "power of attorney",
      "special power of attorney",
      "mukhtar nama khas",
      "overseas pakistani",
      "embassy",
      "مختار نامہ",
      "مختار نامہ خاص",
      "اوورسیز پاکستانی",
    ],
    en: {
      title: "Special Power of Attorney (Mukhtar Nama Khas)",
      subtitle: "Limited Specific-Purpose Authorization for Local & Overseas Pakistanis",
      governingLaw: "Powers-of-Attorney Act, 1882 & Registration Act, 1908 (Pakistan)",
      summary:
        "Grants narrowly tailored, revocable authority to an attorney for managing a specific property matter, housing society transfer, or court proceeding.",
      content: `SPECIAL POWER OF ATTORNEY (MUKHTAR NAMA KHAS)

KNOW ALL MEN BY THESE PRESENTS that I, [Executant / Principal Full Name], son/daughter/wife of [Father/Husband Name], holding CNIC / NICOP No. [CNIC / NICOP No.] and Passport No. [Passport No. (if overseas)], presently residing at [Current Complete Address in Pakistan or Abroad] (hereinafter referred to as the "PRINCIPAL"), being of sound mind and acting of my own free will, do hereby nominate, constitute, and appoint:

[Attorney Full Name], son/daughter/wife of [Father/Husband Name], holding CNIC No. [Attorney CNIC No.], resident of [Attorney Complete Address in Lahore / Pakistan] (hereinafter referred to as my lawful "SPECIAL ATTORNEY"),

strictly for the specific property / legal matter described below:

PARTICULARS OF SPECIFIC SUBJECT MATTER / PROPERTY:
[Describe exact Property Plot/House/Khasra No., Housing Society, Area, City — OR specify exact Court Case Title, Case No., Court Name] (the "Subject Matter").

AND I HEREBY AUTHORIZE my said Special Attorney to do and execute the following specific acts, deeds, and things in my name and on my behalf, strictly confined to the Subject Matter:

1. REPRESENTATION BEFORE AUTHORITIES
To appear and represent me before the concerned Housing Society, Lahore Development Authority (LDA), Defense Housing Authority (DHA), Revenue Authorities (PLRA / Arazi Record Center), Sub-Registrar, Cantonment Board, Municipal authorities, or utility departments strictly in relation to the Subject Matter.

2. EXECUTION OF DOCUMENTS AND APPLICATIONS
To prepare, sign, verify, submit, and follow up applications, affidavits, No Demand Certificate (NDC) requests, site plan approvals, utility connection applications, and statutory declarations necessary for the Subject Matter.

3. COURT REPRESENTATION (IF APPLICABLE)
To institute, prosecute, defend, sign plaints, written statements, replies, applications, engage and instruct duly enrolled Advocates (Vakalatnama), produce evidence, and pursue judicial proceedings strictly concerning the Subject Matter before Civil, Revenue, Family, Sessions, or High Courts in Pakistan.

4. SPECIFIC LIMITATION ON SALE / TRANSFER / COMPROMISE
[CHOOSE ONE OPTION CAREFULLY AND DELETE THE OTHER BEFORE SIGNING:]
- Option A (Management & Litigation Only — NO Power to Sell): My Special Attorney shall NOT have any authority to sell, gift, mortgage, transfer title, or compromise ownership of the Said Property without my separate fresh written authorization.
- Option B (Specific Sale / Transfer Power): My Special Attorney is specifically authorized to execute transfer/sale documents strictly in favor of [Designated Buyer Name & CNIC, OR at market value with sale proceeds deposited directly into Principal's Bank Account No. ___].

5. NON-DELEGATION AND REVOCABILITY
This Special Power of Attorney is strictly personal to the named Attorney, who shall have no right to appoint any sub-attorney. This Power of Attorney is granted without consideration and remains revocable by me at any time through a written Deed of Revocation.

6. RATIFICATION
I hereby undertake to ratify and confirm all lawful acts, deeds, and things validly done by my Special Attorney strictly within the scope of this instrument.

NOTE FOR OVERSEAS PAKISTANIS: If executed outside Pakistan, sign before the Embassy / Consulate General of Pakistan, followed by MOFA attestation and statutory stamping/registration in Pakistan.

IN WITNESS WHEREOF, I have executed this Special Power of Attorney on this [Date] at [City & Country] in the presence of two witnesses.

PRINCIPAL / EXECUTANT:
Signature & Thumb Impression: _________________________
Name: [Principal Full Name] | CNIC / NICOP No.: [CNIC / NICOP No.]

ACCEPTED BY SPECIAL ATTORNEY:
Signature & Thumb Impression: _________________________
Name: [Attorney Full Name] | CNIC No.: [Attorney CNIC No.]

WITNESSES:
1. Name: [Witness 1 Name] | CNIC / Passport No.: [ID No.] | Signature: ___________________
2. Name: [Witness 2 Name] | CNIC / Passport No.: [ID No.] | Signature: ___________________`,
    },
    ur: {
      title: "مختار نامہ خاص (اوورسیز و مقامی)",
      subtitle: "مخصوص جائیداد یا عدالتی مقدمے کی پیروی کے لیے محدود اختیار نامہ",
      governingLaw: "پاور آف اٹارنی ایکٹ 1882 اور رجسٹریشن ایکٹ 1908 (پاکستان)",
      summary:
        "پاکستان یا بیرون ملک مقیم افراد کے لیے مخصوص جائیداد کے انتظام، سرکاری محکموں یا عدالتی مقدمے کی پیروی کا مستند و قابلِ تنسیخ اردو مختار نامہ خاص۔",
      content: `مختار نامہ خاص (SPECIAL POWER OF ATTORNEY)

منکہ [مختار دہندہ کا مکمل نام] ولد / زوجہ [والد / شوہر کا نام]، شناختی کارڈ / نائیکوپ نمبر [شناختی کارڈ / نائیکوپ نمبر]، پاسپورٹ نمبر [پاسپورٹ نمبر اگر بیرون ملک ہوں]، حال مقیم [موجودہ مکمل پتہ، پاکستان یا بیرون ملک]۔

بقائمی ہوش و حواس بلا جبر و اکراہ تحریر کرتا/کرتی ہوں کہ چونکہ میں بوجہ مصروفیت / بیرون ملک رہائش ذاتی طور پر حاضر ہو کر اپنے درج ذیل مخصوص معاملے / جائیداد کی دیکھ بھال اور پیروی کرنے سے قاصر ہوں، لہٰذا میں بذریعہ ہٰذا مسمی/مسمات [مختار کار کا مکمل نام] ولد / زوجہ [والد / شوہر کا نام]، شناختی کارڈ نمبر [مختار کار کا شناختی کارڈ نمبر]، ساکن [مختار کار کا مکمل پتہ، لاہور / پاکستان] کو اپنا قانونی "مختار کار خاص" مقرر کرتا/کرتی ہوں۔

تفصیل مخصوص جائیداد / معاملہ:
[پلاٹ / مکان / خسرہ نمبر، سوسائٹی، رقبہ اور شہر کی مکمل تفصیل — یا عدالتی مقدمے کا عنوان، نمبر اور عدالت کا نام]۔

میرے مذکورہ مختار کار خاص کو صرف اور صرف درج بالا مخصوص معاملے کی حد تک درج ذیل اختیارات حاصل ہوں گے:

1. سرکاری و سوسائٹی اداروں میں نمائندگی:
مذکورہ جائیداد کے سلسلے میں متعلقہ ہاؤسنگ سوسائٹی، ایل ڈی اے (LDA)، ڈی ایچ اے (DHA)، محکمہ مال / اراضی ریکارڈ سنٹر (PLRA)، سب رجسٹرار، کنٹونمنٹ بورڈ اور یوٹیلیٹی محکموں میں میری جانب سے پیش ہونا، درخواستیں دائر کرنا اور پیروی کرنا۔

2. کاغذات کی تیاری و دستخط:
مذکورہ مخصوص معاملے کے لیے ضروری درخواستوں، بیان حلفی، این ڈی سی (NDC)، نقشہ منظوری اور دیگر سرکاری فارمز پر میری طرف سے دستخط کرنا اور نقول حاصل کرنا۔

3. عدالتی پیروی (اگر لاگو ہو):
مذکورہ معاملے سے متعلق کسی بھی دیوانی، مال، فیملی، سیشن یا ہائی کورٹ میں دعویٰ، جواب دعویٰ یا درخواست دائر کرنا، وکیل مقرر کرنا (وکالت نامہ پر دستخط کرنا)، شہادت پیش کرنا اور مقدمے کی پیروی کرنا۔

4. فروخت یا انتقال سے متعلق واضح حد بندی:
[دستخط سے قبل صرف ایک آپشن رکھیں اور دوسرا حذف کر دیں:]
- آپشن الف (صرف انتظام و پیروی — فروخت کا اختیار نہیں): میرے مختار کار خاص کو جائیداد مذکورہ فروخت کرنے، ہبہ کرنے، رہن رکھنے یا ملکیت منتقل کرنے کا ہرگز کوئی اختیار حاصل نہ ہوگا۔
- آپشن ب (مخصوص انتقال کا اختیار): میرے مختار کار خاص کو اختیار ہے کہ وہ صرف [خریدار کا نام و شناختی کارڈ نمبر] کے حق میں قانون کے مطابق انتقال / رجسٹری مکمل کروائے اور رقم براہ راست میرے بینک اکاؤنٹ نمبر [اکاؤنٹ نمبر] میں جمع کروائی جائے۔

5. مزید منتقلی کی ممانعت اور حقِ تنسیخ:
مختار کار خاص کو آگے کسی اور کو ذیلی مختار (Sub-Attorney) مقرر کرنے کا اختیار نہ ہوگا۔ یہ مختار نامہ بلا عوض ہے اور مجھے ہر وقت تحریری منسوخی نامہ (Revocation Deed) کے ذریعے اسے منسوخ کرنے کا مکمل حق حاصل رہے گا۔

6. توثیق:
مختار کار خاص کی جانب سے اس مختار نامہ خاص کے دائرہ اختیار میں کیے گئے تمام قانونی اقدامات میرے ذاتی اقدامات تصور ہوں گے۔

نوٹ برائے اوورسیز پاکستانیز: بیرون ملک تحریر کرنے کی صورت میں پاکستانی سفارتخانے / قونصل خانے سے تصدیق، اس کے بعد پاکستان میں وزارت خارجہ (MOFA) سے تصدیق اور متعلقہ سب رجسٹرار سے اسٹامپنگ/رجسٹریشن لازمی ہے۔

تحریر بتاریخ [تاریخ] بمقام [شہر و ملک] روبرو گواہان تحریر کر دیا گیا تاکہ سند رہے۔

دستخط و نشان انگوٹھا مختار دہندہ: ________________________
نام: [مختار دہندہ کا نام] | شناختی کارڈ / نائیکوپ نمبر: [شناختی کارڈ نمبر]

قبولیت و دستخط مختار کار خاص: ________________________
نام: [مختار کار کا نام] | شناختی کارڈ نمبر: [مختار کار کا شناختی کارڈ نمبر]

گواہ شد:
1. نام گواہ اول: [گواہ اول کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________
2. نام گواہ دوم: [گواہ دوم کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________`,
    },
  },

  // ===========================================================================
  // 8. GIFT DEED (HIBA NAMA)
  // ===========================================================================
  {
    id: "gift-deed-hiba-nama",
    slug: "gift-deed-hiba-nama",
    fileStem: "Gift-Deed-Hiba-Nama-Pakistan",
    category: "property",
    code: "PROP-04",
    keywords: [
      "gift deed",
      "hiba nama",
      "tamleek",
      "property gift",
      "donor",
      "donee",
      "ہبہ نامہ",
      "تملیک نامہ",
      "جائیداد کا ہبہ",
    ],
    en: {
      title: "Gift Deed (Hiba Nama)",
      subtitle: "Voluntary Declaration of Gift (Offer, Acceptance & Delivery of Possession)",
      governingLaw: "Muslim Personal Law & Transfer of Property Act, 1882 (Pakistan)",
      summary:
        "Legally sound Gift Deed fulfilling all three essential ingredients of valid Hiba under Pakistani law: Offer (Ijab), Acceptance (Qubool), and Delivery of Possession (Qabza).",
      content: `DEED OF GIFT (HIBA NAMA)

THIS DEED OF GIFT (HIBA NAMA) is made and executed at [City, e.g., Lahore] on this [Date]:

BETWEEN

[Donor Full Name], son/daughter/wife of [Father/Husband Name], holding CNIC No. [Donor CNIC No.], resident of [Donor Complete Address] (hereinafter referred to as the "DONOR");

AND

[Donee Full Name], son/daughter/wife of [Father/Husband Name], holding CNIC No. [Donee CNIC No.], relationship with Donor: [Relationship, e.g., Son / Daughter / Spouse], resident of [Donee Complete Address] (hereinafter referred to as the "DONEE").

WHEREAS the Donor is the sole, absolute, and lawful owner in peaceful physical possession of the immovable property described below, free from all encumbrances, mortgages, charges, or litigation:

DESCRIPTION OF GIFTED PROPERTY:
[House / Plot / Agricultural Land], Plot / Khasra / Khewat No. [Plot / Khasra No.], measuring [Area, e.g., 10 Marla], situated at [Complete Locality / Housing Society / Mouza, Tehsil & District Lahore], acquired vide [Title Deed / Registry / Mutation No. & Date], bounded as:
North: [Boundary] | South: [Boundary] | East: [Boundary] | West: [Boundary] (hereinafter called the "Gifted Property").

NOW THIS DEED OF GIFT WITNESSETH AS FOLLOWS:

1. NATURAL LOVE, AFFECTION AND VOLUNTARY OFFER (IJAB)
Out of natural love and affection for the Donee, without any monetary consideration, coercion, undue influence, or pressure from any quarter, and while in full possession of sound mind and health, the Donor hereby voluntarily, irrevocably, and unconditionally gifts, transfers, and conveys the Gifted Property together with all rights, easements, structures, and appurtenances unto the Donee (Ijab).

2. ACCEPTANCE OF GIFT (QUBOOL)
The Donee hereby gratefully accepts the gift of the Gifted Property unconditionally and wholeheartedly in the presence of the attesting witnesses (Qubool).

3. DELIVERY OF PHYSICAL POSSESSION (QABZA)
In fulfillment of the essential legal requirement of a complete and valid Hiba, the Donor has on this very day divested themselves of all ownership and control and delivered actual, peaceful physical and proprietary possession of the Gifted Property together with all original title documents to the Donee, who has taken over complete possession thereof (Qabza).

4. ABSOLUTE OWNERSHIP OF DONEE
From the date of execution hereof, the Donee shall be the sole and absolute owner of the Gifted Property with full legal authority to hold, enjoy, mutate/transfer in revenue and housing society records, lease, construct upon, or dispose of the same without any claim or interference from the Donor or any other legal heir of the Donor.

5. DECLARATION OF FREE WILL AND CLEAR TITLE
The Donor solemnly affirms that the Gifted Property is free from all debts, bank liens, court attachments, or adverse claims, and undertakes to sign any mutation, transfer deed, or registration form before the Sub-Registrar, Revenue Officer, or Housing Society to record the Donee's name as absolute owner.

6. VALUATION FOR STAMP DUTY PURPOSES ONLY
Solely for the assessment of statutory stamp duty and registration fees, the market / DC valuation of the Gifted Property is declared as PKR [Assessed Valuation Amount].

IN WITNESS WHEREOF, the Donor and Donee have affixed their signatures and thumb impressions to this Deed of Gift on the date first written above in the presence of two witnesses.

DONOR (WAHIB):
Signature & Thumb Impression: _________________________
Name: [Donor Full Name] | CNIC No.: [Donor CNIC No.]

DONEE (MAUHOOB LAHU):
Signature & Thumb Impression: _________________________
Name: [Donee Full Name] | CNIC No.: [Donee CNIC No.]

WITNESSES:
1. Name: [Witness 1 Name] | S/o [Father Name] | CNIC No.: [CNIC No.] | Signature: ___________________
2. Name: [Witness 2 Name] | S/o [Father Name] | CNIC No.: [CNIC No.] | Signature: ___________________`,
    },
    ur: {
      title: "ہبہ نامہ جائیداد (بلا عوض انتقالِ ملکیت)",
      subtitle: "ایجاب، قبول اور حوالگی قبضہ کی تینوں شرعی و قانونی شرائط کے مطابق ہبہ نامہ",
      governingLaw: "مسلم پرسنل لاء اور ٹرانسفر آف پراپرٹی ایکٹ 1882 (پاکستان)",
      summary:
        "بلا عوض محبت و شفقت کی بنا پر جائیداد ہبہ کرنے کا مکمل شرعی و قانونی اردو مسودہ جس میں ایجاب، قبول، قبضہ اور گواہان کے مکمل اندراجات شامل ہیں۔",
      content: `ہبہ نامہ جائیداد (GIFT DEED)

منکہ [ہبہ کنندہ / واہب کا نام] ولد / زوجہ [والد / شوہر کا نام]، شناختی کارڈ نمبر [شناختی کارڈ نمبر]، ساکن [ہبہ کنندہ کا مکمل پتہ] (جسے بعد ازاں "واہب / فریق اول" کہا جائے گا)۔

بحق

[موصوف الیہ / موہوب لہ کا نام] ولد / زوجہ [والد / شوہر کا نام]، رشتہ [رشتہ، مثلاً بیٹا / بیٹی / اہلیہ]، شناختی کارڈ نمبر [شناختی کارڈ نمبر]، ساکن [مکمل پتہ] (جسے بعد ازاں "موہوب لہ / فریق دوم" کہا جائے گا)۔

تفصیل جائیداد موہوبہ:
ایک قطعہ [مکان / پلاٹ / زرعی اراضی]، پلاٹ / خسرہ / کھیوٹ نمبر [پلاٹ یا خسرہ نمبر]، رقبہ تعدادی [رقبہ]، واقع [سوسائٹی / موضع / محلہ، تحصیل و ضلع لاہور]، بمطابق [رجسٹری / انتقال / الاٹمنٹ لیٹر نمبر و تاریخ]، حدود اربعہ:
شمال: [حد] | جنوب: [حد] | مشرق: [حد] | مغرب: [حد]۔

بقائمی ہوش و حواس، صحتِ عقل و بدن اور بلا کسی جبر و اکراہ تحریر کیا جاتا ہے کہ:

1. بلا عوض محبت اور ایجابِ ہبہ:
منکہ واہب مذکورہ جائیداد کا تنہا قانونی مالک و قابض ہوں، اور یہ جائیداد ہر قسم کے بار، قرض، رہن اور تنازعہ سے مکمل طور پر پاک ہے۔ میں اپنے رشتے، فطری محبت اور شفقت کی بنا پر بلا کسی مالی عوضانہ کے اپنی آزاد مرضی سے مذکورہ جائیداد مع جملہ حقوق و تعمیرات مسمی/مسمات [موہوب لہ کا نام] کے حق میں مستقل اور غیر مشروط طور پر ہبہ (ایجاب) کرتا/کرتی ہوں۔

2. قبولیتِ ہبہ (قبول):
فریق دوم (موہوب لہ) نے روبرو گواہان اس ہبہ کو بخوشی اور غیر مشروط طور پر قبول کر لیا ہے۔

3. حوالگی قبضہ (تکمیلِ ہبہ):
تکمیلِ ہبہ کی تمام شرعی اور قانونی شرائط کو پورا کرتے ہوئے منکہ واہب نے آج ہی کے روز جائیداد موہوبہ سے اپنا مالکانہ تعلق اور قبضہ ختم کر کے اس کا مکمل، حقیقی اور پرامن قبضہ بمعہ تمام اصل ملکیتی کاغذات موہوب لہ کے حوالے کر دیا ہے، اور موہوب لہ نے بطور مالک مکمل قبضہ حاصل کر لیا ہے۔

4. موہوب لہ کے مکمل مالکانہ حقوق:
آج کی تاریخ سے موہوب لہ جائیداد موہوبہ کا واحد اور کامل مالک و قابض ہے، اور اسے مکمل حق حاصل ہے کہ وہ محکمہ مال، سب رجسٹرار یا متعلقہ ہاؤسنگ سوسائٹی کے ریکارڈ میں جائیداد اپنے نام منتقل کروائے اور بطور مالک ہر طرح کا تصرف کرے۔ آئندہ میرا یا میرے کسی دوسرے وارث کا اس جائیداد سے کوئی واسطہ یا دعویٰ نہ ہوگا۔

5. سرکاری مالیت برائے اسٹامپ ڈیوٹی:
محض سرکاری اسٹامپ ڈیوٹی اور رجسٹریشن فیس کی ادائیگی کے لیے جائیداد موہوبہ کی ڈی سی / مارکیٹ مالیت مبلغ [مالیت روپے میں] روپے ظاہر کی جاتی ہے۔

لہٰذا یہ ہبہ نامہ بتاریخ [تاریخ] بمقام [شہر، مثلاً لاہور] روبرو گواہان تحریر کر دیا گیا ہے تاکہ سند رہے اور بوقت ضرورت کام آئے۔

دستخط و نشان انگوٹھا واہب (ہبہ کنندہ): ________________________
نام: [واہب کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر]

دستخط و نشان انگوٹھا موہوب لہ (ہبہ قبول کنندہ): ________________________
نام: [موہوب لہ کا نام] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر]

گواہ شد:
1. نام گواہ اول: [گواہ اول کا نام] | ولد: [ولدیت] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________
2. نام گواہ دوم: [گواہ دوم کا نام] | ولد: [ولدیت] | شناختی کارڈ نمبر: [شناختی کارڈ نمبر] | دستخط: _______________`,
    },
  },
];

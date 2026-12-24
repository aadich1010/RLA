/**
 * Legal Team & Advocates Directory for Rehmat Law Associates (/about).
 *
 * Easy Data Management:
 * - Update names, designations, credentials, contact info, or bios below anytime.
 * - To add a portrait photo for a member without one, place the image in
 *   `public/images/team/` and set `photo: "/images/team/filename.jpg"`.
 */
export interface TeamMember {
  id: string;
  name: string;
  designation: string;
  tier: "leadership" | "counsel";
  photo?: string;
  photoWidth?: number;
  photoHeight?: number;
  photoPosition?: string;
  initials: string;
  education?: string;
  experience?: string;
  phone?: string;
  email?: string;
  focusAreas: string[];
  bio: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  // ---------------------------------------------------------------------------
  // TIER 1: PRINCIPAL PARTNERS
  // ---------------------------------------------------------------------------
  {
    id: "javaid-iqbal-qureshi",
    name: "Muhammad Javed Iqbal Qureshi",
    designation: "Senior Partner • Advocate",
    tier: "leadership",
    photo: "/images/team/javaid-iqbal-qureshi.jpg",
    photoWidth: 1064,
    photoHeight: 1280,
    photoPosition: "50% 15%",
    initials: "JQ",
    education: "LLM",
    experience: "26 Years",
    phone: "0300-4580897",
    email: "javediqbalm591@gmail.com",
    focusAreas: [
      "Constitutional & Writs",
      "Appellate Advocacy",
      "Civil & Property Litigation",
    ],
    bio: "Professional lawyer leading litigation and advisory strategy at Rehmat Law Associates with 26 years of distinguished legal standing across Lahore's superior and district judicial forums.",
  },
  {
    id: "shahid-iqbal-qureshi",
    name: "Muhammad Shahid Iqbal Qureshi",
    designation: "Managing Partner • Advocate",
    tier: "leadership",
    photo: "/images/team/shahid-iqbal-qureshi.jpg",
    photoWidth: 1105,
    photoHeight: 1424,
    photoPosition: "50% 15%",
    initials: "SQ",
    education: "Law Graduate (LLB)",
    experience: "23 Years",
    phone: "0321-4354622",
    email: "shahidiqbaladvocate4131@gmail.com",
    focusAreas: [
      "Corporate & Commercial",
      "Criminal Defense & Bail",
      "Regulatory Advisory",
    ],
    bio: "Directs client strategy across commercial disputes, defense representation, and regulatory engagements with 23 years of dedicated professional advocacy and responsive counsel.",
  },

  // ---------------------------------------------------------------------------
  // TIER 2: ADVOCATES, ASSOCIATE COUNSEL & CHAMBERS STAFF
  // ---------------------------------------------------------------------------
  {
    id: "zahid-iqbal-qureshi",
    name: "Zahid Iqbal Qureshi",
    designation: "Advocate",
    tier: "counsel",
    initials: "ZQ",
    education: "Law Graduate (LLB)",
    focusAreas: ["Civil Litigation", "Property Disputes", "Legal Counsel"],
    bio: "Senior counsel at Rehmat Law Associates supporting courtroom advocacy, case strategy, and comprehensive legal representation in civil and commercial matters.",
  },
  {
    id: "saba-shahid-qureshi",
    name: "Saba Shahid",
    designation: "Advocate",
    tier: "counsel",
    initials: "SS",
    education: "Law Graduate (LLB)",
    experience: "6–8 Months (Civil Matters)",
    phone: "0332-44171379",
    email: "sabashahid264@gmail.com",
    focusAreas: ["Civil Matters", "Family & Guardian Law", "Legal Drafting"],
    bio: "Handles civil proceedings, family and guardianship matters, and corporate legal documentation with discretion, clarity, and meticulous drafting.",
  },
  {
    id: "malik-shahzaib-asghar",
    name: "Malik Shahzaib Asghar",
    designation: "Advocate",
    tier: "counsel",
    initials: "MS",
    education: "Law Graduate (LLB)",
    focusAreas: ["Civil & Commercial Law", "Litigation", "Legal Research"],
    bio: "Advocate at Rehmat Law Associates supporting civil and commercial litigation, legal drafting, and client representation before Lahore judicial forums.",
  },
  {
    id: "waseem-qureshi",
    name: "Muhammad Waseem",
    designation: "Advocate",
    tier: "counsel",
    photo: "/images/team/waseem-qureshi.jpg",
    photoWidth: 864,
    photoHeight: 1152,
    photoPosition: "50% 15%",
    initials: "MW",
    education: "Law Graduate (LLB)",
    experience: "2 Years",
    phone: "0306-2674550",
    email: "wqureshi901@gmail.com",
    focusAreas: ["Civil & Property Law", "Taxation & Customs", "Regulatory Filings"],
    bio: "Advises businesses and individual clients on civil disputes, property documentation, and tax and regulatory representation across Lahore forums.",
  },
  {
    id: "adnan-hameed",
    name: "Adnan Hameed",
    designation: "Advocate",
    tier: "counsel",
    photo: "/images/team/adnan-hameed.jpg",
    photoWidth: 864,
    photoHeight: 1152,
    photoPosition: "50% 15%",
    initials: "AH",
    education: "Law Graduate (LLB)",
    experience: "3 Years (Civil & Criminal)",
    phone: "0322-4024785",
    email: "Adnanhmd444@gmail.com",
    focusAreas: ["Civil Litigation", "Criminal Defense", "Trial Practice"],
    bio: "Advocate with 3 years of focused practice handling civil and criminal cases before district and sessions courts in Lahore.",
  },
  {
    id: "mudassar-nadeem",
    name: "Mudassar Nadeem",
    designation: "Advocate",
    tier: "counsel",
    photo: "/images/team/mudassar-nadeem.jpg",
    photoWidth: 864,
    photoHeight: 1152,
    photoPosition: "50% 15%",
    initials: "MN",
    education: "Law Graduate (LLB)",
    experience: "7 Years",
    phone: "0333-6071534",
    email: "Mudassar039@gmail.com",
    focusAreas: ["Litigation", "Civil & Criminal Law", "Case Strategy"],
    bio: "Dedicated advocate with 7 years of legal practice providing thorough case preparation, litigation representation, and statutory counsel.",
  },
  {
    id: "shabana-nasim",
    name: "Shabana Nasim",
    designation: "Advocate",
    tier: "counsel",
    photo: "/images/team/shabana-nasim.jpg",
    photoWidth: 864,
    photoHeight: 1152,
    photoPosition: "50% 15%",
    initials: "SN",
    education: "MA, Law Graduate (LLB)",
    experience: "7 Years",
    phone: "0306-4611219",
    email: "shabananasimofficial@gmail.com",
    focusAreas: ["Family & Civil Law", "Legal Research", "Client Counsel"],
    bio: "Brings 7 years of dedicated legal advocacy backed by MA and Law Graduate (LLB) credentials, representing clients with thorough research and principled counsel.",
  },
  {
    id: "muhammad-faheem",
    name: "Muhammad Faheem",
    designation: "Chambers Associate",
    tier: "counsel",
    initials: "MF",
    education: "Bachelor",
    phone: "0300-9353513",
    email: "Muhammadfaheem818@gmail.com",
    focusAreas: ["Client Coordination", "Chambers Operations", "Documentation"],
    bio: "Supports daily chambers operations, client coordination, and administrative documentation at Rehmat Law Associates.",
  },
  {
    id: "sajid-saleem",
    name: "Sajid Saleem",
    designation: "Advocate",
    tier: "counsel",
    photo: "/images/team/sajid-saleem.jpg",
    photoWidth: 864,
    photoHeight: 1152,
    photoPosition: "50% 15%",
    initials: "SS",
    education: "Law Graduate (LLB)",
    experience: "8 Years",
    phone: "0306-4003156",
    email: "sajidmaher700@gmail.com",
    focusAreas: ["Civil Litigation", "Trial Advocacy", "Legal Advisory"],
    bio: "Experienced law graduate bringing 8 years of practical courtroom advocacy, pleadings preparation, and client representation across Lahore judicial forums.",
  },
  {
    id: "khalid-waseem",
    name: "Khalid Waseem",
    designation: "Advocate",
    tier: "counsel",
    initials: "KW",
    education: "Law Graduate (LLB)",
    focusAreas: ["Civil Litigation", "Legal Drafting", "Client Advisory"],
    bio: "Advocate at Rehmat Law Associates providing courtroom advocacy, case preparation, and legal advisory services across Lahore judicial forums.",
  },
  {
    id: "sajawal-waseem",
    name: "Sajawal Ali Waseem",
    designation: "Advocate",
    tier: "counsel",
    photo: "/images/team/sajawal-waseem.jpg",
    photoWidth: 864,
    photoHeight: 1152,
    photoPosition: "50% 15%",
    initials: "SW",
    education: "Law Graduate (LLB) & LLM",
    experience: "3 Years",
    phone: "0315-6141415",
    email: "sajawalwaseem27@gmail.com",
    focusAreas: ["Constitutional & Civil Law", "Legal Research", "Appellate Drafting"],
    bio: "Law Graduate (LLB) and LLM qualified advocate with 3 years of active legal practice focused on structured drafting, statutory analysis, and courtroom advocacy.",
  },
  {
    id: "azam-javed",
    name: "Muhammad Azam Javed",
    designation: "Advocate",
    tier: "counsel",
    initials: "AJ",
    education: "Law Graduate (LLB)",
    phone: "0321-7255854",
    email: "javedazam89@gmail.com",
    focusAreas: ["Trial Advocacy", "Bail & Defense", "Case Research"],
    bio: "Provides dedicated trial representation, statutory research, and procedural management across district courts and appellate proceedings in Lahore.",
  },
  {
    id: "syed-wasif-naeem-tirmizi",
    name: "Syed Wasif Naeem Tirmizi",
    designation: "Advocate High Court",
    tier: "counsel",
    initials: "WT",
    focusAreas: ["High Court Advocacy", "Constitutional Writs", "Civil Disputes"],
    bio: "Represents clients before the Lahore High Court and subordinate forums in constitutional petitions, appellate proceedings, and complex litigation briefs.",
  },
  {
    id: "hassan-ali",
    name: "Hassan Ali",
    designation: "Senior Court Clerk",
    tier: "counsel",
    initials: "HA",
    education: "FA (Intermediate)",
    experience: "8 Years (Court Clerk)",
    phone: "0326-4549653",
    email: "alihassanhayat512@gmail.com",
    focusAreas: ["Court Filings", "Docket Management", "Hearing Coordination"],
    bio: "Seasoned court clerk with 8 years of hands-on courtroom docket coordination, cause-list tracking, and procedural filing support across Lahore courts.",
  },
];

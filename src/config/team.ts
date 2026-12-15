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
    id: "syed-wasif-naeem-tirmizi",
    name: "Syed Wasif Naeem Tirmizi",
    designation: "Advocate High Court",
    tier: "counsel",
    photo: "/images/team/syed-wasif-naeem-tirmizi.jpg",
    photoPosition: "50% 15%",
    initials: "WT",
    focusAreas: ["High Court Advocacy", "Constitutional Writs", "Civil Disputes"],
    bio: "Represents clients before the Lahore High Court and subordinate forums in constitutional petitions, appellate proceedings, and complex litigation briefs.",
  },
  {
    id: "saba-shahid-qureshi",
    name: "Miss Saba Shahid Qureshi",
    designation: "Advocate",
    tier: "counsel",
    photo: "/images/team/saba-shahid-qureshi.jpg",
    photoPosition: "50% 15%",
    initials: "SS",
    education: "LLB",
    experience: "6–8 Months (Civil Matters)",
    phone: "0332-44171379",
    email: "sabashahid264@gmail.com",
    focusAreas: ["Civil Matters", "Family & Guardian Law", "Legal Drafting"],
    bio: "Handles civil proceedings, family and guardianship matters, and corporate legal documentation with discretion, clarity, and meticulous drafting.",
  },
  {
    id: "waseem-qureshi",
    name: "Muhammad Waseem Qureshi",
    designation: "Advocate",
    tier: "counsel",
    photo: "/images/team/waseem-qureshi.jpg",
    photoPosition: "50% 15%",
    initials: "MW",
    education: "LLB",
    experience: "2 Years",
    phone: "0306-2674550",
    email: "wqureshi901@gmail.com",
    focusAreas: ["Civil & Property Law", "Taxation & Customs", "Regulatory Filings"],
    bio: "Advises businesses and individual clients on civil disputes, property documentation, and tax and regulatory representation across Lahore forums.",
  },
  {
    id: "sajid-saleem",
    name: "Sajid Saleem",
    designation: "Advocate",
    tier: "counsel",
    photo: "/images/team/sajid-saleem.jpg",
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
    id: "mudassar-nadeem",
    name: "Mudassar Nadeem",
    designation: "Advocate",
    tier: "counsel",
    photo: "/images/team/mudassar-nadeem.jpg",
    photoPosition: "50% 15%",
    initials: "MN",
    education: "LLB",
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
    photoPosition: "50% 15%",
    initials: "SN",
    education: "MA, LLB",
    experience: "7 Years",
    phone: "0306-4611219",
    email: "shabananasimofficial@gmail.com",
    focusAreas: ["Family & Civil Law", "Legal Research", "Client Counsel"],
    bio: "Brings 7 years of dedicated legal advocacy backed by MA and LLB credentials, representing clients with thorough research and principled counsel.",
  },
  {
    id: "sajawal-waseem",
    name: "Sajawal Waseem",
    designation: "Advocate",
    tier: "counsel",
    photo: "/images/team/sajawal-waseem.jpg",
    photoPosition: "50% 15%",
    initials: "SW",
    education: "LLB & LLM",
    experience: "3 Years",
    phone: "0315-6141415",
    email: "sajawalwaseem27@gmail.com",
    focusAreas: ["Constitutional & Civil Law", "Legal Research", "Appellate Drafting"],
    bio: "LLB and LLM qualified advocate with 3 years of active legal practice focused on structured drafting, statutory analysis, and courtroom advocacy.",
  },
  {
    id: "adnan-hameed",
    name: "Adnan Hameed",
    designation: "Advocate",
    tier: "counsel",
    photo: "/images/team/adnan-hameed.jpg",
    photoPosition: "50% 15%",
    initials: "AH",
    education: "LLB",
    experience: "3 Years (Civil & Criminal)",
    phone: "0322-4024785",
    email: "Adnanhmd444@gmail.com",
    focusAreas: ["Civil Litigation", "Criminal Defense", "Trial Practice"],
    bio: "Advocate with 3 years of focused practice handling civil and criminal cases before district and sessions courts in Lahore.",
  },
  {
    id: "azam-javed",
    name: "Muhammad Azam Javed",
    designation: "Advocate",
    tier: "counsel",
    initials: "AJ",
    education: "LLB",
    phone: "0321-7255854",
    email: "javedazam89@gmail.com",
    focusAreas: ["Trial Advocacy", "Bail & Defense", "Case Research"],
    bio: "Provides dedicated trial representation, statutory research, and procedural management across district courts and appellate proceedings in Lahore.",
  },
  {
    id: "zahid-iqbal-qureshi",
    name: "M. Zahid Iqbal Qureshi",
    designation: "Advocate",
    tier: "counsel",
    initials: "ZQ",
    focusAreas: ["Civil Litigation", "Property Disputes", "Legal Counsel"],
    bio: "Senior counsel at Rehmat Law Associates supporting courtroom advocacy, case strategy, and comprehensive legal representation in civil and commercial matters.",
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
];

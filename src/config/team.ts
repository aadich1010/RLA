/**
 * Legal Team & Advocates Directory for Rehmat Law Associates (/about).
 *
 * Easy Data Management:
 * - Update names, designations, practice focus areas, or bios below anytime.
 * - To add a portrait photo for a member without one, place the image in
 *   `public/images/team/` and set `photo: "/images/team/filename.jpg"`.
 *   Members with photos automatically render in the portrait gallery grid.
 */
export interface TeamMember {
  id: string;
  name: string;
  designation: string;
  tier: "leadership" | "counsel";
  photo?: string;
  photoPosition?: string;
  initials: string;
  focusAreas: string[];
  bio: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: "javaid-iqbal-qureshi-hashmi",
    name: "M. Javaid Iqbal Qureshi Hashmi",
    designation: "Senior Partner • Advocate",
    tier: "leadership",
    photo: "/images/team/javaid-iqbal-qureshi.jpg",
    photoPosition: "object-top",
    initials: "JQ",
    focusAreas: [
      "Constitutional & Writs",
      "Appellate Advocacy",
      "Civil & Property Litigation",
    ],
    bio: "Leads litigation and advisory strategy at Rehmat Law Associates, representing institutional, commercial, and individual clients across Lahore's superior and district judicial forums with thorough preparation and courtroom discipline.",
  },
  {
    id: "shahid-iqbal-qureshi-hashmi",
    name: "M. Shahid Iqbal Qureshi Hashmi",
    designation: "Managing Partner • Advocate",
    tier: "leadership",
    photo: "/images/team/shahid-iqbal-qureshi.jpg",
    photoPosition: "object-top",
    initials: "SQ",
    focusAreas: [
      "Corporate & Commercial",
      "Criminal Defense & Bail",
      "Regulatory Advisory",
    ],
    bio: "Directs client strategy across commercial disputes, defense representation, and regulatory engagements — combining practical legal insight with strict client confidentiality and responsive counsel.",
  },
  {
    id: "syed-wasif-naeem-tirmizi",
    name: "Syed Wasif Naeem Tirmizi",
    designation: "Advocate High Court",
    tier: "counsel",
    photo: "/images/team/syed-wasif-naeem-tirmizi.jpg",
    photoPosition: "object-[50%_14%]",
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
    photoPosition: "object-top",
    initials: "SS",
    focusAreas: ["Family & Guardian Law", "Corporate Compliance", "Legal Drafting"],
    bio: "Handles family and guardianship proceedings, corporate legal documentation, and client advisory mandates with discretion, clarity, and meticulous drafting.",
  },
  {
    id: "waseem-qureshi",
    name: "Waseem Qureshi",
    designation: "Advocate",
    tier: "counsel",
    photo: "/images/team/waseem-qureshi.jpg",
    photoPosition: "object-top",
    initials: "WQ",
    focusAreas: ["Civil & Property Law", "Taxation & Customs", "Regulatory Filings"],
    bio: "Advises businesses and individual clients on civil disputes, property documentation, and tax and regulatory representation across Lahore forums.",
  },
  {
    id: "zahid-iqbal-qureshi-hashmi",
    name: "M. Zahid Iqbal Qureshi Hashmi",
    designation: "Advocate",
    tier: "counsel",
    initials: "ZQ",
    focusAreas: ["Civil Litigation", "Property Disputes", "Legal Counsel"],
    bio: "Senior counsel at Rehmat Law Associates supporting courtroom advocacy, case strategy, and comprehensive legal representation in civil and commercial matters.",
  },
  {
    id: "azam-javed",
    name: "M. Azam Javed",
    designation: "Advocate",
    tier: "counsel",
    initials: "AJ",
    focusAreas: ["Trial Advocacy", "Bail & Defense", "Case Research"],
    bio: "Provides dedicated trial representation, statutory research, and procedural management across district courts and appellate proceedings in Lahore.",
  },
];

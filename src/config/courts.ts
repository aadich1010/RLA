import type { CourtCode, CourtDefinition } from "@/types";

export const COURTS: CourtDefinition[] = [
  {
    code: "LHC",
    name: "Lahore High Court",
    shortName: "LHC",
    jurisdiction: "High Court of Punjab — Principal Seat Lahore & Benches",
    portalUrlEnvKey: "COURT_LHC_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_LHC_LOOKUP_ENDPOINT",
  },
  {
    code: "SCP",
    name: "Supreme Court of Pakistan",
    shortName: "SCP",
    jurisdiction: "Apex Court — Islamabad & Lahore Registry",
    portalUrlEnvKey: "COURT_SCP_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_SCP_LOOKUP_ENDPOINT",
  },
  {
    code: "DSC_LHR",
    name: "District & Sessions Courts Lahore",
    shortName: "District Courts Lahore",
    jurisdiction: "Civil, Family, Rent & Sessions Courts — Lahore District",
    portalUrlEnvKey: "COURT_DSC_LHR_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_DSC_LHR_LOOKUP_ENDPOINT",
  },
];

export const COURT_MAP: Record<CourtCode, CourtDefinition> = {
  LHC: COURTS[0]!,
  SCP: COURTS[1]!,
  DSC_LHR: COURTS[2]!,
};

export function getCourtByCode(code: CourtCode): CourtDefinition {
  return COURT_MAP[code];
}

export const COURT_NAME_LIST = [
  "Lahore High Court",
  "Supreme Court of Pakistan",
  "District & Sessions Courts Lahore",
  "Appellate Tribunal Inland Revenue (ATIR)",
  "Banking Court Lahore",
  "Intellectual Property Tribunal Lahore",
  "Special Court (Offences in Banks)",
  "Customs Appellate Tribunal",
] as const;

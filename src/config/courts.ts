import type { CourtCode, CourtDefinition, TrackerForumCode } from "@/types";

export const COURT_CODES = [
  "LHC",
  "LHC_MULTAN",
  "LHC_RAWALPINDI",
  "LHC_BAHAWALPUR",
  "SCP",
  "FCC",
  "DSC_LHR",
  "BOR",
  "PCD_SECRETARY",
  "RACS",
  "RCS",
  "DRCS",
  "CRCS",
  "ARCS",
  "SESSION_COURT",
  "CIVIL_COURT",
  "DISTRICT_COURT",
  "MODEL_TOWN_COURT",
  "JUDICIAL_COMPLEX",
  "DEFAMATION_TRIBUNAL",
  "LABOUR_COURT",
  "PST",
  "FST",
  "DRUGS_COURT",
  "OTHER_COURTS",
] as const;

export const RLA_CASES_FORUM_CODE = "RLA_CASES" as const;

export const TRACKER_FORUM_CODES = [
  ...COURT_CODES,
  RLA_CASES_FORUM_CODE,
] as const;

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
    code: "LHC_MULTAN",
    name: "Multan Bench (LHC)",
    shortName: "Multan Bench",
    jurisdiction: "Lahore High Court — Multan Bench",
    portalUrlEnvKey: "COURT_LHC_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_LHC_LOOKUP_ENDPOINT",
  },
  {
    code: "LHC_RAWALPINDI",
    name: "Rawalpindi Bench (LHC)",
    shortName: "Rawalpindi Bench",
    jurisdiction: "Lahore High Court — Rawalpindi Bench",
    portalUrlEnvKey: "COURT_LHC_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_LHC_LOOKUP_ENDPOINT",
  },
  {
    code: "LHC_BAHAWALPUR",
    name: "Bahawalpur Bench (LHC)",
    shortName: "Bahawalpur Bench",
    jurisdiction: "Lahore High Court — Bahawalpur Bench",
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
    code: "FCC",
    name: "Federal Constitutional Court",
    shortName: "FCC",
    jurisdiction: "Federal Constitutional Court of Pakistan",
    portalUrlEnvKey: "COURT_FCC_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_FCC_LOOKUP_ENDPOINT",
  },
  {
    code: "DSC_LHR",
    name: "District & Sessions Courts Lahore",
    shortName: "District Courts Lahore",
    jurisdiction: "Civil, Family, Rent & Sessions Courts — Lahore District",
    portalUrlEnvKey: "COURT_DSC_LHR_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_DSC_LHR_LOOKUP_ENDPOINT",
  },
  {
    code: "BOR",
    name: "Board of Revenue (BOR)",
    shortName: "BOR",
    jurisdiction: "Board of Revenue, Punjab",
    portalUrlEnvKey: "COURT_BOR_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_BOR_LOOKUP_ENDPOINT",
  },
  {
    code: "PCD_SECRETARY",
    name: "PCD Secretary Court",
    shortName: "PCD Secretary Court",
    jurisdiction: "Punjab Cooperative Department — Secretary Cooperative Court",
    portalUrlEnvKey: "COURT_PCD_SECRETARY_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_PCD_SECRETARY_LOOKUP_ENDPOINT",
  },
  {
    code: "RACS",
    name: "Regulatory Authority Cooperative Societies",
    shortName: "Regulatory Authority Cooperative Societies",
    jurisdiction: "Regulatory Authority for Cooperative Societies, Punjab",
    portalUrlEnvKey: "COURT_RACS_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_RACS_LOOKUP_ENDPOINT",
  },
  {
    code: "RCS",
    name: "RCS Court",
    shortName: "RCS Court",
    jurisdiction: "Registrar Cooperative Societies Court, Punjab",
    portalUrlEnvKey: "COURT_RCS_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_RCS_LOOKUP_ENDPOINT",
  },
  {
    code: "DRCS",
    name: "DRCS Court",
    shortName: "DRCS Court",
    jurisdiction: "Deputy Registrar Cooperative Societies Court",
    portalUrlEnvKey: "COURT_DRCS_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_DRCS_LOOKUP_ENDPOINT",
  },
  {
    code: "CRCS",
    name: "CRCS Court",
    shortName: "CRCS Court",
    jurisdiction: "Circle Registrar Cooperative Societies Court",
    portalUrlEnvKey: "COURT_CRCS_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_CRCS_LOOKUP_ENDPOINT",
  },
  {
    code: "ARCS",
    name: "ARCS Court",
    shortName: "ARCS Court",
    jurisdiction: "Assistant Registrar Cooperative Societies Court",
    portalUrlEnvKey: "COURT_ARCS_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_ARCS_LOOKUP_ENDPOINT",
  },
  {
    code: "SESSION_COURT",
    name: "Session Court",
    shortName: "Session Court",
    jurisdiction: "Sessions & Additional Sessions Courts, Punjab",
    portalUrlEnvKey: "COURT_DSC_LHR_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_SESSION_COURT_LOOKUP_ENDPOINT",
  },
  {
    code: "CIVIL_COURT",
    name: "Civil Court",
    shortName: "Civil Court",
    jurisdiction: "Civil & Senior Civil Courts, Punjab",
    portalUrlEnvKey: "COURT_DSC_LHR_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_CIVIL_COURT_LOOKUP_ENDPOINT",
  },
  {
    code: "DISTRICT_COURT",
    name: "District Court",
    shortName: "District Court",
    jurisdiction: "District Judiciary Courts, Punjab",
    portalUrlEnvKey: "COURT_DSC_LHR_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_DISTRICT_COURT_LOOKUP_ENDPOINT",
  },
  {
    code: "MODEL_TOWN_COURT",
    name: "Model Town Court",
    shortName: "Model Town Court",
    jurisdiction: "Model Town Courts, Lahore",
    portalUrlEnvKey: "COURT_DSC_LHR_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_MODEL_TOWN_COURT_LOOKUP_ENDPOINT",
  },
  {
    code: "JUDICIAL_COMPLEX",
    name: "Judicial Complex",
    shortName: "Judicial Complex",
    jurisdiction: "Judicial Complex Courts, Lahore",
    portalUrlEnvKey: "COURT_DSC_LHR_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_JUDICIAL_COMPLEX_LOOKUP_ENDPOINT",
  },
  {
    code: "DEFAMATION_TRIBUNAL",
    name: "Defamation Tribunal",
    shortName: "Defamation Tribunal",
    jurisdiction: "Defamation Tribunal, Punjab",
    portalUrlEnvKey: "COURT_DEFAMATION_TRIBUNAL_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_DEFAMATION_TRIBUNAL_LOOKUP_ENDPOINT",
  },
  {
    code: "LABOUR_COURT",
    name: "Labour Court",
    shortName: "Labour Court",
    jurisdiction: "Punjab Labour Courts",
    portalUrlEnvKey: "COURT_LABOUR_COURT_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_LABOUR_COURT_LOOKUP_ENDPOINT",
  },
  {
    code: "PST",
    name: "Punjab Service Tribunal (PST)",
    shortName: "PST",
    jurisdiction: "Punjab Service Tribunal, Lahore",
    portalUrlEnvKey: "COURT_PST_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_PST_LOOKUP_ENDPOINT",
  },
  {
    code: "FST",
    name: "Federal Service Tribunal (FST)",
    shortName: "FST",
    jurisdiction: "Federal Service Tribunal, Islamabad & Lahore Bench",
    portalUrlEnvKey: "COURT_FST_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_FST_LOOKUP_ENDPOINT",
  },
  {
    code: "DRUGS_COURT",
    name: "Drugs Court",
    shortName: "Drugs Court",
    jurisdiction: "Drugs Court, Punjab",
    portalUrlEnvKey: "COURT_DRUGS_COURT_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_DRUGS_COURT_LOOKUP_ENDPOINT",
  },
  {
    code: "OTHER_COURTS",
    name: "Other Courts",
    shortName: "Other Courts",
    jurisdiction: "Other Courts & Specialized Tribunals",
    portalUrlEnvKey: "COURT_OTHER_COURTS_PORTAL_URL",
    lookupEndpointEnvKey: "COURT_OTHER_COURTS_LOOKUP_ENDPOINT",
  },
];

export const COURT_MAP: Record<CourtCode, CourtDefinition> = Object.fromEntries(
  COURTS.map((court) => [court.code, court])
) as Record<CourtCode, CourtDefinition>;

export function getCourtByCode(code: CourtCode): CourtDefinition {
  return COURT_MAP[code] ?? COURTS[0]!;
}

export function isValidCourtCode(value: string): value is CourtCode {
  return (COURT_CODES as readonly string[]).includes(value);
}

export function isRlaCasesForum(
  value: string
): value is typeof RLA_CASES_FORUM_CODE {
  return value === RLA_CASES_FORUM_CODE;
}

/**
 * Resolves a human-readable court name (from RLA Cases dropdown)
 * to its canonical CourtCode, or null for external tribunals not in COURT_CODES.
 */
export function getCourtCodeByName(
  courtName: string | null | undefined
): CourtCode | null {
  const normalized = courtName?.trim().toLowerCase();
  if (!normalized) return null;
  const match = COURTS.find(
    (court) =>
      court.name.toLowerCase() === normalized ||
      court.shortName.toLowerCase() === normalized
  );
  return match?.code ?? null;
}

/**
 * District & Sessions Courts Lahore acts as the umbrella category linking all
 * subordinate Lahore District/Sessions/Civil/Model Town/Judicial Complex forums.
 * All other forums (including Cooperative Courts like DRCS, RCS, CRCS, ARCS,
 * PCD Secretary, LHC Principal Seat & Benches, SCP) strictly link to their own exact category.
 */
export const DISTRICT_SESSIONS_LINKED_CODES: readonly CourtCode[] = [
  "DSC_LHR",
  "SESSION_COURT",
  "CIVIL_COURT",
  "DISTRICT_COURT",
  "MODEL_TOWN_COURT",
  "JUDICIAL_COMPLEX",
] as const;

export function getLinkedCourtCodes(courtCode: CourtCode): CourtCode[] {
  if (courtCode === "DSC_LHR") {
    return [...DISTRICT_SESSIONS_LINKED_CODES];
  }
  return [courtCode];
}

export function getLinkedCourtNames(courtCode: CourtCode): string[] {
  return getLinkedCourtCodes(courtCode).map((code) => getCourtByCode(code).name);
}

export const TRACKER_FORUM_OPTIONS: ReadonlyArray<{
  code: TrackerForumCode;
  name: string;
}> = [
  ...COURTS.map((court) => ({ code: court.code, name: court.name })),
  { code: RLA_CASES_FORUM_CODE, name: "RLA Cases" },
];

export const COURT_NAME_LIST = [
  "Lahore High Court",
  "Multan Bench (LHC)",
  "Rawalpindi Bench (LHC)",
  "Bahawalpur Bench (LHC)",
  "Supreme Court of Pakistan",
  "Federal Constitutional Court",
  "District & Sessions Courts Lahore",
  "Board of Revenue (BOR)",
  "PCD Secretary Court",
  "Regulatory Authority Cooperative Societies",
  "RCS Court",
  "DRCS Court",
  "CRCS Court",
  "ARCS Court",
  "Session Court",
  "Civil Court",
  "District Court",
  "Model Town Court",
  "Judicial Complex",
  "Defamation Tribunal",
  "Labour Court",
  "Punjab Service Tribunal (PST)",
  "Federal Service Tribunal (FST)",
  "Drugs Court",
  "Appellate Tribunal Inland Revenue (ATIR)",
  "Banking Court Lahore",
  "Intellectual Property Tribunal Lahore",
  "Special Court (Offences in Banks)",
  "Customs Appellate Tribunal",
  "Other Courts",
] as const;

export const CASE_FOR_OPTIONS = [
  "Reply",
  "Notice",
  "Argument",
  "Proclamation",
  "Evidence Plaintiff",
  "Evidence Defendant",
  "Cross Examination",
  "12(2) CPC",
] as const;

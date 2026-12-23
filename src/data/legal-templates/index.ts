import { CORPORATE_TEMPLATES } from "./corporate";
import { PROPERTY_TEMPLATES } from "./property";
import { COURT_PETITION_TEMPLATES } from "./court-petitions";
import { EMPLOYMENT_NOTICES_DIGITAL_TEMPLATES } from "./employment-notices-digital";
import type { LegalTemplateItem } from "./types";

export * from "./types";

export const LEGAL_TEMPLATES: readonly LegalTemplateItem[] = [
  ...CORPORATE_TEMPLATES,
  ...PROPERTY_TEMPLATES,
  ...COURT_PETITION_TEMPLATES,
  ...EMPLOYMENT_NOTICES_DIGITAL_TEMPLATES,
];

import type {
  DeletedRecordRow,
  InquiryRow,
  LegalVideoRow,
  RlaCaseRow,
  SiteSettingsRow,
  TrackedCaseRow,
} from "@/types/database";

export type BackupFormat = "json" | "excel" | "pdf";

export interface ChambersBackupCounts {
  rlaCases: number;
  trackedCases: number;
  inquiries: number;
  legalVideos: number;
  deletedRecords: number;
  siteSettings: number;
}

export interface ChambersBackupData {
  rla_cases: RlaCaseRow[];
  tracked_cases: TrackedCaseRow[];
  inquiries: InquiryRow[];
  legal_videos: LegalVideoRow[];
  deleted_records: DeletedRecordRow[];
  site_settings: SiteSettingsRow[];
}

export interface ChambersBackupPayload {
  schemaVersion: 1;
  application: "Rehmat Law Associates Admin CMS";
  exportedAt: string;
  exportedBy: string;
  counts: ChambersBackupCounts;
  data: ChambersBackupData;
}

export interface BackupPreviewResponse {
  success: true;
  fileName: string;
  format: "json" | "excel";
  exportedAt: string | null;
  counts: ChambersBackupCounts;
  totalRecords: number;
}

export interface BackupRestoreResponse {
  success: true;
  restored: ChambersBackupCounts;
  totalRestored: number;
  warnings: string[];
}

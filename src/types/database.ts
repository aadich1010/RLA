export type InquiryStatus = "pending" | "contacted" | "closed";
export type AdminRole = "super_admin" | "admin" | "clerk";
export type CaseForOption =
  | "Reply"
  | "Notice"
  | "Argument"
  | "Proclamation"
  | "Evidence Plaintiff"
  | "Evidence Defendant"
  | "Cross Examination"
  | "12(2) CPC";
export type DeletedRecordSourceTable =
  | "rla_cases"
  | "tracked_cases"
  | "inquiries"
  | "legal_videos";
export type CourtCode =
  | "LHC"
  | "LHC_MULTAN"
  | "LHC_RAWALPINDI"
  | "LHC_BAHAWALPUR"
  | "SCP"
  | "FCC"
  | "DSC_LHR"
  | "BOR"
  | "PCD_SECRETARY"
  | "RACS"
  | "RCS"
  | "DRCS"
  | "CRCS"
  | "ARCS"
  | "SESSION_COURT"
  | "CIVIL_COURT"
  | "DISTRICT_COURT"
  | "MODEL_TOWN_COURT"
  | "JUDICIAL_COMPLEX"
  | "DEFAMATION_TRIBUNAL"
  | "LABOUR_COURT"
  | "PST"
  | "FST"
  | "DRUGS_COURT"
  | "OTHER_COURTS";
export type TrackedCaseSourceType = "manual" | "court_portal";
export type CourtSyncJobStatus =
  | "pending"
  | "processing"
  | "completed"
  | "not_found"
  | "failed";

export type CourtSyncWorkerRow = {
  worker_id: string;
  label: string;
  last_seen_at: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type CourtSyncJobRow = {
  id: string;
  court_code: CourtCode;
  case_number: string;
  case_year: string;
  auto_save: boolean;
  status: CourtSyncJobStatus;
  result_payload: Record<string, unknown> | null;
  error_message: string | null;
  requested_by: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
};

export type AdminUserRow = {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type SiteSettingsRow = {
  id: string;
  firm_name: string;
  tagline: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  office_address: string;
  office_hours: string;
  google_maps_embed_url: string;
  linkedin_url: string;
  facebook_url: string;
  x_url: string;
  youtube_channel_url: string;
  instagram_url?: string;
  tiktok_url?: string;
  seo_default_title: string;
  seo_default_description: string;
  verification_notice: string;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type InquiryRow = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  practice_area: string | null;
  message: string;
  status: InquiryStatus;
  internal_notes: string | null;
  reviewed_by: string | null;
  created_at: string;
  updated_at: string;
};

export type TrackedCaseRow = {
  id: string;
  court_code: CourtCode;
  court_name: string;
  case_number: string;
  case_year: string;
  case_title: string | null;
  petitioner_vs_respondent: string | null;
  next_hearing_date: string | null;
  bench_judge: string | null;
  case_status: string | null;
  source_type: TrackedCaseSourceType;
  source_portal_url: string | null;
  clerk_notes: string | null;
  last_synced_at: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type RlaCaseRow = {
  id: string;
  serial_number: number;
  court_code: CourtCode | null;
  court_name: string | null;
  case_number: string | null;
  case_year: string | null;
  year: string | null;
  case_title: string | null;
  petitioner_name: string | null;
  respondent_name: string | null;
  petitioner_bold: boolean;
  respondent_bold: boolean;
  petitioner_vs_respondent: string | null;
  referred_by_name: string | null;
  referred_by_phone: string | null;
  location: string | null;
  previous_hearing_date: string | null;
  previous_hearing_dates: string[];
  current_hearing_date: string | null;
  next_hearing_date: string | null;
  case_for: CaseForOption | null;
  category: string | null;
  summary: string | null;
  outcome: string | null;
  pdf_url: string | null;
  pdf_storage_path: string | null;
  is_published: boolean;
  bench_judge: string | null;
  case_status: string | null;
  source_type: TrackedCaseSourceType;
  source_portal_url: string | null;
  clerk_notes: string | null;
  last_synced_at: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type LegalVideoRow = {
  id: string;
  title: string;
  youtube_url: string | null;
  youtube_video_id: string | null;
  video_url: string | null;
  video_storage_path: string | null;
  category: string | null;
  description: string | null;
  is_published: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type DeletedRecordRow = {
  id: string;
  source_table: DeletedRecordSourceTable;
  source_record_id: string;
  serial_number: number | null;
  case_number: string | null;
  title: string;
  court_name: string | null;
  location: string | null;
  record_data: Record<string, unknown>;
  deleted_by: string | null;
  deleted_by_email: string | null;
  deleted_at: string;
};

export type MemberUserRow = {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type SiteContentOverrideRow = {
  id: string;
  page_path: string;
  block_key: string;
  tag_name: string;
  original_text: string;
  edited_text: string;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type CooperativeSocietyStatus =
  | "Functional"
  | "Non-Functional/Dormant"
  | "Under Liquidation"
  | "Liquidated";

export type CooperativeSocietyRow = {
  id: string;
  serial_number: number;
  name: string;
  registration_no: string;
  division: string;
  district: string;
  tehsil: string;
  address: string;
  society_status: CooperativeSocietyStatus;
  notes: string | null;
  is_published: boolean;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      admin_users: {
        Row: AdminUserRow;
        Insert: {
          id?: string;
          user_id: string;
          email: string;
          full_name?: string;
          role?: AdminRole;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string;
          role?: AdminRole;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      site_settings: {
        Row: SiteSettingsRow;
        Insert: {
          id?: string;
          firm_name?: string;
          tagline?: string;
          phone?: string;
          whatsapp_number?: string;
          email?: string;
          office_address?: string;
          office_hours?: string;
          google_maps_embed_url?: string;
          linkedin_url?: string;
          facebook_url?: string;
          x_url?: string;
          youtube_channel_url?: string;
          instagram_url?: string;
          tiktok_url?: string;
          seo_default_title?: string;
          seo_default_description?: string;
          verification_notice?: string;
          updated_by?: string | null;
        };
        Update: {
          firm_name?: string;
          tagline?: string;
          phone?: string;
          whatsapp_number?: string;
          email?: string;
          office_address?: string;
          office_hours?: string;
          google_maps_embed_url?: string;
          linkedin_url?: string;
          facebook_url?: string;
          x_url?: string;
          youtube_channel_url?: string;
          instagram_url?: string;
          tiktok_url?: string;
          seo_default_title?: string;
          seo_default_description?: string;
          verification_notice?: string;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      inquiries: {
        Row: InquiryRow;
        Insert: {
          id?: string;
          full_name: string;
          phone: string;
          email?: string | null;
          practice_area?: string | null;
          message: string;
          status?: InquiryStatus;
          internal_notes?: string | null;
          reviewed_by?: string | null;
        };
        Update: {
          full_name?: string;
          phone?: string;
          email?: string | null;
          practice_area?: string | null;
          message?: string;
          status?: InquiryStatus;
          internal_notes?: string | null;
          reviewed_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      tracked_cases: {
        Row: TrackedCaseRow;
        Insert: {
          id?: string;
          court_code: CourtCode;
          court_name: string;
          case_number: string;
          case_year: string;
          case_title?: string | null;
          petitioner_vs_respondent?: string | null;
          next_hearing_date?: string | null;
          bench_judge?: string | null;
          case_status?: string | null;
          source_type?: TrackedCaseSourceType;
          source_portal_url?: string | null;
          clerk_notes?: string | null;
          last_synced_at?: string | null;
          updated_by?: string | null;
        };
        Update: {
          court_code?: CourtCode;
          court_name?: string;
          case_number?: string;
          case_year?: string;
          case_title?: string | null;
          petitioner_vs_respondent?: string | null;
          next_hearing_date?: string | null;
          bench_judge?: string | null;
          case_status?: string | null;
          source_type?: TrackedCaseSourceType;
          source_portal_url?: string | null;
          clerk_notes?: string | null;
          last_synced_at?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      rla_cases: {
        Row: RlaCaseRow;
        Insert: {
          id?: string;
          court_code?: CourtCode | null;
          court_name?: string | null;
          case_number?: string | null;
          case_year?: string | null;
          year?: string | null;
          case_title?: string | null;
          petitioner_name?: string | null;
          respondent_name?: string | null;
          petitioner_bold?: boolean;
          respondent_bold?: boolean;
          petitioner_vs_respondent?: string | null;
          referred_by_name?: string | null;
          referred_by_phone?: string | null;
          location?: string | null;
          previous_hearing_date?: string | null;
          previous_hearing_dates?: string[];
          current_hearing_date?: string | null;
          next_hearing_date?: string | null;
          case_for?: CaseForOption | null;
          category?: string | null;
          summary?: string | null;
          outcome?: string | null;
          pdf_url?: string | null;
          pdf_storage_path?: string | null;
          is_published?: boolean;
          bench_judge?: string | null;
          case_status?: string | null;
          source_type?: TrackedCaseSourceType;
          source_portal_url?: string | null;
          clerk_notes?: string | null;
          last_synced_at?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          court_code?: CourtCode | null;
          court_name?: string | null;
          case_number?: string | null;
          case_year?: string | null;
          year?: string | null;
          case_title?: string | null;
          petitioner_name?: string | null;
          respondent_name?: string | null;
          petitioner_bold?: boolean;
          respondent_bold?: boolean;
          petitioner_vs_respondent?: string | null;
          referred_by_name?: string | null;
          referred_by_phone?: string | null;
          location?: string | null;
          previous_hearing_date?: string | null;
          previous_hearing_dates?: string[];
          current_hearing_date?: string | null;
          next_hearing_date?: string | null;
          case_for?: CaseForOption | null;
          category?: string | null;
          summary?: string | null;
          outcome?: string | null;
          pdf_url?: string | null;
          pdf_storage_path?: string | null;
          is_published?: boolean;
          bench_judge?: string | null;
          case_status?: string | null;
          source_type?: TrackedCaseSourceType;
          source_portal_url?: string | null;
          clerk_notes?: string | null;
          last_synced_at?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      legal_videos: {
        Row: LegalVideoRow;
        Insert: {
          id?: string;
          title?: string;
          youtube_url?: string | null;
          youtube_video_id?: string | null;
          video_url?: string | null;
          video_storage_path?: string | null;
          category?: string | null;
          description?: string | null;
          is_published?: boolean;
          created_by?: string | null;
        };
        Update: {
          title?: string;
          youtube_url?: string | null;
          youtube_video_id?: string | null;
          video_url?: string | null;
          video_storage_path?: string | null;
          category?: string | null;
          description?: string | null;
          is_published?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      court_sync_workers: {
        Row: CourtSyncWorkerRow;
        Insert: {
          worker_id: string;
          label?: string;
          last_seen_at?: string;
          metadata?: Record<string, unknown>;
        };
        Update: {
          label?: string;
          last_seen_at?: string;
          metadata?: Record<string, unknown>;
          updated_at?: string;
        };
        Relationships: [];
      };
      court_sync_jobs: {
        Row: CourtSyncJobRow;
        Insert: {
          id?: string;
          court_code: CourtCode;
          case_number: string;
          case_year: string;
          auto_save?: boolean;
          status?: CourtSyncJobStatus;
          result_payload?: Record<string, unknown> | null;
          error_message?: string | null;
          requested_by?: string | null;
          completed_at?: string | null;
        };
        Update: {
          status?: CourtSyncJobStatus;
          result_payload?: Record<string, unknown> | null;
          error_message?: string | null;
          completed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      deleted_records: {
        Row: DeletedRecordRow;
        Insert: {
          id?: string;
          source_table: DeletedRecordSourceTable;
          source_record_id: string;
          serial_number?: number | null;
          case_number?: string | null;
          title?: string;
          court_name?: string | null;
          location?: string | null;
          record_data: Record<string, unknown>;
          deleted_by?: string | null;
          deleted_by_email?: string | null;
          deleted_at?: string;
        };
        Update: {
          title?: string;
        };
        Relationships: [];
      };
      member_users: {
        Row: MemberUserRow;
        Insert: {
          id?: string;
          user_id: string;
          email: string;
          full_name?: string;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      site_content_overrides: {
        Row: SiteContentOverrideRow;
        Insert: {
          id?: string;
          page_path: string;
          block_key: string;
          tag_name?: string;
          original_text: string;
          edited_text: string;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          tag_name?: string;
          original_text?: string;
          edited_text?: string;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      cooperative_societies: {
        Row: CooperativeSocietyRow;
        Insert: {
          id?: string;
          serial_number?: number;
          name: string;
          registration_no?: string;
          division?: string;
          district?: string;
          tehsil?: string;
          address?: string;
          society_status?: CooperativeSocietyStatus;
          notes?: string | null;
          is_published?: boolean;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          serial_number?: number;
          name?: string;
          registration_no?: string;
          division?: string;
          district?: string;
          tehsil?: string;
          address?: string;
          society_status?: CooperativeSocietyStatus;
          notes?: string | null;
          is_published?: boolean;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: { check_user_id?: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

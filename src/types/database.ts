export type InquiryStatus = "pending" | "contacted" | "closed";
export type AdminRole = "super_admin" | "admin" | "clerk";
export type CourtCode = "LHC" | "SCP" | "DSC_LHR";
export type TrackedCaseSourceType = "manual" | "court_portal";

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

export type PastCaseRow = {
  id: string;
  case_title: string;
  case_number: string | null;
  year: string | null;
  court_name: string | null;
  category: string | null;
  summary: string | null;
  outcome: string | null;
  pdf_url: string | null;
  pdf_storage_path: string | null;
  is_published: boolean;
  created_by: string | null;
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

export type LegalVideoRow = {
  id: string;
  title: string;
  youtube_url: string;
  youtube_video_id: string;
  category: string | null;
  description: string | null;
  is_published: boolean;
  created_by: string | null;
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
      past_cases: {
        Row: PastCaseRow;
        Insert: {
          id?: string;
          case_title: string;
          case_number?: string | null;
          year?: string | null;
          court_name?: string | null;
          category?: string | null;
          summary?: string | null;
          outcome?: string | null;
          pdf_url?: string | null;
          pdf_storage_path?: string | null;
          is_published?: boolean;
          created_by?: string | null;
        };
        Update: {
          case_title?: string;
          case_number?: string | null;
          year?: string | null;
          court_name?: string | null;
          category?: string | null;
          summary?: string | null;
          outcome?: string | null;
          pdf_url?: string | null;
          pdf_storage_path?: string | null;
          is_published?: boolean;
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
      legal_videos: {
        Row: LegalVideoRow;
        Insert: {
          id?: string;
          title: string;
          youtube_url: string;
          youtube_video_id: string;
          category?: string | null;
          description?: string | null;
          is_published?: boolean;
          created_by?: string | null;
        };
        Update: {
          title?: string;
          youtube_url?: string;
          youtube_video_id?: string;
          category?: string | null;
          description?: string | null;
          is_published?: boolean;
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

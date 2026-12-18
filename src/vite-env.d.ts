/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_SITE_URL?: string;
  readonly VITE_FIRM_PHONE?: string;
  readonly VITE_WHATSAPP_NUMBER?: string;
  readonly VITE_FIRM_EMAIL?: string;
  readonly VITE_FIRM_ADDRESS?: string;
  readonly VITE_GOOGLE_MAPS_EMBED_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

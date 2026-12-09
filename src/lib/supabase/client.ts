import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database";

function isPlaceholderValue(val: string | undefined): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  return (
    trimmed.length === 0 ||
    trimmed.includes("your-project-ref.supabase.co") ||
    trimmed.includes("your-supabase-")
  );
}

export function isSupabaseConfigured(): boolean {
  return (
    !isPlaceholderValue(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    !isPlaceholderValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

export function createSupabaseBrowserClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (isPlaceholderValue(supabaseUrl) || isPlaceholderValue(supabaseAnonKey)) {
    throw new Error(
      "Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY) are not configured."
    );
  }

  return createBrowserClient<Database>(supabaseUrl!, supabaseAnonKey!);
}

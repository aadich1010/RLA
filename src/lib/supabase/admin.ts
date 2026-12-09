import "server-only";
import { createClient } from "@supabase/supabase-js";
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

/**
 * Privileged Supabase client using SUPABASE_SERVICE_ROLE_KEY.
 * Strictly server-only. Must ONLY be invoked after explicit server-side
 * administrator verification or strictly scoped system tasks (such as
 * updating public court-tracker cache rows).
 */
export function createSupabaseAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (isPlaceholderValue(supabaseUrl) || isPlaceholderValue(serviceRoleKey)) {
    return null;
  }

  return createClient<Database>(supabaseUrl!, serviceRoleKey!, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

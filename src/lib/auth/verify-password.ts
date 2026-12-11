import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Verifies an administrator's password against Supabase Auth using an isolated
 * ephemeral client (persistSession: false) so current browser cookies are never
 * overwritten or disturbed.
 */
export async function verifyAdminPassword(
  email: string,
  password: string
): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey || !email || !password) {
    return false;
  }

  try {
    const verifier = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const { data, error } = await verifier.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.user) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

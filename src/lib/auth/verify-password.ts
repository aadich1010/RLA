import "server-only";
import { createClient } from "@supabase/supabase-js";
import {
  checkRateLimit,
  clearRateLimit,
  getRateLimitStatus,
} from "@/lib/utils/rate-limit";

const MAX_FAILED_ATTEMPTS = 6;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;

/**
 * Verifies an administrator's password against Supabase Auth using an isolated
 * ephemeral client (persistSession: false) so current browser cookies are never
 * overwritten or disturbed. Includes brute-force lockout after repeated failures.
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

  const normalizedEmail = email.trim().toLowerCase();
  const bucketKey = `admin-verify:${normalizedEmail}`;
  const status = getRateLimitStatus(bucketKey, MAX_FAILED_ATTEMPTS);
  if (!status.allowed) {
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
      email: normalizedEmail,
      password,
    });

    if (error || !data.user) {
      checkRateLimit(bucketKey, MAX_FAILED_ATTEMPTS, LOCKOUT_WINDOW_MS);
      return false;
    }

    clearRateLimit(bucketKey);
    return true;
  } catch {
    return false;
  }
}

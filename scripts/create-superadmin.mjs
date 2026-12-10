#!/usr/bin/env node
/**
 * Provision or update a Superadmin account in Supabase Auth and public.admin_users.
 *
 * Usage:
 *   npm run create-superadmin -- --username superadmin --password "StrongPassword123!"
 *   npm run create-superadmin -- --email superadmin@rehmatlaw.pk --password "StrongPassword123!" --name "Super Administrator"
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
 * or the current environment.
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const DEFAULT_DOMAIN = "rehmatlaw.pk";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function isPlaceholder(val) {
  if (!val) return true;
  const trimmed = val.trim();
  return (
    trimmed.length === 0 ||
    trimmed.includes("your-project-ref.supabase.co") ||
    trimmed.includes("your-supabase-")
  );
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      args[key] = next;
      i += 1;
    } else {
      args[key] = "true";
    }
  }
  return args;
}

function generateStrongPassword() {
  const raw = crypto.randomBytes(12).toString("base64url");
  return `Rla!${raw}9#`;
}

async function main() {
  const rootDir = process.cwd();
  loadEnvFile(path.join(rootDir, ".env.local"));
  loadEnvFile(path.join(rootDir, ".env"));

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (isPlaceholder(supabaseUrl) || isPlaceholder(serviceRoleKey)) {
    console.error(
      "[ERROR] NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set to real Supabase values in .env.local (or environment variables)."
    );
    process.exit(1);
  }

  const args = parseArgs(process.argv.slice(2));
  const rawIdentifier = (args.email || args.username || "superadmin")
    .trim()
    .toLowerCase();
  const email = rawIdentifier.includes("@")
    ? rawIdentifier
    : `${rawIdentifier}@${DEFAULT_DOMAIN}`;
  const username = email.endsWith(`@${DEFAULT_DOMAIN}`)
    ? email.slice(0, -(DEFAULT_DOMAIN.length + 1))
    : email;
  const password = args.password || generateStrongPassword();
  const fullName = (args.name || "Super Administrator").trim();

  if (password.length < 8) {
    console.error("[ERROR] Password must be at least 8 characters long.");
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  // Check if auth user already exists
  const { data: listData, error: listError } =
    await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listError) {
    console.error("[ERROR] Failed to query Supabase Auth users:", listError.message);
    process.exit(1);
  }

  const existingUser = listData.users.find(
    (u) => u.email?.toLowerCase() === email
  );

  let userId;
  if (existingUser) {
    const { data: updated, error: updateError } =
      await supabase.auth.admin.updateUserById(existingUser.id, {
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });
    if (updateError || !updated.user) {
      console.error(
        "[ERROR] Failed to update existing auth user:",
        updateError?.message
      );
      process.exit(1);
    }
    userId = updated.user.id;
    console.log(`[OK] Updated existing Supabase Auth user (${email}).`);
  } else {
    const { data: created, error: createError } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });
    if (createError || !created.user) {
      console.error(
        "[ERROR] Failed to create Supabase Auth user:",
        createError?.message
      );
      process.exit(1);
    }
    userId = created.user.id;
    console.log(`[OK] Created new Supabase Auth user (${email}).`);
  }

  const { error: adminUpsertError } = await supabase
    .from("admin_users")
    .upsert(
      {
        user_id: userId,
        email,
        full_name: fullName,
        role: "super_admin",
        is_active: true,
      },
      { onConflict: "user_id" }
    );

  if (adminUpsertError) {
    console.error(
      "[ERROR] Auth user exists, but failed to register in public.admin_users:",
      adminUpsertError.message
    );
    console.error(
      "        Make sure supabase/migrations/001_initial_schema.sql has been executed in Supabase SQL Editor."
    );
    process.exit(1);
  }

  console.log("\n========================================================");
  console.log("  SUPERADMIN ACCOUNT READY");
  console.log("========================================================");
  console.log(`  Username : ${username}`);
  console.log(`  Email    : ${email}`);
  console.log(`  Password : ${password}`);
  console.log(`  Role     : super_admin`);
  console.log(`  User UID : ${userId}`);
  console.log("========================================================\n");
}

main().catch((err) => {
  console.error("[ERROR]", err instanceof Error ? err.message : err);
  process.exit(1);
});

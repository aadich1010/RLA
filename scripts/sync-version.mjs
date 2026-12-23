import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, "..");
export const VERSION_FILE = path.join(ROOT_DIR, "version.json");

const TRACKED_DIRS = ["src", "public"];
const TRACKED_ROOT_FILES = [
  "index.html",
  "package.json",
  "vite.config.js",
  "tailwind.config.ts",
  "postcss.config.mjs",
  "tsconfig.json",
];

const IGNORED_BASENAMES = new Set([".DS_Store", "Thumbs.db"]);
const UPLOAD_KEEP_FILES = new Set([
  "public/uploads/.htaccess",
  "public/uploads/index.html",
]);

/**
 * Convert an integer step (10 -> "1.0", 11 -> "1.1", ..., 19 -> "1.9", 20 -> "2.0")
 * into structured version components.
 */
export function stepToVersionParts(step) {
  const safeStep = Number.isInteger(step) && step >= 10 ? step : 10;
  const major = Math.floor(safeStep / 10);
  const minor = safeStep % 10;
  return {
    version: `${major}.${minor}`,
    major,
    minor,
    step: safeStep,
  };
}

/**
 * Parse a "X.Y" version string (where Y is 0-9) into an integer step.
 */
export function parseVersionStringToStep(raw) {
  if (typeof raw !== "string") return null;
  const match = raw.trim().match(/^(\d+)\.(\d)$/);
  if (!match) return null;
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const step = major * 10 + minor;
  return step >= 10 ? step : null;
}

/**
 * Check whether a repo-relative POSIX path is part of the tracked app source scope.
 */
export function isTrackedSourcePath(posixRelPath) {
  const normalized = posixRelPath.replace(/\\/g, "/").replace(/^\.\/+/, "");
  if (!normalized || normalized === "version.json") return false;

  const base = path.posix.basename(normalized);
  if (IGNORED_BASENAMES.has(base)) return false;

  if (TRACKED_ROOT_FILES.includes(normalized)) return true;

  if (normalized.startsWith("src/")) return true;

  if (normalized.startsWith("public/")) {
    if (
      normalized === "public/api/config.local.php" ||
      normalized === "public/api/.jwt_secret.php"
    ) {
      return false;
    }
    if (normalized.startsWith("public/uploads/")) {
      return UPLOAD_KEEP_FILES.has(normalized);
    }
    return true;
  }

  return false;
}

function collectTrackedFiles(rootDir = ROOT_DIR) {
  const collected = [];

  for (const relFile of TRACKED_ROOT_FILES) {
    const absPath = path.join(rootDir, relFile);
    if (fs.existsSync(absPath) && fs.statSync(absPath).isFile()) {
      collected.push(relFile);
    }
  }

  const walk = (dirRel) => {
    const absDir = path.join(rootDir, dirRel);
    if (!fs.existsSync(absDir)) return;

    const entries = fs.readdirSync(absDir, { withFileTypes: true });
    for (const entry of entries) {
      if (IGNORED_BASENAMES.has(entry.name)) continue;
      const childRel = `${dirRel}/${entry.name}`;
      if (entry.isDirectory()) {
        walk(childRel);
      } else if (entry.isFile() && isTrackedSourcePath(childRel)) {
        collected.push(childRel);
      }
    }
  };

  for (const dir of TRACKED_DIRS) {
    walk(dir);
  }

  collected.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return collected;
}

/**
 * Compute a deterministic SHA-256 fingerprint across all tracked application source files.
 */
export function computeSourceFingerprint(rootDir = ROOT_DIR) {
  const files = collectTrackedFiles(rootDir);
  const hash = crypto.createHash("sha256");

  for (const relPath of files) {
    const absPath = path.join(rootDir, relPath);
    hash.update(relPath);
    hash.update("\0");
    hash.update(fs.readFileSync(absPath));
    hash.update("\0");
  }

  return hash.digest("hex");
}

export function readVersionMeta(versionFile = VERSION_FILE) {
  if (!fs.existsSync(versionFile)) return null;
  try {
    const raw = fs.readFileSync(versionFile, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function writeVersionMeta(meta, versionFile = VERSION_FILE) {
  fs.writeFileSync(versionFile, `${JSON.stringify(meta, null, 2)}\n`, "utf8");
}

/**
 * Synchronize version.json against the current source fingerprint.
 * Increments by +0.1 (1.0 -> 1.1 -> ... -> 1.9 -> 2.0 -> 2.1) whenever tracked source files change.
 */
export function syncVersion(options = {}) {
  const {
    rootDir = ROOT_DIR,
    versionFile = VERSION_FILE,
    init = false,
    setVersion = null,
    forceBump = false,
    dryRun = false,
  } = options;

  const fingerprint = computeSourceFingerprint(rootDir);
  const existing = readVersionMeta(versionFile);
  const now = new Date().toISOString();

  if (setVersion !== null) {
    const targetStep = parseVersionStringToStep(setVersion);
    if (targetStep === null) {
      throw new Error(
        `Invalid version "${setVersion}". Expected format like "1.0", "1.1", "2.0".`
      );
    }
    const parts = stepToVersionParts(targetStep);
    const nextMeta = { ...parts, fingerprint, updatedAt: now };
    if (!dryRun) writeVersionMeta(nextMeta, versionFile);
    return {
      updated: true,
      previousVersion: existing?.version ?? null,
      version: nextMeta.version,
      meta: nextMeta,
      reason: "set",
    };
  }

  if (init || !existing) {
    const parts = stepToVersionParts(10);
    const nextMeta = { ...parts, fingerprint, updatedAt: now };
    if (!dryRun) writeVersionMeta(nextMeta, versionFile);
    return {
      updated: true,
      previousVersion: existing?.version ?? null,
      version: nextMeta.version,
      meta: nextMeta,
      reason: "init",
    };
  }

  const currentStep =
    parseVersionStringToStep(existing.version) ??
    (Number.isInteger(existing.step) && existing.step >= 10
      ? existing.step
      : 10);
  const currentParts = stepToVersionParts(currentStep);
  const hasSourceChange = existing.fingerprint !== fingerprint;

  if (!hasSourceChange && !forceBump) {
    return {
      updated: false,
      previousVersion: currentParts.version,
      version: currentParts.version,
      meta: existing,
      reason: "unchanged",
    };
  }

  const nextParts = stepToVersionParts(currentStep + 1);
  const nextMeta = {
    ...nextParts,
    fingerprint,
    updatedAt: now,
  };

  if (!dryRun) {
    writeVersionMeta(nextMeta, versionFile);
  }

  return {
    updated: true,
    previousVersion: currentParts.version,
    version: nextMeta.version,
    meta: nextMeta,
    reason: forceBump ? "force-bump" : "source-changed",
  };
}

function getStagedFiles(rootDir = ROOT_DIR) {
  try {
    const output = execFileSync(
      "git",
      ["diff", "--cached", "--name-only", "--diff-filter=ACMRD"],
      { cwd: rootDir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
    );
    return output
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function runCli() {
  const args = process.argv.slice(2);
  const init = args.includes("--init");
  const forceBump = args.includes("--force-bump");
  const dryRun = args.includes("--check") || args.includes("--dry-run");
  const quiet = args.includes("--quiet");
  const gitPreCommit = args.includes("--git-pre-commit");
  const printOnly = args.includes("--print");

  const setArg = args.find((arg) => arg.startsWith("--set="));
  const setVersion = setArg ? setArg.slice("--set=".length) : null;

  if (printOnly) {
    const existing = readVersionMeta(VERSION_FILE);
    console.log(existing?.version ?? "1.0");
    return;
  }

  if (gitPreCommit) {
    const stagedFiles = getStagedFiles(ROOT_DIR);
    const hasTrackedStagedChange = stagedFiles.some((file) =>
      isTrackedSourcePath(file)
    );
    if (!hasTrackedStagedChange) {
      return;
    }

    const result = syncVersion({ rootDir: ROOT_DIR, versionFile: VERSION_FILE });
    if (result.updated) {
      execFileSync("git", ["add", "version.json"], {
        cwd: ROOT_DIR,
        stdio: "ignore",
      });
      if (!quiet) {
        console.log(
          `[auto-version] Version ${result.previousVersion ?? "init"} -> ${result.version} (staged version.json)`
        );
      }
    }
    return;
  }

  const result = syncVersion({
    rootDir: ROOT_DIR,
    versionFile: VERSION_FILE,
    init,
    setVersion,
    forceBump,
    dryRun,
  });

  if (quiet) {
    if (result.updated && result.previousVersion) {
      console.log(
        `Auto-updated Version ${result.previousVersion} -> ${result.version}`
      );
    } else {
      console.log(`Version ${result.version} (unchanged)`);
    }
    return;
  }

  if (result.updated) {
    const prefix = dryRun ? "[auto-version:dry-run]" : "[auto-version]";
    if (result.previousVersion) {
      console.log(
        `${prefix} Version ${result.previousVersion} -> ${result.version} (${result.reason})`
      );
    } else {
      console.log(`${prefix} Initialized Version ${result.version}`);
    }
  } else {
    console.log(
      `[auto-version] Version ${result.version} (no application source changes)`
    );
  }
}

const isDirectExecution =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  runCli();
}

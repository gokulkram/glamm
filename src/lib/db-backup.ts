import { execFile } from "child_process";
import { promisify } from "util";
import { mkdir, stat, readFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";

const execFileAsync = promisify(execFile);
const BACKUP_DIR = path.join(process.cwd(), "backups");
const PG_DUMP_PATH = process.env.PG_DUMP_PATH || "C:\\Program Files\\PostgreSQL\\17\\bin\\pg_dump.exe";
const PG_RESTORE_PATH = process.env.PG_RESTORE_PATH || "C:\\Program Files\\PostgreSQL\\17\\bin\\pg_restore.exe";

// Only ever matches the exact filename shape runDatabaseBackup generates —
// never trust a filename handed in from outside this module.
const BACKUP_FILENAME_PATTERN = /^backup-[\w-]+\.dump$/;

/**
 * Runs a real `pg_dump` of the live database to a local, non-public
 * `backups/` folder, and logs the attempt. Manual and on-demand only — there
 * is no scheduled/automated backup job.
 */
export async function runDatabaseBackup(triggeredById: string) {
  const dbUrl = new URL(process.env.DATABASE_URL!);
  await mkdir(BACKUP_DIR, { recursive: true });

  const filename = `backup-${new Date().toISOString().replace(/[:.]/g, "-")}.dump`;
  const filePath = path.join(BACKUP_DIR, filename);
  const databaseName = dbUrl.pathname.replace(/^\//, "");

  try {
    await execFileAsync(
      PG_DUMP_PATH,
      ["-h", dbUrl.hostname, "-p", dbUrl.port || "5432", "-U", decodeURIComponent(dbUrl.username), "-F", "c", "-f", filePath, databaseName],
      { env: { ...process.env, PGPASSWORD: decodeURIComponent(dbUrl.password) } },
    );

    const stats = await stat(filePath);
    const log = await prisma.databaseBackupLog.create({
      data: { triggeredById, filename, sizeBytes: stats.size, status: "SUCCESS" },
    });
    return { ok: true as const, log };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const log = await prisma.databaseBackupLog.create({
      data: { triggeredById, filename, sizeBytes: 0, status: "FAILED", errorMessage },
    });
    return { ok: false as const, log, error: errorMessage };
  }
}

/**
 * Validates that a filename matches the generated-name pattern AND has a
 * matching SUCCESS row in DatabaseBackupLog AND is actually on disk — so a
 * caller (restore, download) can never be pointed at an arbitrary path.
 */
async function assertKnownBackupFile(filename: string): Promise<string> {
  if (!BACKUP_FILENAME_PATTERN.test(filename)) {
    throw new Error("Invalid backup filename.");
  }

  const backupLog = await prisma.databaseBackupLog.findFirst({
    where: { filename, status: "SUCCESS" },
  });
  if (!backupLog) {
    throw new Error("No successful backup found with that filename.");
  }

  const filePath = path.join(BACKUP_DIR, filename);
  await stat(filePath); // throws if the file isn't actually on disk
  return filePath;
}

/** Reads a known-good backup file's bytes back, for the admin download route. */
export async function readBackupFile(filename: string): Promise<Buffer> {
  const filePath = await assertKnownBackupFile(filename);
  return readFile(filePath);
}

/**
 * Restores the live database from a backup this app itself produced —
 * destructive and irreversible (every row added since that backup is gone).
 * Only ever runs against a filename that matches the generated-name pattern
 * AND has a matching SUCCESS row in DatabaseBackupLog, so a caller can't
 * point this at an arbitrary path. Manual and on-demand only, gated by the
 * confirmation step in the calling server action.
 */
export async function restoreDatabaseBackup(triggeredById: string, filename: string) {
  const filePath = await assertKnownBackupFile(filename);

  const dbUrl = new URL(process.env.DATABASE_URL!);
  const databaseName = dbUrl.pathname.replace(/^\//, "");

  try {
    await execFileAsync(
      PG_RESTORE_PATH,
      [
        "-h", dbUrl.hostname,
        "-p", dbUrl.port || "5432",
        "-U", decodeURIComponent(dbUrl.username),
        "-d", databaseName,
        "--clean",
        "--if-exists",
        "--no-owner",
        filePath,
      ],
      { env: { ...process.env, PGPASSWORD: decodeURIComponent(dbUrl.password) } },
    );

    const log = await prisma.databaseRestoreLog.create({
      data: { triggeredById, filename, status: "SUCCESS" },
    });
    return { ok: true as const, log };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const log = await prisma.databaseRestoreLog.create({
      data: { triggeredById, filename, status: "FAILED", errorMessage },
    });
    return { ok: false as const, log, error: errorMessage };
  }
}

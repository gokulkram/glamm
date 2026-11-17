import { execFile } from "child_process";
import { promisify } from "util";
import { mkdir, stat } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";

const execFileAsync = promisify(execFile);
const BACKUP_DIR = path.join(process.cwd(), "backups");
const PG_DUMP_PATH = process.env.PG_DUMP_PATH || "C:\\Program Files\\PostgreSQL\\17\\bin\\pg_dump.exe";

/**
 * Runs a real `pg_dump` of the live database to a local, non-public
 * `backups/` folder, and logs the attempt. Manual and on-demand only — there
 * is no scheduled/automated backup job.
 */
export async function runDatabaseBackup(triggeredById: string) {
  // Vercel has no pg_dump binary and no writable disk. The managed Postgres
  // provider (Neon) takes automatic backups / point-in-time restore instead.
  if (process.env.VERCEL) {
    const errorMessage =
      "In-app backups are not available on Vercel. Use your database provider's backups (Neon dashboard → Backup & Restore).";
    const log = await prisma.databaseBackupLog.create({
      data: { triggeredById, filename: "-", sizeBytes: 0, status: "FAILED", errorMessage },
    });
    return { ok: false as const, log, error: errorMessage };
  }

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

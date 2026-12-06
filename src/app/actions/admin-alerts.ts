"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { clearAdminAlertsCache, getAdminAlertsCached, markDirectorsSeen, getSeenDirectorIds, type AdminAlert } from "@/lib/admin-alerts";
import { getDirectorLevelList } from "@/lib/directors";

async function isAdmin() {
  const session = await getServerSession(authOptions);
  return session?.user.role === "SUPER_ADMIN";
}

/** For the header bell. */
export async function getAdminAlertsAction(): Promise<{ ok: true; alerts: AdminAlert[] } | { ok: false }> {
  if (!(await isAdmin())) return { ok: false };
  return { ok: true, alerts: await getAdminAlertsCached() };
}

/** Marks every current Director achiever as seen, so only later achievers show as new. */
export async function markDirectorsSeenAction(): Promise<{ ok: boolean }> {
  if (!(await isAdmin())) return { ok: false };
  const [directors, seen] = await Promise.all([getDirectorLevelList(), getSeenDirectorIds()]);
  const unseen = directors.map((d) => d.userId).filter((id) => !seen.includes(id));
  if (unseen.length) await markDirectorsSeen(unseen);
  clearAdminAlertsCache();
  revalidatePath("/admin/notifications");
  return { ok: true };
}

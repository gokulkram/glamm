import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Eye, Download } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getActiveAnnouncementsForUser } from "@/lib/announcements";
import { getChatContacts } from "@/lib/chat";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";

export default async function AnnouncementsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/announcements");

  const isMember = session.user.role === "MEMBER";
  const [announcements, placement, teamContacts] = await Promise.all([
    getActiveAnnouncementsForUser(session.user.id),
    prisma.treePlacement.findUnique({ where: { userId: session.user.id } }),
    isMember ? getChatContacts(session.user.id) : [],
  ]);

  return (
    <MemberPageShell
      name={session.user.name}
      memberId={session.user.memberId}
      isMember={isMember}
      level={placement?.level ?? null}
      teamContacts={teamContacts}
    >
      <h1 className="text-2xl font-semibold text-navy-900">Announcements</h1>
      <p className="mt-1 text-sm text-navy-600">Company announcements relevant to you, for a limited time.</p>

      {announcements.length === 0 ? (
        <p className="mt-6 text-sm text-navy-500">No announcements right now.</p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {announcements.map((item) => (
            <div key={item.id} className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm">
              <a href={item.imageUrl} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.imageUrl} alt="" className="h-48 w-full object-cover" />
              </a>
              <div className="p-4">
                {item.caption && <p className="text-sm text-navy-800">{item.caption}</p>}
                <p className="mt-2 text-xs text-navy-400">Posted {item.createdAt.toLocaleDateString("en-IN")}</p>
                <div className="mt-3 flex gap-2">
                  <a
                    href={item.imageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-navy-200 px-3 py-1.5 text-xs font-medium text-navy-700 hover:bg-navy-50"
                  >
                    <Eye size={13} />
                    View full image
                  </a>
                  <a
                    href={item.imageUrl}
                    download
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-800"
                  >
                    <Download size={13} />
                    Download
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </MemberPageShell>
  );
}

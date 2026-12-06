import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAllAnnouncements, AUDIENCE_LABELS } from "@/lib/announcements";
import { AnnouncementForm } from "@/components/admin/announcement-form";
import { AnnouncementDeleteButton } from "@/components/admin/announcement-delete-button";

export default async function AdminAnnouncementsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/announcements");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const items = await getAllAnnouncements();
  const now = Date.now();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-navy-900">Announcements</h1>
      <p className="mt-1 text-sm text-navy-600">
        Post an image announcement to a specific audience. Everyone in that audience is notified immediately, and the
        announcement disappears on its own once its visible period ends.
      </p>

      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-navy-900">New announcement</h2>
        <div className="mt-3">
          <AnnouncementForm />
        </div>
      </div>

      <div className="mt-8 space-y-3">
        {items.map((item) => {
          const expired = item.expiresAt.getTime() <= now;
          return (
            <div key={item.id} className="flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-4 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.imageUrl} alt="" className="h-16 w-24 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">
                    {AUDIENCE_LABELS[item.audience]}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      expired ? "bg-navy-100 text-navy-500" : "bg-green-100 text-green-700"
                    }`}
                  >
                    {expired ? "Expired" : "Active"}
                  </span>
                </div>
                {item.caption && <p className="mt-1 line-clamp-2 text-sm text-navy-700">{item.caption}</p>}
                <p className="mt-1 text-xs text-navy-400">
                  Posted by {item.createdBy.name} · {item.createdAt.toLocaleDateString("en-IN")} · expires{" "}
                  {item.expiresAt.toLocaleDateString("en-IN")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <AnnouncementDeleteButton id={item.id} />
              </div>
            </div>
          );
        })}
        {items.length === 0 && <p className="text-sm text-navy-500">No announcements yet.</p>}
      </div>
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Pencil } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getAllNewsEvents } from "@/lib/news-events";
import { createNewsEventAction } from "@/app/actions/news-events";
import { NewsEventForm } from "@/components/admin/news-event-form";
import { NewsEventDeleteButton } from "@/components/admin/news-event-delete-button";

export default async function AdminNewsEventsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/news-events");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const items = await getAllNewsEvents();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-navy-900">News &amp; Events</h1>
      <p className="mt-1 text-sm text-navy-600">
        Post seminars, company updates, and new events — shown on the public News &amp; Events page.
      </p>

      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-navy-900">New post</h2>
        <div className="mt-3">
          <NewsEventForm action={createNewsEventAction} submitLabel="Publish" />
        </div>
      </div>

      <div className="mt-8 space-y-3">
        {items.map((item) => (
          <div key={item.id} className="flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-4 shadow-sm">
            {item.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.imageUrl} alt="" className="h-16 w-24 shrink-0 rounded-lg object-cover" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-navy-900">{item.title}</p>
                {!item.isPublished && (
                  <span className="rounded-full bg-navy-100 px-2 py-0.5 text-xs font-medium text-navy-500">Draft</span>
                )}
              </div>
              <p className="mt-0.5 line-clamp-1 text-xs text-navy-500">{item.description}</p>
              <p className="mt-1 text-xs text-navy-400">
                {item.venue && <>{item.venue} · </>}
                {item.eventDate && <>{item.eventDate.toLocaleDateString("en-IN")} · </>}
                {item.eventTime}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Link
                href={`/admin/news-events/${item.id}/edit`}
                className="flex items-center gap-1.5 rounded-lg p-1.5 text-navy-400 hover:bg-navy-50 hover:text-navy-900"
                aria-label="Edit"
              >
                <Pencil size={15} />
              </Link>
              <NewsEventDeleteButton id={item.id} />
            </div>
          </div>
        ))}
        {items.length === 0 && <p className="text-sm text-navy-500">No posts yet.</p>}
      </div>
    </div>
  );
}

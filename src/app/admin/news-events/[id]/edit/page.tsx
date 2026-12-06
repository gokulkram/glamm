import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getNewsEvent } from "@/lib/news-events";
import { updateNewsEventAction } from "@/app/actions/news-events";
import { NewsEventForm } from "@/components/admin/news-event-form";

export default async function EditNewsEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session) redirect(`/login?callbackUrl=/admin/news-events/${id}/edit`);
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const item = await getNewsEvent(id);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-navy-900">Edit post</h1>

      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
        <NewsEventForm
          action={updateNewsEventAction.bind(null, id)}
          submitLabel="Save changes"
          defaultValues={{
            title: item.title,
            description: item.description,
            venue: item.venue ?? "",
            eventDate: item.eventDate ? item.eventDate.toISOString().slice(0, 10) : "",
            eventTime: item.eventTime ?? "",
            isPublished: item.isPublished,
            imageUrl: item.imageUrl,
          }}
        />
      </div>
    </div>
  );
}

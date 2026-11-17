import { Megaphone, MapPin, Calendar, Clock } from "lucide-react";
import { getPublishedNewsEvents } from "@/lib/news-events";

export default async function NewsEventsPage() {
  const items = await getPublishedNewsEvents();

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <span className="rounded-full bg-navy-900/5 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-navy-600">
          News &amp; Events
        </span>
        <h1 className="text-gradient mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          News &amp; events
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-navy-600">
          Seminars, updates, and new events from the organization — including venue, date, and time.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="mx-auto mt-10 flex max-w-md flex-col items-center gap-3 rounded-xl border border-dashed border-navy-200 bg-white p-8 text-navy-500">
          <Megaphone size={28} className="text-navy-300" />
          <p className="text-sm">Nothing posted yet — check back soon.</p>
        </div>
      ) : (
        <div className="mt-10 space-y-5">
          {items.map((item) => (
            <div key={item.id} className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm">
              {item.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.imageUrl} alt={item.title} className="h-56 w-full object-cover" />
              )}
              <div className="p-6 text-left">
                <h2 className="text-lg font-semibold text-navy-900">{item.title}</h2>
                {(item.venue || item.eventDate || item.eventTime) && (
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-navy-500">
                    {item.venue && (
                      <span className="flex items-center gap-1">
                        <MapPin size={13} /> {item.venue}
                      </span>
                    )}
                    {item.eventDate && (
                      <span className="flex items-center gap-1">
                        <Calendar size={13} /> {item.eventDate.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                      </span>
                    )}
                    {item.eventTime && (
                      <span className="flex items-center gap-1">
                        <Clock size={13} /> {item.eventTime}
                      </span>
                    )}
                  </div>
                )}
                <p className="mt-3 whitespace-pre-line text-sm text-navy-600">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

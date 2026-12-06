import { Megaphone, MapPin, Calendar, Clock, Newspaper } from "lucide-react";
import { getPublishedNewsEvents } from "@/lib/news-events";
import { PageHero, PageSection, delay } from "@/components/layout/page-hero";

const ACCENTS = ["from-pink-500 to-fuchsia-600", "from-violet-500 to-indigo-600", "from-amber-400 to-orange-500", "from-teal-500 to-emerald-600"];

export default async function NewsEventsPage() {
  const items = await getPublishedNewsEvents();

  return (
    <>
      <PageHero
        theme="pink"
        eyebrow="News & Events"
        icon={Newspaper}
        title="News &"
        highlight="events"
        subtitle={<p>Seminars, updates, and new events from the organization — including venue, date, and time.</p>}
        image="/facilities/news.svg"
        imageAlt="Megaphone and event calendar"
        stats={[{ value: String(items.length), label: items.length === 1 ? "Update posted" : "Updates posted" }]}
      />

      <PageSection>
        {items.length === 0 ? (
          <div className="reveal mx-auto flex max-w-md flex-col items-center gap-3 rounded-3xl border border-dashed border-pink-200 bg-white p-10 text-navy-500">
            <Megaphone size={32} className="animate-float text-pink-400" />
            <p className="text-sm">Nothing posted yet — check back soon.</p>
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item, i) => (
              <article
                key={item.id}
                style={delay(Math.min(i, 8) * 100)}
                className="reveal group flex flex-col overflow-hidden rounded-3xl border border-navy-100 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
              >
                <div className={`relative h-56 overflow-hidden bg-gradient-to-br ${ACCENTS[i % ACCENTS.length]}`}>
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  ) : (
                    <Megaphone size={64} className="absolute inset-0 m-auto text-white/60" />
                  )}
                  {item.eventDate && (
                    <div className="absolute left-4 top-4 rounded-2xl bg-white px-3 py-2 text-center shadow-lg">
                      <p className="text-xl font-black leading-none text-pink-600">{item.eventDate.toLocaleDateString("en-IN", { day: "numeric" })}</p>
                      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-navy-500">
                        {item.eventDate.toLocaleDateString("en-IN", { month: "short" })}
                      </p>
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h2 className="text-xl font-bold text-navy-900">{item.title}</h2>
                  {(item.venue || item.eventDate || item.eventTime) && (
                    <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium">
                      {item.venue && (
                        <span className="flex items-center gap-1 rounded-full bg-pink-50 px-2.5 py-1 text-pink-700">
                          <MapPin size={13} /> {item.venue}
                        </span>
                      )}
                      {item.eventDate && (
                        <span className="flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-violet-700">
                          <Calendar size={13} />{" "}
                          {item.eventDate.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                        </span>
                      )}
                      {item.eventTime && (
                        <span className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
                          <Clock size={13} /> {item.eventTime}
                        </span>
                      )}
                    </div>
                  )}
                  <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-navy-600">{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </PageSection>
    </>
  );
}

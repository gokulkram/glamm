import { ImageIcon } from "lucide-react";

export default function GalleryPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
      <span className="rounded-full bg-navy-900/5 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-navy-600">
        Gallery
      </span>
      <h1 className="text-gradient mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
        Gallery
      </h1>
      <p className="mx-auto mt-3 max-w-xl text-navy-600">
        Photos from company events, meetups, and team milestones will be shared here.
      </p>

      <div className="mx-auto mt-10 flex max-w-md flex-col items-center gap-3 rounded-xl border border-dashed border-navy-200 bg-white p-8 text-navy-500">
        <ImageIcon size={28} className="text-navy-300" />
        <p className="text-sm">No photos posted yet — check back soon.</p>
      </div>
    </div>
  );
}

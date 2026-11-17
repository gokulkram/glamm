export function PlaceholderPage({
  title,
  description,
  note,
}: {
  title: string;
  description: string;
  note?: string;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
      <h1 className="text-2xl font-semibold text-navy-900">{title}</h1>
      <p className="mt-4 text-navy-600">{description}</p>
      {note && (
        <p className="mt-6 rounded-lg bg-navy-50 p-4 text-sm text-navy-600">{note}</p>
      )}
    </div>
  );
}

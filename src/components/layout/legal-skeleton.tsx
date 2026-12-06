export function LegalSkeleton({
  title,
  intro,
  sections,
}: {
  title: string;
  intro: string;
  sections: string[];
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-semibold text-navy-900">{title}</h1>
      <p className="mt-4 text-navy-600">{intro}</p>
      <p className="mt-4 rounded-lg bg-gold-50 p-4 text-sm text-navy-700">
        <strong>Draft outline only — not yet reviewed by legal counsel.</strong> The section
        headings below show what this policy needs to cover; the actual wording must be
        written and approved by a qualified Indian legal professional before launch.
      </p>

      <div className="mt-8 space-y-6">
        {sections.map((section) => (
          <div key={section} className="border-b border-navy-100 pb-4">
            <h2 className="font-semibold text-navy-900">{section}</h2>
            <p className="mt-1 text-sm text-navy-500">[Pending legal review]</p>
          </div>
        ))}
      </div>
    </div>
  );
}

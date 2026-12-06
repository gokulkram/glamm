"use client";

export function TextField({
  label,
  name,
  defaultValue,
  placeholder,
  inputMode,
  required = true,
  errors,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
  inputMode?: "numeric";
  required?: boolean;
  errors?: string[];
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-navy-800">
        {label}
      </label>
      <input
        id={name}
        name={name}
        required={required}
        inputMode={inputMode}
        placeholder={placeholder}
        defaultValue={defaultValue ?? ""}
        className="mt-1.5 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      />
      <FieldError messages={errors} />
    </div>
  );
}

export function FileField({
  label,
  name,
  accept = "image/jpeg,image/png,image/webp",
  errors,
}: {
  label: string;
  name: string;
  accept?: string;
  errors?: string[];
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-navy-800">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type="file"
        accept={accept}
        required
        className="mt-1.5 block w-full text-xs text-navy-700 file:mr-2 file:rounded-lg file:border-0 file:bg-navy-900 file:px-2.5 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-navy-800"
      />
      <FieldError messages={errors} />
    </div>
  );
}

export function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <p className="mt-1 text-xs text-red-600">
      {messages.map((m) => (
        <span key={m} className="block">
          {m}
        </span>
      ))}
    </p>
  );
}

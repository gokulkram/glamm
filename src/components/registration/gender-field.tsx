export function GenderField({
  fieldName = "gender",
  defaultValue = "",
}: {
  fieldName?: string;
  defaultValue?: string;
}) {
  return (
    <div>
      <label htmlFor={fieldName} className="block text-sm font-medium text-navy-800">Gender</label>
      <select
        id={fieldName}
        name={fieldName}
        defaultValue={defaultValue}
        className="mt-1 w-full rounded-lg border border-navy-200 bg-white px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      >
        <option value="">Select...</option>
        <option value="Male">Male</option>
        <option value="Female">Female</option>
        <option value="Others">Others</option>
      </select>
    </div>
  );
}

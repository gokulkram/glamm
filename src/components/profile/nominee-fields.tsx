import { NOMINEE_RELATIONSHIPS } from "@/lib/nominee";
import { DateOfBirthField } from "@/components/registration/date-of-birth-field";

const inputClass =
  "mt-1 w-full rounded-lg border border-navy-200 bg-white px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";

/**
 * The nominee inputs on My Profile → Nominee. Nominee details are entered only
 * here by the member themselves, not during registration.
 */
export function NomineeFields({ values }: { values?: Record<string, string> }) {
  return (
    <fieldset className="space-y-4 rounded-xl border border-navy-100 bg-navy-50/40 p-4">
      <legend className="px-1 text-sm font-semibold text-navy-900">Nominee information</legend>
      <p className="-mt-1 text-xs text-navy-500">
        The person who receives your benefits if something happens to you. Optional, but if you add a nominee,
        their name and relationship are required.
      </p>

      <div>
        <label htmlFor="nomineeName" className="block text-sm font-medium text-navy-800">Nominee name</label>
        <input id="nomineeName" name="nomineeName" defaultValue={values?.nomineeName ?? ""} className={inputClass} />
      </div>

      <div>
        <label htmlFor="nomineeRelationship" className="block text-sm font-medium text-navy-800">Relationship</label>
        <select id="nomineeRelationship" name="nomineeRelationship" defaultValue={values?.nomineeRelationship ?? ""} className={inputClass}>
          <option value="">Select...</option>
          {NOMINEE_RELATIONSHIPS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      <DateOfBirthField dobFieldName="nomineeDateOfBirth" defaultDob={values?.nomineeDateOfBirth ?? ""} />
    </fieldset>
  );
}

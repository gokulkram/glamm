export function ChatSettingsField({
  showOnlineDefault = true,
  reachabilityDefault = "LEGS_ONLY",
}: {
  showOnlineDefault?: boolean;
  reachabilityDefault?: "LEGS_ONLY" | "ALL_COMPANY";
}) {
  return (
    <div className="rounded-lg border border-navy-100 bg-navy-50/40 p-4">
      <p className="text-sm font-medium text-navy-800">Chat settings</p>

      <label className="mt-2 flex items-start gap-2 text-sm text-navy-700">
        {/* Checkboxes never submit when unchecked — this hidden fallback
            lets the server tell "explicitly unchecked" (submits "off")
            apart from "field not present at all" (defaults to on). */}
        <input type="hidden" name="showOnlineStatus" value="off" />
        <input type="checkbox" name="showOnlineStatus" value="on" defaultChecked={showOnlineDefault} className="mt-1" />
        <span>Show my online availability to other members in chat.</span>
      </label>

      <p className="mt-4 text-sm font-medium text-navy-800">Who can send me a chat request?</p>
      <div className="mt-1 space-y-1.5">
        <label className="flex items-center gap-2 text-sm text-navy-700">
          <input
            type="radio"
            name="chatReachability"
            value="LEGS_ONLY"
            defaultChecked={reachabilityDefault !== "ALL_COMPANY"}
          />
          Under my legs only (my sponsor and my downline)
        </label>
        <label className="flex items-center gap-2 text-sm text-navy-700">
          <input
            type="radio"
            name="chatReachability"
            value="ALL_COMPANY"
            defaultChecked={reachabilityDefault === "ALL_COMPANY"}
          />
          All Company Members
        </label>
      </div>
    </div>
  );
}

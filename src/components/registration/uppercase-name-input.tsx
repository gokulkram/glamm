"use client";

/**
 * A name field that only ever holds CAPITAL letters: whatever is typed or
 * pasted is turned into capitals as it goes, keeping the cursor where it was.
 * The server also saves registration names in capitals (lib/registration/schemas),
 * so this is the on-screen half of the same rule.
 */
export function UppercaseNameInput(props: Omit<React.InputHTMLAttributes<HTMLInputElement>, "onInput" | "type">) {
  return (
    <input
      {...props}
      type="text"
      autoCapitalize="characters"
      autoComplete={props.autoComplete ?? "name"}
      defaultValue={typeof props.defaultValue === "string" ? props.defaultValue.toUpperCase() : props.defaultValue}
      onInput={(e) => {
        const el = e.currentTarget;
        const upper = el.value.toUpperCase();
        if (upper === el.value) return;
        const { selectionStart, selectionEnd } = el;
        el.value = upper;
        el.setSelectionRange(selectionStart, selectionEnd);
      }}
      className={`${props.className ?? ""} uppercase`}
    />
  );
}

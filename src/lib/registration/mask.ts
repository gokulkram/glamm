export function maskName(fullName: string) {
  const trimmed = fullName.trim();
  const parts = trimmed.split(/\s+/);
  const first = parts[0] ?? trimmed;
  const rest = parts.slice(1);
  const initials = rest.map((part) => `${part[0]?.toUpperCase() ?? ""}.`).join(" ");
  return initials ? `${first} ${initials}` : first;
}

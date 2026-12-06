const AVATAR_COLORS = [
  "#1f3566", "#2a4680", "#5f80bb", "#a37317", "#c8911f",
  "#7d5713", "#162549", "#3d5fa0", "#0d1730", "#dfa932",
];

function colorForSeed(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]!;
}

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
  return (first + last).toUpperCase();
}

/** Generates a simple colored circle-with-initials SVG avatar for demo/sample data. */
export function generateInitialsAvatarSvg(name: string, seed: string): string {
  const bg = colorForSeed(seed);
  const initials = initialsFor(name);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <circle cx="50" cy="50" r="50" fill="${bg}"/>
  <text x="50" y="50" font-family="Arial, sans-serif" font-size="38" font-weight="600" fill="#ffffff" text-anchor="middle" dominant-baseline="central">${initials}</text>
</svg>
`;
}

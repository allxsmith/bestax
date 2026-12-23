/** The preview's one picture, drawn here for it: a tea tin on a pale wall. */
export function Tin({ color, label }: { color: string; label: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 80 80"
      role="img"
      aria-label={label}
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      <rect width="80" height="80" fill="#efeae1" />
      <rect x="22" y="22" width="36" height="45" rx="3" fill={color} />
      <rect x="20" y="16" width="40" height="8" rx="3" fill="#c9b27a" />
      <rect x="22" y="38" width="36" height="14" fill="#f5efe2" />
    </svg>
  );
}

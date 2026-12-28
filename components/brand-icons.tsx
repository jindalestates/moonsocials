type Props = { size?: number };

/** Drawn to match the Lucide outlines, which have no brand marks. */
const outline = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export function InstagramIcon({ size = 24 }: Props) {
  return (
    <svg width={size} height={size} {...outline}>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <path d="M17.4 6.6h.01" />
    </svg>
  );
}

export function LinkedInIcon({ size = 24 }: Props) {
  return (
    <svg width={size} height={size} {...outline}>
      <rect x="2.5" y="2.5" width="19" height="19" rx="4" />
      <path d="M7.4 10.6v6M7.4 7.3h.01M11.4 16.6v-6M11.4 13.2c0-1.6 1-2.6 2.5-2.6s2.4 1 2.4 2.7v3.3" />
    </svg>
  );
}

import type { ReactNode } from "react";

/* Hand-drawn inline SVG icon set — 24×24, stroke-based, industrial style */

const paths: Record<string, ReactNode> = {
  logo: (
    <>
      <path d="M12 2.2 20.5 7v10L12 21.8 3.5 17V7L12 2.2Z" />
      <path d="M12 7.5 16 14H8l4-6.5Z" fill="currentColor" stroke="none" />
      <path d="M12 2.2v5.3M20.5 17l-4.5-3M3.5 17 8 14" strokeWidth="1.2" opacity=".55" />
    </>
  ),
  dash: (
    <>
      <rect x="3" y="3" width="8" height="8" rx="1" />
      <rect x="13" y="3" width="8" height="5" rx="1" />
      <rect x="13" y="10" width="8" height="11" rx="1" />
      <rect x="3" y="13" width="8" height="8" rx="1" />
    </>
  ),
  wrench: <path d="M14.2 6.3a4.3 4.3 0 0 0-5.9 5L3 16.6V21h4.4l5.3-5.3a4.3 4.3 0 0 0 5-5.9L14.6 13l-2.6-2.6 3.2-3.1a4.3 4.3 0 0 0-1-.9Z" />,
  clip: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 2.8h6v3H9zM8.5 11h7M8.5 14.5h7M8.5 18h4" />
    </>
  ),
  cal: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9.5h18M8 3v4M16 3v4M7.5 13.5h3M13.5 13.5h3M7.5 17h3" />
    </>
  ),
  gantt: <path d="M3 5.5h11M8 12h13M5 18.5h9M3 5.5v13" />,
  box: (
    <>
      <path d="M12 3 21 7.5v9L12 21l-9-4.5v-9L12 3Z" />
      <path d="M3.3 7.7 12 12l8.7-4.3M12 12v9" />
    </>
  ),
  chart: <path d="M3.5 20.5h17M6 20V11M11 20V4.5M16 20v-7.5M20.5 20V8" />,
  bell: (
    <>
      <path d="M12 3.5a6 6 0 0 0-6 6v3.6L4.2 16h15.6L18 13.1V9.5a6 6 0 0 0-6-6Z" />
      <path d="M9.8 19a2.3 2.3 0 0 0 4.4 0" />
    </>
  ),
  cog: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </>
  ),
  plus: <path d="M12 4.5v15M4.5 12h15" />,
  x: <path d="m6 6 12 12M18 6 6 18" />,
  chev: <path d="m6 9 6 6 6-6" />,
  alert: (
    <>
      <path d="M12 3.5 22 20H2L12 3.5Z" />
      <path d="M12 9.5v4.5M12 17.2v.3" />
    </>
  ),
  check: <path d="m4.5 12.5 5 5L19.5 7" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5.2l3.4 2" />
    </>
  ),
  qr: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" /><rect x="13.5" y="3.5" width="7" height="7" />
      <rect x="3.5" y="13.5" width="7" height="7" /><path d="M13.5 13.5h3v3h-3zM20.5 13.5v3h-3M13.5 20.5h7M17 17v3.5" />
    </>
  ),
  dl: <path d="M12 3.5V15m0 0 4-4m-4 4-4-4M4 17.5v3h16v-3" />,
  print: (
    <>
      <path d="M7 8V3.5h10V8M7 17H4v-7h16v7h-3" />
      <rect x="7" y="14.5" width="10" height="6" />
    </>
  ),
  filter: <path d="M3.5 5h17l-6.5 7.5v6L10 21v-8.5L3.5 5Z" />,
  out: <path d="M14 4H5.5v16H14M10.5 12H21m0 0-3.5-3.5M21 12l-3.5 3.5" />,
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeoff: (
    <>
      <path d="M4 4.5 20 20M9.9 6.1A9.4 9.4 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17.5 17.5 0 0 1-3.3 3.9M6 8A16.4 16.4 0 0 0 2.5 12S6 18.5 12 18.5a9.3 9.3 0 0 0 3.5-.7" />
      <path d="M10 10.2a3 3 0 0 0 4 4.2" />
    </>
  ),
  bolt: <path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12l1-8Z" />,
  shield: (
    <>
      <path d="M12 2.8 20 6v6c0 5-3.4 8.3-8 9.2C7.4 20.3 4 17 4 12V6l8-3.2Z" />
      <path d="m8.8 12 2.3 2.3 4.2-4.6" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.5" />
      <path d="M2.8 19.5c1-3.2 3.3-4.8 6.2-4.8s5.2 1.6 6.2 4.8M15.5 5.4a3.5 3.5 0 0 1 0 6.2M17.8 14.9c1.8.6 3 2 3.6 4.1" />
    </>
  ),
  doc: (
    <>
      <path d="M6 2.8h8l4 4V21H6V2.8Z" />
      <path d="M14 2.8v4h4M9 12h6M9 15.5h6M9 8.5h2" />
    </>
  ),
  hist: (
    <>
      <path d="M4 12a8.2 8.2 0 1 1 2.4 5.8M4 12H2.5M4 12l-1.8 2M12 7.5V12l3 2" />
    </>
  ),
  drag: <path d="M9 5.5h.01M15 5.5h.01M9 12h.01M15 12h.01M9 18.5h.01M15 18.5h.01" strokeWidth="2.6" />,
  wifi: <path d="M2.5 9A14 14 0 0 1 21.5 9M5.5 12.5a9.5 9.5 0 0 1 13 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01" />,
  wifioff: <path d="M4 4l16 16M8.5 16a5 5 0 0 1 5.6-.9M5.5 12.5A9.5 9.5 0 0 1 9 10.6M2.5 9a14 14 0 0 1 4.6-2.7M14.9 6.5A14 14 0 0 1 21.5 9M15.4 13.4a9.6 9.6 0 0 1 3.1-.9M12 19.5h.01" />,
  sync: <path d="M20 5v5h-5M4 19v-5h5M19.4 13.5a7.6 7.6 0 0 1-12.9 2.9L4 14M4.6 10.5A7.6 7.6 0 0 1 17.5 7.6L20 10" />,
  edit: <path d="M14.5 5 19 9.5 8.5 20H4v-4.5L14.5 5ZM12.5 7 17 11.5" />,
  trash: <path d="M4.5 6.5h15M9.5 6V3.8h5V6M6.5 6.5 7.5 21h9l1-14.5M10 10.5v6.5M14 10.5v6.5" />,
  up: <path d="M12 19V5m0 0-5.5 5.5M12 5l5.5 5.5" />,
  down: <path d="M12 5v14m0 0 5.5-5.5M12 19l-5.5-5.5" />,
  gauge: (
    <>
      <path d="M4.5 19a8.5 8.5 0 1 1 15 0" />
      <path d="m12 14.5 4-5.5" />
      <circle cx="12" cy="14.5" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  sliders: <path d="M5 4v6M5 14v6M12 4v2M12 10v10M19 4v10M19 18v2M3 10h4M10 6h4M17 14h4" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />,
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="1.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5" />
    </>
  ),
  play: <path d="M7 4.5v15L19.5 12 7 4.5Z" />,
  pause: <path d="M8.5 5v14M15.5 5v14" />,
  arrow: <path d="M17 5 9 12l8 7" />,
  scan: <path d="M3.5 8V3.5H8M16 3.5h4.5V8M20.5 16v4.5H16M8 20.5H3.5V16M3 12h18" />,
  fire: <path d="M12 3s1 2.5 1 4.5c2-1 3.5.5 3.5 3 1.5-.5 2.5-1.5 2.5-3 1.5 2 2 4.5 2 6A9 9 0 0 1 3 13c0-3.5 2.5-6 4.5-7.5C8 8 9.5 8.5 10 10c.5-2.5 1-5 2-7Z" />,
  layers: <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3ZM3.5 12 12 16.5 20.5 12M3.5 16.5 12 21l8.5-4.5" />,
  star: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8L12 3.5Z" />,
  send: <path d="M20.5 3.5 3 10l7 2.5m10.5-9-5 17-5.5-8m10.5-9L10 12.5" />,
};

export function I({ n, s = 18, className = "" }: { n: keyof typeof paths | string; s?: number; className?: string }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
      className={`shrink-0 ${className}`} aria-hidden="true">
      {paths[n] ?? null}
    </svg>
  );
}

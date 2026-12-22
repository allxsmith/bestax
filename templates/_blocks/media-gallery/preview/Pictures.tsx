/**
 * The preview's pictures, drawn here for it: a glazed jug on a shelf, seen
 * whole and in three closer views. Each is one `<svg>` with its own
 * colors, so the gallery's viewer can show it as a file.
 */
import { useId } from 'react';

export type View = 'whole' | 'handle' | 'cups' | 'rim';

const BOXES: Record<View, string> = {
  whole: '0 0 800 600',
  handle: '420 170 320 240',
  cups: '100 270 320 240',
  rim: '380 100 240 180',
};

const LABELS: Record<View, string> = {
  whole: 'A glazed jug on a shelf, with two cups',
  handle: "The jug's handle, close up",
  cups: 'The two cups beside the jug',
  rim: "The jug's rim and spout, close up",
};

export const labelOf = (view: View) => LABELS[view];

/** The jug in `glaze`, a `#rrggbb` color, from one of four views. */
export function Jug({ glaze, view = 'whole' }: { glaze: string; view?: View }) {
  const id = useId();
  const wall = `${id}-wall`;
  const shine = `${id}-shine`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={BOXES[view]}
      role="img"
      aria-label={LABELS[view]}
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      <defs>
        <linearGradient id={wall} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3ede4" />
          <stop offset="1" stopColor="#e2d8c9" />
        </linearGradient>
        <linearGradient id={shine} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.18" />
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill={`url(#${wall})`} />
      <circle cx="610" cy="150" r="90" fill="#ffffff" opacity="0.5" />
      <rect y="470" width="800" height="130" fill="#b98a5e" />
      <rect y="470" width="800" height="14" fill="#a2764d" />
      <ellipse
        cx="500"
        cy="474"
        rx="150"
        ry="16"
        fill="#000000"
        opacity="0.16"
      />
      <path
        d="M590 250 C690 240 700 380 596 372"
        fill="none"
        stroke={glaze}
        strokeWidth="26"
        strokeLinecap="round"
      />
      <path
        d="M420 150 L580 150 L566 200 C640 280 620 420 580 470 L420 470 C380 420 360 280 434 200 Z"
        fill={glaze}
      />
      <path
        d="M420 150 L580 150 L566 200 C640 280 620 420 580 470 L420 470 C380 420 360 280 434 200 Z"
        fill={`url(#${shine})`}
      />
      <ellipse cx="500" cy="150" rx="80" ry="14" fill="#2b2622" opacity="0.5" />
      {[150, 290].map(x => (
        <g key={x}>
          <ellipse
            cx={x + 50}
            cy="474"
            rx="62"
            ry="9"
            fill="#000000"
            opacity="0.14"
          />
          <path
            d={`M${x} 380 L${x + 100} 380 L${x + 90} 470 L${x + 10} 470 Z`}
            fill={glaze}
          />
          <path
            d={`M${x} 380 L${x + 100} 380 L${x + 90} 470 L${x + 10} 470 Z`}
            fill={`url(#${shine})`}
          />
          <ellipse
            cx={x + 50}
            cy="380"
            rx="50"
            ry="8"
            fill="#2b2622"
            opacity="0.5"
          />
        </g>
      ))}
    </svg>
  );
}

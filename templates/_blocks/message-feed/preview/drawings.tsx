/** Two small drawings for the preview, drawn for it: a bicycle, and two labels. */
import { useId } from 'react';

export function BicycleDrawing({ alt }: { alt: string }) {
  const wheel = (x: number) => (
    <g fill="none">
      <circle cx={x} cy="190" r="50" stroke="#38464d" strokeWidth="9" />
      <circle cx={x} cy="190" r="41" stroke="#b7c0bf" strokeWidth="3" />
      <circle cx={x} cy="190" r="6" fill="#38464d" />
    </g>
  );
  return (
    <svg viewBox="0 0 520 280" role="img" aria-label={alt}>
      <rect width="520" height="280" fill="#e9dcc3" />
      <rect y="238" width="520" height="42" fill="#c9a87e" />
      <path
        d="M262 160V244M230 250h64"
        stroke="#c0614a"
        strokeWidth="10"
        strokeLinecap="round"
      />
      {wheel(126)}
      {wheel(410)}
      <g
        fill="none"
        stroke="#8f9a9c"
        strokeWidth="10"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d="M126 190H262L238 104M238 118H362L262 190M126 190L160 118H238M160 118H84V136M372 96L382 128Q392 160 410 190M366 78L374 104" />
      </g>
      <path
        d="M366 78l-6-10h-24M212 96h46M78 112h92"
        stroke="#38464d"
        strokeWidth="10"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LabelsDrawing() {
  const titleId = useId();
  const label = (x: number, size: number) => (
    <g transform={`translate(${x} 12)`}>
      <rect width="150" height="84" rx="5" fill="#fffdf6" />
      <rect width="150" height="20" rx="5" fill="#1c7f78" />
      <text x="9" y="14.5" fontSize="10" fontWeight="700" fill="#fffdf6">
        Marrowby Haywain
      </text>
      <text x="9" y="44" fontSize={size} fontWeight="700" fill="#1d2b2e">
        Carries 400 lb
      </text>
      <path d="M9 58h70M9 68h84" stroke="#b9c1bf" strokeWidth="3" />
    </g>
  );
  return (
    <svg viewBox="0 0 348 108" role="img" aria-labelledby={titleId}>
      <title id={titleId}>
        Two box labels side by side, the right one with larger type for the
        weight
      </title>
      <rect width="348" height="108" fill="#e4d9c4" />
      {label(16, 9)}
      {label(182, 14)}
    </svg>
  );
}

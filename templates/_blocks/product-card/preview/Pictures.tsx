/**
 * The preview's pictures, drawn here for it: an invented plant shop's
 * plants, each in a glazed pot of the color shown. One `<svg>` each, with
 * its own colors.
 */
import { useId } from 'react';

export type Plant = 'fern' | 'snake' | 'fig' | 'cactus';

const LEAVES: Record<Plant, { d: string; fill: string }[]> = {
  fern: [
    {
      d: 'M300 330 C220 300 150 220 130 130 C210 170 280 240 300 330 Z',
      fill: '#4d7c4a',
    },
    {
      d: 'M300 330 C380 300 450 220 470 130 C390 170 320 240 300 330 Z',
      fill: '#5b8c56',
    },
    {
      d: 'M300 330 C270 250 270 150 300 70 C330 150 330 250 300 330 Z',
      fill: '#6a9c62',
    },
    {
      d: 'M300 330 C240 320 170 290 120 240 C200 250 260 280 300 330 Z',
      fill: '#3f6b3f',
    },
    {
      d: 'M300 330 C360 320 430 290 480 240 C400 250 340 280 300 330 Z',
      fill: '#477547',
    },
  ],
  snake: [
    {
      d: 'M250 335 C230 250 236 150 262 80 C292 150 290 250 280 335 Z',
      fill: '#3f6b4c',
    },
    {
      d: 'M290 335 C290 230 310 130 344 60 C362 140 350 250 326 335 Z',
      fill: '#4d7c57',
    },
    {
      d: 'M326 335 C340 260 370 190 404 140 C408 210 388 280 362 335 Z',
      fill: '#5b8c63',
    },
    {
      d: 'M214 335 C200 280 198 220 210 170 C238 220 250 280 250 335 Z',
      fill: '#57845c',
    },
  ],
  fig: [
    { d: 'M296 335 L304 335 L306 150 L294 150 Z', fill: '#6b4a32' },
    {
      d: 'M300 190 C240 190 190 150 190 100 C250 96 300 130 300 190 Z',
      fill: '#3f6b3f',
    },
    {
      d: 'M300 170 C360 170 410 130 410 80 C350 76 300 110 300 170 Z',
      fill: '#4d7c4a',
    },
    {
      d: 'M300 260 C250 262 206 236 200 196 C252 190 296 214 300 260 Z',
      fill: '#5b8c56',
    },
    {
      d: 'M300 250 C350 252 394 226 400 186 C348 180 304 204 300 250 Z',
      fill: '#477547',
    },
    {
      d: 'M300 120 C276 96 276 56 300 30 C324 56 324 96 300 120 Z',
      fill: '#6a9c62',
    },
  ],
  cactus: [
    {
      d: 'M258 335 L258 150 C258 96 342 96 342 150 L342 335 Z',
      fill: '#4d7c57',
    },
    {
      d: 'M258 250 L214 250 C196 250 190 236 190 220 L190 180 C190 160 222 160 222 180 L222 218 L258 218 Z',
      fill: '#3f6b4c',
    },
    {
      d: 'M342 230 L386 230 C404 230 410 216 410 200 L410 150 C410 130 378 130 378 150 L378 198 L342 198 Z',
      fill: '#57845c',
    },
  ],
};

const LABELS: Record<Plant, string> = {
  fern: 'A fern',
  snake: 'A snake plant',
  fig: 'A small fig tree',
  cactus: 'A cactus',
};

/** A plant in a pot glazed `pot`, a `#rrggbb` color. */
export function Potted({
  plant,
  pot,
  glaze,
}: {
  plant: Plant;
  pot: string;
  glaze: string;
}) {
  const id = useId();
  const wall = `${id}-wall`;
  const shine = `${id}-shine`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 600 720"
      role="img"
      aria-label={`${LABELS[plant]} in a ${glaze.toLowerCase()} pot`}
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      <defs>
        <linearGradient id={wall} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6f2ec" />
          <stop offset="1" stopColor="#e8e1d6" />
        </linearGradient>
        <linearGradient id={shine} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.4" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <rect width="600" height="720" fill={`url(#${wall})`} />
      <ellipse
        cx="300"
        cy="622"
        rx="170"
        ry="16"
        fill="#000000"
        opacity="0.12"
      />
      <g transform="translate(0 110)">
        {LEAVES[plant].map((leaf, at) => (
          <path key={at} d={leaf.d} fill={leaf.fill} />
        ))}
        <path d="M190 330 L410 330 L384 510 L216 510 Z" fill={pot} />
        <path
          d="M190 330 L410 330 L384 510 L216 510 Z"
          fill={`url(#${shine})`}
        />
        <rect x="178" y="312" width="244" height="34" rx="8" fill={pot} />
        <rect
          x="178"
          y="312"
          width="244"
          height="34"
          rx="8"
          fill="#000000"
          opacity="0.12"
        />
      </g>
    </svg>
  );
}

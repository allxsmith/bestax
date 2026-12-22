/**
 * The preview's pictures, drawn here for it: an invented tea shop's tins
 * and a strainer. One `<svg>` each, with its own colors.
 */
import { useId } from 'react';

/** A tea tin with a band, in the color given (`#rrggbb`). */
export function Tin({ color, label }: { color: string; label: string }) {
  const id = useId();
  const wall = `${id}-wall`;
  const shine = `${id}-shine`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 400 400"
      role="img"
      aria-label={label}
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      <defs>
        <linearGradient id={wall} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f5f1ea" />
          <stop offset="1" stopColor="#e6dfd3" />
        </linearGradient>
        <linearGradient id={shine} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000000" stopOpacity="0.22" />
          <stop offset="0.35" stopColor="#ffffff" stopOpacity="0.25" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${wall})`} />
      <ellipse
        cx="200"
        cy="336"
        rx="110"
        ry="12"
        fill="#000000"
        opacity="0.14"
      />
      <rect x="110" y="110" width="180" height="224" rx="14" fill={color} />
      <rect
        x="110"
        y="110"
        width="180"
        height="224"
        rx="14"
        fill={`url(#${shine})`}
      />
      <rect x="102" y="84" width="196" height="40" rx="12" fill="#c9b27a" />
      <rect
        x="102"
        y="84"
        width="196"
        height="40"
        rx="12"
        fill={`url(#${shine})`}
      />
      <rect x="134" y="186" width="132" height="84" rx="8" fill="#f7f2e7" />
      <path
        d="M200 204 C182 216 182 240 200 252 C218 240 218 216 200 204 Z"
        fill={color}
      />
    </svg>
  );
}

/** A mesh strainer on a saucer. */
export function Strainer() {
  const id = useId();
  const wall = `${id}-wall`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 400 400"
      role="img"
      aria-label="A brass tea strainer"
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      <defs>
        <linearGradient id={wall} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f5f1ea" />
          <stop offset="1" stopColor="#e6dfd3" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${wall})`} />
      <ellipse cx="190" cy="300" rx="130" ry="22" fill="#ffffff" />
      <ellipse
        cx="190"
        cy="304"
        rx="130"
        ry="22"
        fill="#000000"
        opacity="0.08"
      />
      <path d="M100 200 C100 290 280 290 280 200 Z" fill="#c9a24b" />
      <path
        d="M120 214 L260 214 M130 236 L250 236 M150 258 L230 258 M150 204 L150 262 M190 204 L190 268 M230 204 L230 262"
        stroke="#8a6a25"
        strokeWidth="4"
        opacity="0.6"
      />
      <rect x="92" y="190" width="196" height="16" rx="8" fill="#b08a35" />
      <rect x="280" y="192" width="90" height="12" rx="6" fill="#b08a35" />
    </svg>
  );
}

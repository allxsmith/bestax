/**
 * The preview's picture, drawn here for it: an invented rain shell on a
 * hook, in the color picked. One `<svg>` that carries its own colors.
 */
import { useId } from 'react';

export function Shell({ color, label }: { color: string; label: string }) {
  const id = useId();
  const wall = `${id}-wall`;
  const fold = `${id}-fold`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 600 600"
      role="img"
      aria-label={label}
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      <defs>
        <linearGradient id={wall} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f0ea" />
          <stop offset="1" stopColor="#e4ddd2" />
        </linearGradient>
        <linearGradient id={fold} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000000" stopOpacity="0.2" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      <rect width="600" height="600" fill={`url(#${wall})`} />
      <rect x="120" y="70" width="360" height="12" rx="6" fill="#a2764d" />
      <path
        d="M300 82 L300 118"
        stroke="#7c5a3a"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <ellipse
        cx="300"
        cy="545"
        rx="150"
        ry="14"
        fill="#000000"
        opacity="0.12"
      />
      {/* The sleeves, then the body over them. */}
      <path
        d="M196 170 L110 420 L160 438 L226 260 Z M404 170 L490 420 L440 438 L374 260 Z"
        fill={color}
      />
      <path
        d="M196 170 L110 420 L160 438 L226 260 Z M404 170 L490 420 L440 438 L374 260 Z"
        fill="#000000"
        opacity="0.16"
      />
      <path
        d="M196 170 C230 130 370 130 404 170 L420 520 L180 520 Z"
        fill={color}
      />
      <path
        d="M196 170 C230 130 370 130 404 170 L420 520 L180 520 Z"
        fill={`url(#${fold})`}
      />
      {/* The hood, the zip and two pockets. */}
      <path
        d="M236 150 C240 96 360 96 364 150 C340 176 260 176 236 150 Z"
        fill={color}
      />
      <path
        d="M236 150 C240 96 360 96 364 150 C340 176 260 176 236 150 Z"
        fill="#000000"
        opacity="0.22"
      />
      <path
        d="M300 172 L300 520"
        stroke="#ffffff"
        strokeWidth="4"
        opacity="0.6"
      />
      <rect
        x="292"
        y="196"
        width="16"
        height="26"
        rx="4"
        fill="#ffffff"
        opacity="0.8"
      />
      <path
        d="M214 400 L262 388 M386 400 L338 388"
        stroke="#000000"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.3"
      />
    </svg>
  );
}

/**
 * The preview's picture, drawn here for it: an invented hand coffee
 * grinder on a counter. One `<svg>` that carries its own colors.
 */
import { useId } from 'react';

export function Grinder() {
  const id = useId();
  const wall = `${id}-wall`;
  const steel = `${id}-steel`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 400 400"
      role="img"
      aria-label="A hand coffee grinder with a wooden knob"
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      <defs>
        <linearGradient id={wall} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3efe8" />
          <stop offset="1" stopColor="#e3dccf" />
        </linearGradient>
        <linearGradient id={steel} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8e959e" />
          <stop offset="0.45" stopColor="#dfe3e8" />
          <stop offset="1" stopColor="#7a818a" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${wall})`} />
      <rect y="320" width="400" height="80" fill="#b98a5e" />
      <rect y="320" width="400" height="10" fill="#a2764d" />
      <ellipse
        cx="200"
        cy="324"
        rx="80"
        ry="10"
        fill="#000000"
        opacity="0.16"
      />
      <rect
        x="150"
        y="120"
        width="100"
        height="200"
        rx="14"
        fill={`url(#${steel})`}
      />
      <rect
        x="150"
        y="214"
        width="100"
        height="8"
        fill="#5c626a"
        opacity="0.5"
      />
      <rect x="164" y="100" width="72" height="24" rx="8" fill="#5c626a" />
      <path
        d="M200 100 L200 78 L290 78"
        fill="none"
        stroke="#5c626a"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="278" y="44" width="26" height="40" rx="12" fill="#9a6a3f" />
    </svg>
  );
}

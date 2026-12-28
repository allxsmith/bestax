// INTERNAL: deliberately not exported from src/index.ts. The glyphs the color
// mode controls draw when they aren't given any, so they need no icon font.

const glyphProps = {
  xmlns: 'http://www.w3.org/2000/svg',
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '1.5',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  width: '1em',
  height: '1em',
  focusable: 'false',
} as const;

/**
 * A sun, for light mode.
 *
 * @function
 * @returns {JSX.Element} The rendered SVG sun icon.
 */
export const SunIcon = () => (
  <svg {...glyphProps}>
    <circle cx="8" cy="8" r="3" />
    <path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3.05 3.05l1.06 1.06M11.89 11.89l1.06 1.06M3.05 12.95l1.06-1.06M11.89 4.11l1.06-1.06" />
  </svg>
);

/**
 * A crescent moon, for dark mode.
 *
 * @function
 * @returns {JSX.Element} The rendered SVG moon icon.
 */
export const MoonIcon = () => (
  <svg {...glyphProps}>
    <path d="M14 9.5A6.2 6.2 0 1 1 6.5 2a5 5 0 0 0 7.5 7.5z" />
  </svg>
);

/**
 * A computer's screen, for the system's mode.
 *
 * @function
 * @returns {JSX.Element} The rendered SVG screen icon.
 */
export const ScreenIcon = () => (
  <svg {...glyphProps}>
    <rect x="1.5" y="2.5" width="13" height="9" rx="1" />
    <path d="M8 11.5v3M5 14.5h6" />
  </svg>
);

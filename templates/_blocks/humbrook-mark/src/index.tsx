/**
 * Humbrook's mark: a small letter h whose arch runs on into a ripple. It was
 * drawn for this template by hand, with no logo or image as an input. On its
 * own it follows the page's color scheme. On its tile it brings its own
 * ground, for an app icon or a busy background.
 */
import './humbrook-mark.css';

const STEM = 'M14 10.5V53';
const RIPPLE =
  'M14 40C14 29 21 22.5 29.5 22.5S44 28.5 44 38C44 48 50 53.5 58 47';

export interface HumbrookMarkProps {
  /** Width and height, in pixels. */
  size?: number;
  /** Puts the mark on its rounded tile. */
  isTile?: boolean;
  /**
   * What a screen reader says. Leave it out where the name is written beside
   * the mark, which then hides from screen readers.
   */
  label?: string;
}

export function HumbrookMark({
  size = 32,
  isTile = false,
  label,
}: HumbrookMarkProps) {
  return (
    <svg
      className={`humbrook-mark${isTile ? ' is-tile' : ''}`}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      {...(label
        ? { role: 'img', 'aria-label': label }
        : { 'aria-hidden': true })}
    >
      {isTile && (
        <rect
          className="humbrook-mark-ground"
          width="64"
          height="64"
          rx="16.6"
        />
      )}
      <g
        transform={isTile ? 'translate(5.3 7.2) scale(0.78)' : undefined}
        fill="none"
        strokeWidth="9.5"
        strokeLinecap="round"
      >
        <path className="humbrook-mark-ripple" d={RIPPLE} />
        <path className="humbrook-mark-stem" d={STEM} />
      </g>
    </svg>
  );
}

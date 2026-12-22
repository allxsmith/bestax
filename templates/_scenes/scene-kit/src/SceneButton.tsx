/**
 * A mascot as a real button: it glows under the cursor and keyboard focus,
 * and a click plays its trick. The button carries `data-trick` while the
 * trick plays, which the scene's own motion rules answer, and a status line
 * tells screen readers what happened. Clicks during a trick are ignored, so
 * it always finishes. Under reduced motion the scene's trick rules stop with
 * the rest of its motion, so a click only brightens the glow, at once.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { palettes } from './palette';

/** How long a trick plays, which a scene's trick animations last too. */
export const TRICK_MS = 1400;

/**
 * The button's look, hoisted once into the page's head by React: no
 * border or fill of its own, and the glow on hover, focus and while the
 * trick plays. The focus ring is two bands: the page's strongest text color
 * against the button, which reads on a light page and a dark one, and the
 * glow color round it.
 */
const BUTTON_CSS = [
  '.bxs-button{display:block;width:100%;padding:0;border:0;border-radius:1rem;',
  'background:none;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
  '.bxs-button :is(.bxs,.bxs-still){transition:filter .4s ease}',
  '@media (prefers-reduced-motion:reduce){.bxs-button :is(.bxs,.bxs-still){transition:none}}',
  '.bxs-button:is(:hover,:focus-visible,[data-trick]) :is(.bxs,.bxs-still)',
  '{filter:drop-shadow(0 0 14px currentColor)}',
  '.bxs-button:focus-visible{outline:2px solid currentColor;outline-offset:2px;',
  'box-shadow:0 0 0 2px var(--bulma-text-strong,#0a0a0a)}',
  '.bxs-status{position:absolute;width:1px;height:1px;margin:-1px;padding:0;',
  'overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}',
].join('');

export interface SceneButtonProps {
  /** What a click does, as the button's name: "Turn the key". */
  label: string;
  /** What the status line says once the trick plays: "The key turns". */
  says: string;
  /** The glow's color: the scene palette's glow, the night palette's unless given. */
  glow?: string;
  /** Called as the trick starts. */
  onTrick?: () => void;
  className?: string;
  /** The scene the button shows. */
  children: ReactNode;
}

export function SceneButton({
  label,
  says,
  glow = palettes.night.glow,
  onTrick,
  className,
  children,
}: SceneButtonProps) {
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  function play() {
    if (playing) return;
    setPlaying(true);
    setStatus(says);
    onTrick?.();
    timerRef.current = setTimeout(() => {
      setPlaying(false);
      // Cleared, so the next trick changes the status line and is announced.
      setStatus('');
    }, TRICK_MS);
  }

  return (
    <>
      <style href="bxs-scene-button" precedence="default">
        {BUTTON_CSS}
      </style>
      <button
        type="button"
        className={['bxs-button', className].filter(Boolean).join(' ')}
        style={{ color: glow }}
        aria-label={label}
        data-trick={playing ? '' : undefined}
        onClick={play}
      >
        {children}
      </button>
      <span className="bxs-status" role="status">
        {status}
      </span>
    </>
  );
}

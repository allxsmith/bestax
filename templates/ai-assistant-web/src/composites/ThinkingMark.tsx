import type { ReactNode } from 'react';
import { Span } from '@allxsmith/bestax-bulma';
import { Pebble } from './Brand.tsx';

/**
 * A mark that squashes, stretches, leans and turns while the assistant
 * thinks, and rests otherwise. It takes any mark, an SVG, an image or an
 * Icon, since every move is a transform (the `thinking-mark` rules in
 * index.css). Under reduced motion it holds still, so put the word
 * "Thinking" beside it to carry the state.
 */
export function ThinkingMark({
  mark,
  isThinking = false,
  size = 18,
}: {
  /** What moves. Skimstone's pebble, unless you pass your own. */
  mark?: ReactNode;
  /** Moving while true, at rest otherwise. */
  isThinking?: boolean;
  /** Its width and height, in pixels. */
  size?: number;
}) {
  return (
    <Span
      className={isThinking ? 'thinking-mark is-thinking' : 'thinking-mark'}
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      aria-hidden="true"
      style={{ width: size, height: size }}
    >
      {mark ?? <Pebble size={size} />}
    </Span>
  );
}

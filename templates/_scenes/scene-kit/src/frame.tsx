/**
 * What every scene shares: its props, its ids, its root `<svg>` and the
 * motion every scene draws from.
 *
 * Motion is CSS only, and each element's own attributes draw the still
 * frame, so a scene that stops moving holds on a picture rather than a
 * blank. Under `prefers-reduced-motion: reduce` every animation in the scene
 * stops, and `still` leaves the motion rules out altogether and holds one
 * frame, whatever else on the page moves.
 */
import { useId, type CSSProperties, type ReactNode } from 'react';
import { paletteOf, type Palette, type PaletteName } from './palette';

/** The props every scene takes. */
export interface SceneProps {
  /** Varies the scene's details: where the stars fall, which windows are lit. */
  seed?: number;
  /**
   * Which picture a scene that draws a family of them shows, such as a house
   * or a cottage, by the names its block.json's `kinds` gives. Left out, it
   * draws its first. A scene with kinds narrows this to its own names, and a
   * scene without them ignores it.
   */
  kind?: string;
  /** The colors to paint with, by name or given in full. */
  palette?: PaletteName | Palette;
  /** One still frame, which holds beside a scene that moves too. */
  still?: boolean;
  /**
   * How the picture fills its box: `contain` takes the box's width and the
   * picture's own shape, and `cover` fills the box's width and height,
   * cropping the picture's edges, which every scene keeps calm. A box the
   * scene covers needs a height of its own.
   */
  fit?: 'contain' | 'cover';
  /**
   * What a screen reader says. Each scene has a plain default. An empty
   * string marks the picture as decoration and hides it from screen readers,
   * for one whose words are already on the page beside it.
   */
  label?: string;
  /**
   * How every id the drawing defines starts. Left out, each scene on a page
   * gets its own, so two scenes' gradients never cross.
   */
  idPrefix?: string;
  className?: string;
  style?: CSSProperties;
}

/** A scene's ids: `id('sky')` to define one, `url('sky')` to paint with it. */
export interface SceneIds {
  id: (part: string) => string;
  url: (part: string) => string;
}

/**
 * The ids for a scene called `name`: from `idPrefix` when given, else from
 * React's useId, kept to letters, digits, `-` and `_` so an id is a plain
 * name in `url(#...)` too.
 */
export function useSceneIds(name: string, idPrefix?: string): SceneIds {
  const generated = useId().replace(/[^A-Za-z0-9_-]/g, '');
  const prefix = idPrefix ?? `${name}-${generated}`;
  return {
    id: part => `${prefix}-${part}`,
    url: part => `url(#${prefix}-${part})`,
  };
}

/**
 * The kind a scene with kinds draws: `kind` when `kinds`, its sentence for
 * each kind in its block.json's order, has it, else the first, its default.
 */
export function kindOf<K extends string>(
  kinds: Readonly<Record<K, string>>,
  kind?: string
): K {
  const names = Object.keys(kinds) as K[];
  return names.find(name => name === kind) ?? names[0];
}

/** The palette a scene paints with: the one asked for, else its own. */
export const paletteFor = (props: SceneProps, fallback: PaletteName): Palette =>
  paletteOf(props.palette ?? fallback);

/**
 * The motion every scene can use, by class: `bxs-twinkle` dims and comes
 * back, `bxs-bob` floats up and down, `bxs-drift` sways sideways, `bxs-rise`
 * lifts and fades like steam, and `bxs-pulse` swells a glow. Each element
 * staggers its own with an `animation-delay`. A `<style>` inside an inline SVG
 * reaches the whole page, so the rules are scoped to `.bxs`, which a moving
 * scene's root carries and a still one's doesn't.
 */
export const MOTION = [
  '.bxs .bxs-twinkle{animation:bxs-twinkle 3.6s ease-in-out infinite}',
  '.bxs .bxs-bob{animation:bxs-bob 6s ease-in-out infinite}',
  '.bxs .bxs-drift{animation:bxs-drift 16s ease-in-out infinite}',
  '.bxs .bxs-rise{animation:bxs-rise 4.5s ease-out infinite}',
  '.bxs .bxs-pulse{animation:bxs-pulse 5s ease-in-out infinite}',
  '.bxs .bxs-bob,.bxs .bxs-rise,.bxs .bxs-pulse{transform-box:fill-box;transform-origin:center}',
  '@keyframes bxs-twinkle{0%,100%{opacity:1}50%{opacity:.3}}',
  '@keyframes bxs-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}',
  '@keyframes bxs-drift{0%,100%{transform:translateX(0)}50%{transform:translateX(24px)}}',
  '@keyframes bxs-rise{0%{opacity:0;transform:translateY(14px) scale(.85)}35%{opacity:1}100%{opacity:0;transform:translateY(-26px) scale(1.15)}}',
  '@keyframes bxs-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.6;transform:scale(1.08)}}',
  '@media (prefers-reduced-motion:reduce){.bxs,.bxs *{animation:none!important;transition:none!important}}',
].join('');

export interface SceneFrameProps extends SceneProps {
  /** The scene's name, which every class it styles starts with. */
  name: string;
  /** The drawing's own size, which its viewBox gives. */
  width: number;
  height: number;
  /** The scene's own motion rules, scoped to `.bxs-<name>`. */
  motion?: string;
  children: ReactNode;
}

/**
 * The root of every scene: an `<svg>` with `role="img"` and its label, or
 * hidden from screen readers when the label is an empty string. Its viewBox
 * sizes it to the width of its box, and it carries the motion rules unless
 * the scene is still. The drawing sits in an inner `<svg>` the size of the
 * viewBox, which clips it there: a glow a scene lets run past its edge would
 * otherwise show in the margin a box of another shape leaves round it.
 *
 * A moving scene's rules reach the whole page, and each one starts at a class
 * on a moving scene's root: `bxs` for the kit's, `bxs-<name>` for the scene's
 * own. A still scene's root carries `bxs-still` in their place, so none match
 * inside it.
 */
export function SceneFrame({
  name,
  width,
  height,
  label,
  still = false,
  fit = 'contain',
  motion = '',
  className,
  style,
  children,
}: SceneFrameProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio={fit === 'cover' ? 'xMidYMid slice' : 'xMidYMid meet'}
      {...(label === ''
        ? { 'aria-hidden': true }
        : { role: 'img', 'aria-label': label })}
      className={[still ? 'bxs-still' : `bxs bxs-${name}`, className]
        .filter(Boolean)
        .join(' ')}
      style={{
        display: 'block',
        width: '100%',
        height: fit === 'cover' ? '100%' : 'auto',
        ...style,
      }}
    >
      {still ? null : <style>{MOTION + motion}</style>}
      <svg width={width} height={height} overflow="hidden">
        {children}
      </svg>
    </svg>
  );
}

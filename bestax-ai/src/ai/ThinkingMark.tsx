import React, {
  forwardRef,
  isValidElement,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  classNames,
  mergeBulmaStyles,
  prefixedClassNames,
  useBulmaClasses,
  useConfig,
  useIsHydrated,
  useMergedRef,
  usePrefersReducedMotion,
  usePrefixedClassNames,
  type BulmaClassesProps,
  type validColors,
} from '@allxsmith/bestax-bulma';
import { onFrame } from '../internal/thinkingMark/clock';
import {
  canMeasurePaths,
  centroid,
  flowPoints,
  lerpPoints,
  mixColor,
  pairLayers,
  prepareShapes,
  toPath,
  type MorphPair,
  type MorphShape,
  type Points,
} from '../internal/thinkingMark/morph';

/**
 * A way the mark moves. Any set of them runs at once: `spin` turns it all
 * the way round, `turn` rocks it from side to side, `squish` presses it
 * wide then tall, `pop-y` hops it upward and `pop-x` springs it sideways,
 * `collapse` shrinks it to a dot and back, `pulse` swells it a little,
 * `fade` and `blur` take it faint or soft and back, `fuzz` roughens its
 * edges, `fan` opens faint copies of it from below like a hand of cards,
 * and `flow` ripples the outline of a shape.
 */
export type ThinkingMarkEffect =
  | 'spin'
  | 'turn'
  | 'squish'
  | 'pop-y'
  | 'pop-x'
  | 'collapse'
  | 'pulse'
  | 'fade'
  | 'blur'
  | 'fuzz'
  | 'fan'
  | 'flow';

/**
 * How one frame of a series becomes the next: `morph` changes one shape's
 * outline into the next's, `goo` melts the two together, `blur` takes one
 * out of focus as the other comes in, and `swap` shrinks one away and pops
 * the next in.
 */
export type ThinkingMarkTransition = 'morph' | 'goo' | 'blur' | 'swap';

/** One path of a shape. */
export interface ThinkingMarkPath {
  /** The path's outline, as an SVG path's `d`: one closed outline. */
  d: string;
  /**
   * Its fill. Two six-digit hex colors mix as one shape becomes the next.
   * @defaultValue 'currentColor'
   */
  fill?: string;
}

/**
 * A mark as paths, which is what lets it change shape: `morph` takes one
 * shape's paths into the next's, in order, and `flow` ripples them.
 */
export interface ThinkingMarkShape {
  /**
   * The box the paths are drawn in, as an SVG's `viewBox`, such as
   * `'0 0 24 24'`. Shapes in a series can each have their own: a morph is
   * drawn in the first shape's, with the others fitted into it.
   */
  viewBox: string;
  /**
   * The paths, back to front. Shapes in a series match path for path, and a
   * shape with fewer grows the rest from the center of its last one.
   */
  paths: ThinkingMarkPath[];
}

/**
 * One frame of the mark: an image's URL, a shape, or an element such as an
 * inline `<svg>`.
 */
export type ThinkingMarkFrame = string | ThinkingMarkShape | React.ReactElement;

/**
 * Props for the ThinkingMark component. The helper props and the other
 * attributes land on the root, a `span`.
 */
export interface ThinkingMarkProps
  extends
    Omit<React.HTMLAttributes<HTMLSpanElement>, 'color' | 'children'>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Additional CSS classes to apply. */
  className?: string | undefined;
  /**
   * The mark as one image: its URL. It's your own art, such as your logo,
   * and is loaded as given, so it's not for an address a model wrote.
   */
  src?: string;
  /**
   * The mark as an element, such as an inline `<svg>` or an `Icon`. It's
   * decoration, so give it no name. `src` and `frames` come before it.
   */
  children?: React.ReactNode;
  /**
   * The mark as a series: image URLs, shapes or elements, shown one after
   * another, each becoming the next by the `transition`. One shape on its
   * own is the way to give a single mark that `flow` can ripple. It comes
   * before `src` and `children`.
   */
  frames?: readonly ThinkingMarkFrame[];
  /**
   * How the mark moves: any set of effects, which run together. An empty
   * list leaves a series changing frames and nothing else. `flow` needs
   * shapes, and does nothing to an image or an element.
   * @defaultValue ['squish', 'turn']
   */
  effects?: readonly ThinkingMarkEffect[];
  /**
   * How a frame of a series becomes the next. `morph` needs every frame to
   * be a shape, and a series with an image or an element in it, or a
   * browser that can't measure a path, gets `goo` instead.
   */
  transition?: ThinkingMarkTransition;
  /**
   * How long one loop of the effects takes, in milliseconds. A shorter one
   * than 1000 is taken as 1000, so nothing flashes.
   */
  duration?: number;
  /**
   * How long each frame of a series has, in milliseconds, its change into
   * the next included. A shorter one than 500 is taken as 500.
   * @defaultValue half of `duration`
   */
  interval?: number;
  /**
   * Whether the mark is moving. Set to `false`, it finishes the loop it's
   * in, goes back to the first frame and holds still there.
   */
  isActive?: boolean;
  /** The mark's size, on Icon's scale. */
  size?: 'small' | 'medium' | 'large' | undefined;
  /**
   * Names the mark, such as "Thinking", for one that stands on its own: it
   * gets `role="img"` and this name. Left out, the mark is decoration and
   * hidden from assistive technology, since the text beside it says what's
   * happening.
   */
  label?: string;
  /** Text color helper, which a shape filled with `currentColor` takes. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Background color helper. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
}

/** The effects a layer draws, outermost first. */
const LAYERS = [
  // The filters go around everything.
  'fade',
  'blur',
  'fuzz',
  // The scales stay on the screen's axes, so a squish is still a squash
  // while the mark turns inside it.
  'squish',
  'pop-y',
  'pop-x',
  'collapse',
  'pulse',
  'turn',
  'spin',
] as const;
const FAN_COPIES = ['a', 'b', 'c', 'd'] as const;
const DEFAULT_EFFECTS: readonly ThinkingMarkEffect[] = ['squish', 'turn'];

const DEFAULT_DURATION = 3200;
const MIN_DURATION = 1000;
const MIN_INTERVAL = 500;
/** The share of a frame's time its change into the next takes. */
const CHANGE_SHARE = 0.6;
/** How often the fuzz takes a new grain, in milliseconds. */
const FUZZ_STEP = 110;
/** The size the script draws for where the box can't be measured. */
const FALLBACK_SIZE = 24;
/** The name every keyframe set of the mark's starts with. */
const KEYFRAMES = 'thinking-mark-';

const atLeast = (value: number | undefined, least: number, initial: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.max(least, value)
    : initial;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (p: number) =>
  p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
/** Past its end and back, for a frame that pops in. */
const overshoot = (p: number) =>
  1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2);

const isShape = (frame: unknown): frame is ThinkingMarkShape =>
  typeof frame === 'object' &&
  frame !== null &&
  !isValidElement(frame) &&
  Array.isArray((frame as ThinkingMarkShape).paths);

const fillOf = (shape: MorphShape, layer: number) =>
  shape.paths[Math.min(layer, shape.paths.length - 1)]?.fill || 'currentColor';

/** A shape as an SVG, with a path for each of `layers` when it morphs. */
const ShapeArt = ({
  shape,
  layers,
}: {
  shape: MorphShape;
  layers?: number;
}) => (
  <svg viewBox={shape.viewBox} aria-hidden="true" focusable="false">
    {Array.from({ length: layers ?? shape.paths.length }, (_, layer) => (
      <path
        key={layer}
        data-layer={layers === undefined ? undefined : layer}
        d={shape.paths[layer]?.d ?? ''}
        fill={fillOf(shape, layer)}
      />
    ))}
  </svg>
);

const FrameArt = ({ frame }: { frame: unknown }) => {
  if (isShape(frame)) return <ShapeArt shape={frame} />;
  if (typeof frame === 'string') {
    return <img src={frame} alt="" draggable={false} />;
  }
  return <>{frame as React.ReactNode}</>;
};

/**
 * The `ThinkingMark` component animates your logo while the assistant thinks, with effects that combine and a series of frames that change shape from one to the next.
 *
 * Give it one image (`src`), an element (`children`) or a series
 * (`frames`). The `effects` run together, so a few of them give many looks,
 * and a series changes frame by its `transition`: frames given as shapes
 * truly change shape, and images melt, blur or swap. `duration` sets a
 * loop's length and `interval` a frame's. Setting `isActive` to `false`
 * lets it finish its loop and settle on the first frame.
 *
 * It's decoration unless it has a `label`, and under
 * `prefers-reduced-motion: reduce` it holds still on its first frame, so the
 * text beside it carries the state.
 *
 * The mark's motion comes from the AI kit's stylesheet, so load
 * `@allxsmith/bestax-ai/bestax-ai.css` after bestax-bulma's.
 *
 * @function
 * @param {ThinkingMarkProps} props - Props for the ThinkingMark component.
 * @returns {JSX.Element} The rendered mark.
 *
 * @example
 * // Your logo, moving while a reply is on its way.
 * <ThinkingMark src="/logo.svg" isActive={status === 'streaming'} />
 *
 * @example
 * // A spinning, pulsing mark that names itself.
 * <ThinkingMark src="/logo.svg" effects={['spin', 'pulse']} label="Thinking" />
 */
export const ThinkingMark = forwardRef<HTMLSpanElement, ThinkingMarkProps>(
  function ThinkingMark(
    {
      src,
      children,
      frames,
      effects = DEFAULT_EFFECTS,
      transition = 'morph',
      duration = DEFAULT_DURATION,
      interval,
      isActive = true,
      size,
      label,
      className,
      textColor,
      bgColor,
      style,
      ...props
    },
    ref
  ) {
    const list: readonly unknown[] = frames?.length
      ? frames
      : [src ? src : children];
    const count = list.length;
    const loop = atLeast(duration, MIN_DURATION, DEFAULT_DURATION);
    const frameTime = atLeast(interval, MIN_INTERVAL, loop / 2);

    const has = (name: ThinkingMarkEffect) => effects.includes(name);
    const hasFuzz = has('fuzz');
    const hasFlow = has('flow');

    // The shapes by what they hold, so a `frames` array written inline, new
    // on each render, isn't measured again each time.
    const shapesKey = list.every(isShape)
      ? JSON.stringify(
          list.map(shape => ({
            viewBox: shape.viewBox,
            paths: shape.paths.map(({ d, fill }) => ({ d, fill })),
          }))
        )
      : '';
    const shapes = useMemo(
      () => (shapesKey ? (JSON.parse(shapesKey) as MorphShape[]) : null),
      [shapesKey]
    );

    // Whether the page can measure a path is read once it has hydrated, so
    // the first render is the server's.
    const hydrated = useIsHydrated();
    const measurable = useMemo(
      () => !hydrated || canMeasurePaths(),
      [hydrated]
    );
    const morphs =
      !!shapes && measurable && (count > 1 ? transition === 'morph' : hasFlow);
    const change: Exclude<ThinkingMarkTransition, 'morph'> | null =
      count > 1 && !morphs
        ? transition === 'morph'
          ? 'goo'
          : transition
        : null;
    const flows = morphs && hasFlow;
    const scripted = morphs || change !== null || hasFuzz;
    const layerCount = shapes
      ? Math.max(...shapes.map(shape => shape.paths.length))
      : 0;

    const reducedMotion = usePrefersReducedMotion();
    // A mark told to stop finishes what it's in first: the effects their
    // cycle, and the script its own, each of which says when it's done.
    const [stop, setStop] = useState({
      isActive,
      effects: !isActive,
      script: !isActive,
    });
    if (stop.isActive !== isActive) {
      setStop({ isActive, effects: false, script: false });
    }
    const still =
      reducedMotion ||
      (!isActive && stop.effects && (stop.script || !scripted));

    const rootRef = useRef<HTMLSpanElement>(null);
    const setRootRef = useMergedRef(rootRef, ref);
    // An id a `url(#…)` can name as it is.
    const id = useId().replace(/[^a-zA-Z0-9]/g, '');
    const filterId = `thinking-mark-${id}`;

    // Stopping: each effect runs to the end of the cycle it's in, where the
    // mark is at rest, so it settles without a jump.
    useEffect(() => {
      const root = rootRef.current;
      if (isActive || still || !root) return undefined;
      let live = true;
      const done = () => {
        if (live) setStop(now => ({ ...now, effects: true }));
      };
      const running =
        typeof root.getAnimations === 'function'
          ? root
              .getAnimations({ subtree: true })
              .filter(animation =>
                String(
                  (animation as Partial<CSSAnimation>).animationName
                ).startsWith(KEYFRAMES)
              )
          : [];
      for (const animation of running) {
        const cycle = animation.effect?.getComputedTiming().currentIteration;
        animation.effect?.updateTiming({ iterations: (cycle ?? 0) + 1 });
      }
      // An animation that's taken away before it ends is done too.
      Promise.all(running.map(animation => animation.finished)).then(
        done,
        done
      );
      return () => {
        live = false;
        // Told to move again before it settled, it goes on from where it is.
        for (const animation of running) {
          animation.effect?.updateTiming({ iterations: Infinity });
        }
      };
    }, [isActive, still]);

    const startRef = useRef<number | null>(null);

    // What CSS can't draw: one shape becoming another, a series changing
    // frames, and the fuzz's grain.
    useEffect(() => {
      const root = rootRef.current;
      if (!root || !scripted) return undefined;
      const all = (selector: string) =>
        Array.from(root.querySelectorAll<HTMLElement | SVGElement>(selector));
      const box = root.offsetWidth || FALLBACK_SIZE;
      const prepared = morphs && shapes ? prepareShapes(shapes) : null;
      const pairs = new Map<string, MorphPair[]>();
      const scratch: Points[] = [];
      const changeTime = frameTime * CHANGE_SHARE;
      const holdTime = frameTime - changeTime;

      const paintShapes = (
        from: number,
        to: number,
        p: number,
        phase: number | null
      ) => {
        if (!prepared || !shapes) return;
        const held = p === 0 && phase === null;
        const layers = held ? null : pairLayers(pairs, prepared, from, to);
        // The outermost outline's middle, as it is now, is the flow's.
        let center: [number, number] = [0, 0];
        for (let layer = 0; layer < layerCount; layer++) {
          let d: string;
          let fill: string;
          if (layers) {
            const pair = layers[layer];
            let points = lerpPoints(
              pair.from,
              pair.to,
              p,
              (scratch[layer] ??= new Float64Array(pair.from.length))
            );
            if (layer === 0) center = centroid(points);
            if (phase !== null) points = flowPoints(points, phase, center);
            d = toPath(points);
            fill = mixColor(pair.fromFill, pair.toFill, p);
          } else {
            // A frame that's holding still is drawn as it was given, unless
            // its box isn't the one the morph is drawn in.
            const given =
              shapes[from].viewBox === shapes[0].viewBox
                ? shapes[from].paths[layer]?.d
                : undefined;
            d = given ?? toPath(prepared[from][layer].pts);
            fill = prepared[from][layer].fill;
          }
          for (const path of all(`path[data-layer="${layer}"]`)) {
            path.setAttribute('d', d);
            path.setAttribute('fill', fill);
          }
        }
      };

      const paintFrames = (from: number, to: number, p: number) => {
        const eased = ease(p);
        const moving = p > 0 && p < 1;
        const shown = p >= 1 ? to : from;
        for (let index = 0; index < count; index++) {
          let opacity = index === shown ? 1 : 0;
          let filter = '';
          let transform = '';
          if (moving && (index === from || index === to)) {
            const leaving = index === from;
            if (change === 'swap') {
              // One shrinks away in the first half, and the next pops in.
              const out = clamp(p * 2);
              const into = clamp(p * 2 - 1);
              if (leaving) {
                opacity = out < 1 ? 1 : 0;
                transform = `scale(${(1 - out * out).toFixed(4)}) rotate(${(-50 * out).toFixed(2)}deg)`;
              } else {
                opacity = into > 0 ? 1 : 0;
                transform = `scale(${overshoot(into).toFixed(4)}) rotate(${(50 * (1 - into)).toFixed(2)}deg)`;
              }
            } else {
              opacity = leaving ? 1 - eased : eased;
              if (change === 'blur') {
                const soft = box * 0.09 * (leaving ? eased : 1 - eased);
                filter = `blur(${soft.toFixed(2)}px)`;
                transform = `scale(${(leaving ? 1 - 0.1 * eased : 1.1 - 0.1 * eased).toFixed(4)})`;
              }
            }
          }
          for (const frame of all(`[data-frame="${index}"]`)) {
            frame.style.opacity = String(opacity);
            frame.style.filter = filter;
            frame.style.transform = transform;
          }
        }
        if (change === 'goo') {
          const spread = box * 0.055 * Math.sin(Math.PI * p);
          for (const blur of all('feGaussianBlur')) {
            blur.setAttribute('stdDeviation', spread.toFixed(2));
          }
          for (const group of all('[data-frames]')) {
            group.style.filter = moving ? `url(#${filterId}-goo)` : '';
          }
        }
      };

      const paintFuzz = (time: number, amount: number) => {
        for (const map of all('feDisplacementMap')) {
          map.setAttribute('scale', (box * 0.11 * amount).toFixed(2));
        }
        for (const noise of all('feTurbulence')) {
          // The grain keeps its size against the mark's, whatever that is.
          noise.setAttribute('baseFrequency', (4.2 / box).toFixed(4));
          noise.setAttribute('seed', String(Math.floor(time / FUZZ_STEP) % 40));
        }
      };

      /** The mark at `time` into its motion, with the series as given. */
      const paint = (
        time: number,
        from: number,
        to: number,
        p: number,
        cycling: boolean
      ) => {
        const phase = cycling ? (time % loop) / loop : 0;
        if (hasFuzz) {
          paintFuzz(
            time,
            cycling ? 0.5 - 0.5 * Math.cos(2 * Math.PI * phase) : 0
          );
        }
        if (morphs) {
          paintShapes(from, to, ease(p), flows && cycling ? phase : null);
        } else if (change) {
          paintFrames(from, to, p);
        }
      };
      const rest = () => paint(0, 0, 0, 0, false);

      if (still) {
        startRef.current = null;
        rest();
        return undefined;
      }

      const start = (startRef.current ??= performance.now());
      /** Where the series is at `time`: between which frames, and how far. */
      const seriesAt = (time: number) => {
        const from = Math.floor(time / frameTime) % count;
        const into = time % frameTime;
        return {
          from,
          to: (from + 1) % count,
          p: into < holdTime ? 0 : (into - holdTime) / changeTime,
        };
      };
      // Once told to stop: when the cycle the fuzz and the flow are in
      // ends, and when and from which frame the series heads back to the
      // first.
      let ending: { cycle: number; home: number; from: number } | null = null;
      let over = false;

      const stopFrame = onFrame(now => {
        if (over) return;
        const time = Math.max(0, now - start);
        const at = count > 1 ? seriesAt(time) : { from: 0, to: 0, p: 0 };
        if (isActive) {
          paint(time, at.from, at.to, at.p, true);
          return;
        }
        if (!ending) {
          // A change under way finishes before the series turns back.
          const changing = at.p > 0;
          ending = {
            cycle: hasFuzz || flows ? Math.ceil(time / loop) * loop : time,
            home: changing
              ? (Math.floor(time / frameTime) + 1) * frameTime
              : time,
            from: changing ? at.to : at.from,
          };
        }
        const cycling = time < ending.cycle;
        let from = at.from;
        let to = at.to;
        let p = at.p;
        let home = true;
        if (count > 1 && time >= ending.home) {
          from = ending.from;
          to = 0;
          p = from === 0 ? 1 : clamp((time - ending.home) / changeTime);
          home = p >= 1;
        } else if (count > 1) {
          home = false;
        }
        if (home && !cycling) {
          over = true;
          rest();
          setStop(current => ({ ...current, script: true }));
          return;
        }
        if (home) paint(time, 0, 0, 0, true);
        else paint(time, from, to, p, cycling);
      });
      return stopFrame;
    }, [
      scripted,
      still,
      isActive,
      morphs,
      shapes,
      change,
      count,
      layerCount,
      hasFuzz,
      flows,
      loop,
      frameTime,
      filterId,
    ]);

    const { bulmaHelperClasses, bulmaHelperStyles, rest } = useBulmaClasses({
      color: textColor,
      backgroundColor: bgColor,
      ...props,
    });
    const rootClasses = usePrefixedClassNames('thinking-mark', {
      [`is-${size}`]: size,
      'is-active': isActive,
    });
    const { classPrefix } = useConfig();
    const pcn = (...args: Parameters<typeof classNames>) =>
      prefixedClassNames(classPrefix, ...args);

    const art = (
      <span className={pcn('thinking-mark-frames')} data-frames="">
        {morphs && shapes ? (
          <span className={pcn('thinking-mark-frame')}>
            <ShapeArt shape={shapes[0]} layers={layerCount} />
          </span>
        ) : (
          list.map((frame, index) => (
            <span
              key={index}
              className={pcn('thinking-mark-frame')}
              data-frame={count > 1 ? index : undefined}
              // The script takes it from here, and React writes it once.
              style={count > 1 ? { opacity: index === 0 ? 1 : 0 } : undefined}
            >
              <FrameArt frame={frame} />
            </span>
          ))
        )}
      </span>
    );

    let node = (
      <>
        {has('fan') &&
          !still &&
          FAN_COPIES.map(copy => (
            <span
              key={copy}
              className={pcn(
                'thinking-mark-fan',
                `is-fan-${copy}`,
                'is-running'
              )}
            >
              {art}
            </span>
          ))}
        {art}
      </>
    );
    // Innermost first, so the list reads from the outside in.
    for (const name of [...LAYERS].reverse()) {
      if (!has(name)) continue;
      node = (
        <span
          className={pcn('thinking-mark-layer', !still && `is-${name}`)}
          style={
            name === 'fuzz' && !still
              ? { filter: `url(#${filterId}-fuzz)` }
              : undefined
          }
        >
          {node}
        </span>
      );
    }

    return (
      <span
        ref={setRootRef}
        className={classNames(rootClasses, bulmaHelperClasses, className)}
        style={
          {
            ...mergeBulmaStyles(bulmaHelperStyles, style),
            '--bulma-thinking-mark-duration': `${loop}ms`,
          } as React.CSSProperties
        }
        role={label ? 'img' : undefined}
        aria-label={label || undefined}
        aria-hidden={label ? undefined : true}
        {...rest}
      >
        {(hasFuzz || change === 'goo') && (
          <svg
            className={pcn('thinking-mark-defs')}
            aria-hidden="true"
            focusable="false"
          >
            {hasFuzz && (
              <filter
                id={`${filterId}-fuzz`}
                x="-25%"
                y="-25%"
                width="150%"
                height="150%"
              >
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.045"
                  numOctaves="2"
                  seed="1"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  scale="0"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            )}
            {change === 'goo' && (
              <filter
                id={`${filterId}-goo`}
                x="-25%"
                y="-25%"
                width="150%"
                height="150%"
                colorInterpolationFilters="sRGB"
              >
                <feGaussianBlur in="SourceGraphic" stdDeviation="0" />
                <feColorMatrix
                  type="matrix"
                  values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -8"
                />
              </filter>
            )}
          </svg>
        )}
        {node}
      </span>
    );
  }
);

ThinkingMark.displayName = 'ThinkingMark';

export default ThinkingMark;

/**
 * Skies and the small lights in them: the field a scene sits on, a seeded
 * scatter of stars, and the four-point sparkle the brightest ones wear.
 */
import { n } from './numbers';
import type { Palette } from './palette';
import { scatter, type Box, type ScatterOptions } from './random';
import type { SceneIds } from './frame';
import { Linear, Radial } from './paint';

/**
 * The field: the palette's three colors top to bottom, with a soft pool of
 * the glow color low on one side and of the body color high on the other,
 * so a flat sky has depth. Its gradients are `field`, `field-glow` and
 * `field-body`.
 */
export function Field({
  ids,
  palette,
  width,
  height,
}: {
  ids: SceneIds;
  palette: Palette;
  width: number;
  height: number;
}) {
  const glowStrength = palette.dark ? 0.2 : 0.12;
  const bodyStrength = palette.dark ? 0.32 : 0.1;
  return (
    <g>
      <defs>
        <Linear
          id={ids.id('field')}
          stops={[
            [0, palette.field[0]],
            [0.6, palette.field[1]],
            [1, palette.field[2]],
          ]}
        />
        <Radial
          id={ids.id('field-glow')}
          stops={[
            [0, palette.glow, glowStrength],
            [1, palette.glow, 0],
          ]}
        />
        <Radial
          id={ids.id('field-body')}
          stops={[
            [0, palette.body[0], bodyStrength],
            [1, palette.body[0], 0],
          ]}
        />
      </defs>
      <rect width={width} height={height} fill={ids.url('field')} />
      <ellipse
        cx={n(width * 0.16)}
        cy={n(height * 0.86)}
        rx={n(width * 0.5)}
        ry={n(height * 0.6)}
        fill={ids.url('field-glow')}
      />
      <ellipse
        cx={n(width * 0.86)}
        cy={n(height * 0.14)}
        rx={n(width * 0.46)}
        ry={n(height * 0.55)}
        fill={ids.url('field-body')}
      />
    </g>
  );
}

/**
 * A four-point sparkle with curved sides, centred on (x, y), `size` from its
 * centre to each point. Its own `transform` places it, so a class that
 * animates a transform, such as `bxs-pulse`, goes on a group round it.
 */
export function Sparkle({
  x,
  y,
  size,
  color,
  className,
  delay,
}: {
  x: number;
  y: number;
  size: number;
  color: string;
  className?: string;
  delay?: number;
}) {
  const s = n(size);
  const w = n(size * 0.18);
  return (
    <path
      className={className}
      style={delay === undefined ? undefined : { animationDelay: `${delay}s` }}
      transform={`translate(${n(x)} ${n(y)})`}
      d={`M0 ${-s}Q${w} ${-w} ${s} 0Q${w} ${w} 0 ${s}Q${-w} ${w} ${-s} 0Q${-w} ${-w} 0 ${-s}Z`}
      fill={color}
    />
  );
}

/**
 * A scatter of stars over `box`, placed from `seed`: most pale, a few warm,
 * a few in the glow color. One in four twinkles unless `twinkle` is off, and
 * the largest wear a sparkle.
 */
export function Stars({
  seed,
  count,
  box,
  palette,
  twinkle = true,
  options,
}: {
  seed: number;
  count: number;
  box: Box;
  palette: Palette;
  twinkle?: boolean;
  options?: ScatterOptions;
}) {
  const specks = scatter(seed, count, box, options);
  const largest = (options?.r?.[1] ?? 1.8) * 0.85;
  return (
    <g>
      {specks.map((s, i) => {
        const color =
          s.tint > 0.9
            ? palette.warm
            : s.tint > 0.8
              ? palette.glow
              : palette.pale;
        const moving = twinkle && i % 4 === 0;
        if (s.r >= largest) {
          return (
            <Sparkle
              key={i}
              x={s.x}
              y={s.y}
              size={s.r * 3.2}
              color={color}
              className={moving ? 'bxs-twinkle' : undefined}
              delay={moving ? s.delay : undefined}
            />
          );
        }
        return (
          <circle
            key={i}
            className={moving ? 'bxs-twinkle' : undefined}
            style={moving ? { animationDelay: `${s.delay}s` } : undefined}
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill={color}
            opacity={n(0.55 + s.tint * 0.45)}
          />
        );
      })}
    </g>
  );
}

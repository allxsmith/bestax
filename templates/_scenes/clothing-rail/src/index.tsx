/**
 * Clothing rail: a brass rail of garments in a shop's fitting corner, for a
 * fashion store's hero. A long coat, a dress and a knit hang behind an
 * overshirt with two chest pockets, which hangs at the front, a little
 * larger. An arched window on the left lets a beam of light across the
 * floor, a plant stands in a pot beneath it, and a bench on the right holds
 * a stack of folded knits. The overshirt is the hero and a mascot: every
 * garment sways a little on its hanger and motes drift in the light, and its
 * trick, in a SceneButton, swings the overshirt. It is drawn five to four.
 * The garments keep their own colors in every palette, mixed a little toward
 * the palette's field. The seed turns the plant's leaves and scatters the
 * motes and the stars in the window.
 */
import {
  Field,
  Glow,
  Linear,
  SceneFrame,
  Stars,
  between,
  mix,
  n,
  paletteFor,
  random,
  rim,
  roundRect,
  shade,
  subSeed,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 800;
const H = 640;

/** The floor's far edge, and the height the rail hangs at. */
const FLOOR = 520;
const RAIL = 130;

/** The rail's brass, light to deep. */
const BRASS = ['#f0cf85', '#c99a45', '#8a6224'] as const;

/** The garments' own colors. */
const CLOTH = {
  clay: '#c9694a',
  oat: '#dcc9a4',
  sage: '#7f9a78',
  slate: '#465a7c',
} as const;

/** The window's glass, as a path: straight sides under a round arch. */
const GLASS = 'M70 340V160A90 90 0 0 1 250 160V340Z';

/** Each garment's outline, drawn from the middle of its shoulders. */
const SHAPES = {
  dress: 'M-14 0L-32 12L-24 62L-52 204H52L24 62L32 12L14 0Q0 16 -14 0Z',
  knit: 'M-18 0L-58 18L-72 112L-52 118L-45 58L-43 150H43L45 58L52 118L72 112L58 18L18 0Q0 12 -18 0Z',
  coat: 'M-16 0L-54 16L-64 152L-47 154L-44 62V232H44V62L47 154L64 152L54 16L16 0L0 38Z',
  overshirt:
    'M-16 0L-54 16L-68 124L-50 128L-43 52L-41 172H41L43 52L50 128L68 124L54 16L16 0Q0 14 -16 0Z',
} as const;

const MOTION = [
  '.bxs-clothing-rail .clothing-rail-sway,.bxs-clothing-rail .clothing-rail-swing{transform-box:fill-box;transform-origin:50% 0}',
  '.bxs-clothing-rail .clothing-rail-sway{animation:clothing-rail-sway 5s ease-in-out infinite}',
  '@keyframes clothing-rail-sway{0%,100%{transform:rotate(-1deg)}50%{transform:rotate(1.2deg)}}',
  '[data-trick] .bxs-clothing-rail .clothing-rail-swing{animation:clothing-rail-swing 1.3s ease-in-out both}',
  '@keyframes clothing-rail-swing{0%,100%{transform:rotate(0deg)}18%{transform:rotate(9deg)}42%{transform:rotate(-7deg)}64%{transform:rotate(4deg)}84%{transform:rotate(-2deg)}}',
].join('');

export function ClothingRail(props: SceneProps) {
  const {
    seed = 1,
    label = 'A brass rail of garments on hangers by an arched window, with an overshirt at the front, folded knits on a bench and a plant in a pot.',
  } = props;
  const ids = useSceneIds('clothing-rail', props.idPrefix);
  const p = paletteFor(props, 'sunlit');
  const tone = (color: string) => mix(color, p.field[1], p.dark ? 0.16 : 0.06);
  const wood = mix(p.body[2], p.ink, p.dark ? 0.35 : 0.15);
  const light = p.dark ? p.glow : p.warm;

  const leaf = random(subSeed(seed, 1));
  const leaves = [-62, -34, -8, 20, 46, 70].map(lean => ({
    lean: n(lean + between(leaf, -8, 8)),
    tall: n(between(leaf, 70, 112)),
  }));
  const mote = random(subSeed(seed, 2));
  const motes = Array.from({ length: 22 }, () => {
    const t = mote();
    return {
      x: n(150 + t * 330 + between(mote, -50, 50)),
      y: n(200 + t * 300 + between(mote, -60, 40)),
      r: n(between(mote, 1, 2.6)),
    };
  });

  /** The paint for one garment, lit from the top. */
  const cloth = (name: string, color: string) => (
    <Linear
      id={ids.id(name)}
      stops={[
        [0, shade(tone(color), 0.16)],
        [0.5, tone(color)],
        [1, shade(tone(color), -0.2)],
      ]}
    />
  );

  /** A hanger: its hook over the rail, and its arms. */
  const hanger = (
    <path
      d="M0 -12V-26a9 9 0 1 0 -9 -9M-46 8L0 -12L46 8"
      fill="none"
      stroke={BRASS[1]}
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );

  return (
    <SceneFrame
      {...props}
      name="clothing-rail"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('sky')}
          stops={
            p.dark
              ? [
                  [0, '#0a1030'],
                  [1, '#27306e'],
                ]
              : [
                  [0, mix('#ffffff', p.glow, 0.25)],
                  [1, '#ffffff'],
                ]
          }
        />
        <Linear
          id={ids.id('beam')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, light, p.dark ? 0.22 : 0.34],
            [1, light, 0],
          ]}
        />
        <Linear
          id={ids.id('floor')}
          stops={[
            [0, mix(p.field[2], wood, p.dark ? 0.3 : 0.22)],
            [1, mix(p.field[2], wood, p.dark ? 0.55 : 0.4)],
          ]}
        />
        <Linear
          id={ids.id('brass')}
          stops={[
            [0, BRASS[0]],
            [0.5, BRASS[1]],
            [1, BRASS[2]],
          ]}
        />
        <Linear
          id={ids.id('post')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, BRASS[2]],
            [0.4, BRASS[0]],
            [1, BRASS[1]],
          ]}
        />
        {cloth('dress', CLOTH.slate)}
        {cloth('knit', CLOTH.oat)}
        {cloth('coat', CLOTH.sage)}
        {cloth('overshirt', CLOTH.clay)}
        <Glow id={ids.id('soft')} blur={2} strength={1.2} />
        <clipPath id={ids.id('glass')}>
          <path d={GLASS} />
        </clipPath>
      </defs>

      {/* The floor. */}
      <rect y={FLOOR} width={W} height={H - FLOOR} fill={ids.url('floor')} />
      <rect y={FLOOR - 5} width={W} height={5} fill={wood} opacity={0.35} />

      {/* The arched window, and the light it lets in. */}
      <path
        d="M58 348V160A102 102 0 0 1 262 160V348Z"
        fill={shade(wood, 0.2)}
        {...rim(p.glow, 1.5, 0.4)}
      />
      <path d={GLASS} fill={ids.url('sky')} />
      <g clipPath={ids.url('glass')}>
        {p.dark && (
          <Stars
            seed={subSeed(seed, 3)}
            count={26}
            box={{ x: 70, y: 70, width: 180, height: 270 }}
            palette={p}
            options={{ r: [0.5, 1.3], spacing: 18 }}
          />
        )}
        <path
          d="M160 70V340M70 160H250M70 250H250"
          stroke={shade(wood, 0.2)}
          strokeWidth={6}
        />
      </g>
      <rect
        x={48}
        y={344}
        width={224}
        height={12}
        rx={4}
        fill={shade(wood, 0.3)}
      />
      <path
        d={`M262 176V344L420 ${H}H690Z`}
        fill={ids.url('beam')}
        opacity={0.8}
      />
      {motes.map((m, i) => (
        <circle
          key={i}
          className="bxs-twinkle"
          style={{ animationDelay: `${n(i * 0.37)}s` }}
          cx={m.x}
          cy={m.y}
          r={m.r}
          fill={p.dark ? p.pale : '#ffffff'}
          opacity={0.8}
        />
      ))}

      {/* The plant in its pot. */}
      <g>
        {leaves.map((l, i) => (
          <path
            key={i}
            d={`M118 476Q${n(118 + l.lean * 0.2)} ${n(476 - l.tall * 0.6)} ${n(118 + l.lean)} ${n(476 - l.tall)}Q${n(118 + l.lean * 0.9 + 16)} ${n(476 - l.tall * 0.45)} 118 476Z`}
            fill={tone(i % 2 ? '#5f8a62' : '#7fa573')}
            {...rim(p.glow, 1, 0.25)}
          />
        ))}
        <path
          d={`M88 470H148L140 ${FLOOR + 4}H96Z`}
          fill={tone('#b9764f')}
          {...rim(p.glow, 1.5, 0.35)}
        />
        <rect
          x={84}
          y={464}
          width={68}
          height={10}
          rx={3}
          fill={tone('#c98a62')}
        />
      </g>

      {/* The rail. */}
      <ellipse
        cx={520}
        cy={FLOOR + 22}
        rx={250}
        ry={14}
        fill={p.ink}
        opacity={0.12}
      />
      {[302, 738].map(x => (
        <g key={x}>
          <rect
            x={x - 4}
            y={RAIL - 6}
            width={8}
            height={FLOOR + 22 - RAIL}
            fill={ids.url('post')}
          />
          <rect
            x={x - 26}
            y={FLOOR + 14}
            width={52}
            height={8}
            rx={4}
            fill={ids.url('brass')}
          />
        </g>
      ))}
      <rect
        x={290}
        y={RAIL - 5}
        width={460}
        height={10}
        rx={5}
        fill={ids.url('brass')}
        {...rim(BRASS[0], 1, 0.5)}
      />
      {[290, 750].map(x => (
        <circle key={x} cx={x} cy={RAIL} r={8} fill={ids.url('brass')} />
      ))}

      {/* The garments behind: a long coat, a dress and a knit. */}
      <g transform={`translate(584 ${RAIL + 38})`}>
        <g className="clothing-rail-sway" style={{ animationDelay: '-1.2s' }}>
          {hanger}
          <path
            d={SHAPES.dress}
            fill={ids.url('dress')}
            {...rim(p.glow, 1.5, 0.35)}
          />
          <path
            d="M-24 62H24"
            stroke={shade(tone(CLOTH.slate), -0.3)}
            strokeWidth={4}
          />
        </g>
      </g>
      <g transform={`translate(686 ${RAIL + 38})`}>
        <g className="clothing-rail-sway" style={{ animationDelay: '-2.6s' }}>
          {hanger}
          <path
            d={SHAPES.knit}
            fill={ids.url('knit')}
            {...rim(p.glow, 1.5, 0.35)}
          />
          <path
            d="M-43 138H43M-18 0Q0 22 18 0"
            fill="none"
            stroke={shade(tone(CLOTH.oat), -0.22)}
            strokeWidth={3}
          />
          <g stroke={shade(tone(CLOTH.oat), -0.14)} strokeWidth={1.5}>
            {[-30, -18, -6, 6, 18, 30].map(x => (
              <path key={x} d={`M${x} 140V150`} />
            ))}
          </g>
        </g>
      </g>
      <g transform={`translate(352 ${RAIL + 38})`}>
        <g className="clothing-rail-sway" style={{ animationDelay: '-3.8s' }}>
          {hanger}
          <path
            d={SHAPES.coat}
            fill={ids.url('coat')}
            {...rim(p.glow, 1.5, 0.35)}
          />
          <path
            d="M-16 0L0 38L16 0M0 38V232M-30 150H-12M12 150H30"
            fill="none"
            stroke={shade(tone(CLOTH.sage), -0.28)}
            strokeWidth={2.5}
          />
        </g>
      </g>

      {/* The overshirt, at the front. */}
      <g transform={`translate(470 ${RAIL + 38})`}>
        <g className="clothing-rail-swing">
          <g className="clothing-rail-sway">
            {hanger}
            <g transform="scale(1.34)">
              <path
                d={SHAPES.overshirt}
                fill={ids.url('overshirt')}
                {...rim(p.glow, 1.5, 0.7)}
              />
              <g
                fill="none"
                stroke={shade(tone(CLOTH.clay), -0.3)}
                strokeWidth={1.8}
                strokeLinejoin="round"
              >
                <path d="M0 10V172M-16 0L-6 22L0 10L6 22L16 0" />
                <path d="M-43 52L-41 172M43 52L41 172" strokeOpacity={0.5} />
                {[-32, 12].map(x => (
                  <path
                    key={x}
                    d={`M${x} 48H${x + 20}V72Q${x + 10} 78 ${x} 72ZM${x} 56H${x + 20}`}
                    fill={shade(tone(CLOTH.clay), -0.08)}
                  />
                ))}
              </g>
              {[30, 62, 94, 126, 158].map(y => (
                <circle key={y} cx={0} cy={y} r={2.6} fill={tone(CLOTH.oat)} />
              ))}
            </g>
          </g>
        </g>
      </g>

      {/* The bench, with its stack of folded knits. */}
      <ellipse
        cx={650}
        cy={FLOOR + 50}
        rx={150}
        ry={12}
        fill={p.ink}
        opacity={0.14}
      />
      {[556, 742].map(x => (
        <rect
          key={x}
          x={x - 6}
          y={480}
          width={12}
          height={FLOOR + 46 - 480}
          fill={shade(wood, -0.1)}
        />
      ))}
      <path
        d={roundRect(530, 466, 240, 18, 6)}
        fill={shade(wood, 0.25)}
        {...rim(p.glow, 1.5, 0.4)}
      />
      {[CLOTH.sage, CLOTH.oat, CLOTH.clay].map((color, i) => (
        <g key={color}>
          <path
            d={roundRect(596 - i * 4, 440 - i * 26, 118 + i * 8, 26, 9)}
            fill={tone(color)}
            {...rim(p.glow, 1, 0.35)}
          />
          <path
            d={`M${604 - i * 4} ${453 - i * 26}h${102 + i * 8}`}
            stroke={shade(tone(color), -0.25)}
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        </g>
      ))}
    </SceneFrame>
  );
}

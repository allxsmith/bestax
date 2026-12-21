/**
 * Training floor: a gym in an old rail shed, with no one on the floor yet.
 * A kettlebell stands on a wooden box under a hanging lamp, a loaded barbell
 * rests on its rack, a pair of dumbbells and a coiled rope lie on the mat,
 * and tall arched windows look out on a signal lamp by the tracks. The left
 * of the frame stays a calm wall for a headline, and everything the eye goes
 * to sits on the right. The kettlebell is the scene's hero: it carries the
 * rim, the lamp's light breathes over it and chalk dust rises round it.
 *
 * A dark palette puts stars in the windows. The seed places them, the chalk
 * and the plates on the bar.
 */
import {
  Field,
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Stars,
  mix,
  n,
  paletteFor,
  pick,
  random,
  rim,
  roundRect,
  scatter,
  shade,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;
const FLOOR = 566;

/** The windows: where each starts, and the size they share. */
const WINDOWS = [700, 866, 1032] as const;
const WIN = { y: 96, width: 128, height: 330 };

/** The box the kettlebell stands on, and the kettlebell's foot. */
const BOX = { x: 682, y: 468, width: 156, height: 98 };
const BELL = { x: 760, foot: 468 };

/** The rack's uprights and the height the bar rests at. */
const RACK = { left: 990, right: 1130, bar: 372 };

const MOTION = [
  '.bxs-training-floor .training-floor-lamp{animation:training-floor-lamp 5s ease-in-out infinite}',
  '@keyframes training-floor-lamp{0%,100%{opacity:1}50%{opacity:.72}}',
  '.bxs-training-floor .training-floor-signal{animation:training-floor-signal 3.2s ease-in-out infinite}',
  '@keyframes training-floor-signal{0%,100%{opacity:1}45%,55%{opacity:.35}}',
].join('');

/** An arched window's outline, from (x, WIN.y). */
const arch = (x: number, inset = 0) => {
  const r = WIN.width / 2 - inset;
  return (
    `M${x + inset} ${WIN.y + WIN.width / 2}A${r} ${r} 0 0 1 ${x + WIN.width - inset} ${WIN.y + WIN.width / 2}` +
    `V${WIN.y + WIN.height - inset}H${x + inset}Z`
  );
};

/** A plate on the bar at x, `h` tall and `w` thick. */
function Plate({
  x,
  w,
  h,
  color,
  p,
}: {
  x: number;
  w: number;
  h: number;
  color: string;
  p: Palette;
}) {
  return (
    <g>
      <rect
        x={x}
        y={RACK.bar - h / 2}
        width={w}
        height={h}
        rx={5}
        fill={color}
        {...rim(p.pale, 1, 0.3)}
      />
      <rect
        x={x + 3}
        y={RACK.bar - h / 2 + 8}
        width={3}
        height={h - 16}
        rx={1.5}
        fill={p.pale}
        opacity={0.25}
      />
    </g>
  );
}

export function TrainingFloor(props: SceneProps) {
  const p = paletteFor(props, 'night');
  const ids = useSceneIds('training-floor', props.idPrefix);
  const seed = props.seed ?? 1;
  const label =
    props.label ??
    'A gym floor in an old rail shed: a kettlebell on a wooden box under a hanging lamp, a barbell on its rack, dumbbells and a coiled rope, below arched windows.';

  const iron = p.dark
    ? mix(p.field[2], p.ink, 0.55)
    : mix(p.body[2], p.ink, 0.25);
  const steel = p.dark
    ? mix(p.body[1], p.pale, 0.25)
    : mix(p.body[1], p.pale, 0.1);
  const floor = p.dark
    ? mix(p.field[0], p.ink, 0.5)
    : mix(p.field[2], p.body[2], 0.35);
  const wood = mix(p.warm, p.body[2], p.dark ? 0.55 : 0.35);
  const rope = mix(p.warm, p.pale, 0.35);
  const glass = p.dark
    ? ([
        mix(p.field[0], p.body[2], 0.4),
        mix(p.field[2], p.glow, 0.32),
      ] as const)
    : ([mix(p.pale, p.body[0], 0.35), mix(p.pale, p.glow, 0.18)] as const);

  const next = random(subSeed(seed, 1));
  const plateColors = [p.glow, p.warm, mix(p.body[0], p.pale, 0.2)];
  const plates = [pick(next, plateColors), pick(next, plateColors)];
  const chalk = scatter(
    subSeed(seed, 2),
    14,
    { x: 640, y: 290, width: 250, height: 190 },
    { r: [1.5, 3.5], spacing: 26 }
  );

  return (
    <SceneFrame
      {...props}
      name="training-floor"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('glass')}
          stops={[
            [0, glass[0]],
            [1, glass[1]],
          ]}
        />
        <Linear
          id={ids.id('shaft')}
          stops={[
            [0, p.glow, p.dark ? 0.16 : 0.1],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('floor')}
          stops={[
            [0, floor],
            [1, shade(floor, p.dark ? -0.3 : -0.1)],
          ]}
        />
        <Linear
          id={ids.id('fade')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, p.dark ? p.pale : p.ink, 0],
            [0.5, p.dark ? p.pale : p.ink, 0.07],
          ]}
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.warm, p.dark ? 0.5 : 0.4],
            [0.5, p.warm, 0.12],
            [1, p.warm, 0],
          ]}
        />
        <Linear
          id={ids.id('cone')}
          stops={[
            [0, p.warm, p.dark ? 0.26 : 0.2],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('bell')}
          cx={0.36}
          cy={0.3}
          r={0.8}
          stops={[
            [0, p.body[0]],
            [0.55, p.body[1]],
            [1, p.body[2]],
          ]}
        />
        <Linear
          id={ids.id('wood')}
          stops={[
            [0, shade(wood, 0.12)],
            [1, shade(wood, -0.2)],
          ]}
        />
        <Glow id={ids.id('glow')} blur={6} strength={1.5} />
        {WINDOWS.map((x, i) => (
          <clipPath key={x} id={ids.id(`win${i}`)}>
            <path d={arch(x, 8)} />
          </clipPath>
        ))}
      </defs>

      {/* The brick wall's courses, fading out toward the calm side. */}
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => (
        <rect
          key={i}
          x={520}
          y={60 + i * 42}
          width={W - 520}
          height={2}
          fill={ids.url('fade')}
        />
      ))}

      {/* The windows, and the signal lamp outside. */}
      {WINDOWS.map((x, i) => (
        <g key={x}>
          <path d={arch(x)} fill={iron} />
          <g clipPath={ids.url(`win${i}`)}>
            <rect
              x={x}
              y={WIN.y}
              width={WIN.width}
              height={WIN.height}
              fill={ids.url('glass')}
            />
            {p.dark ? (
              <Stars
                seed={subSeed(seed, 10 + i)}
                count={12}
                box={{ x, y: WIN.y, width: WIN.width, height: 200 }}
                palette={p}
                options={{ r: [0.7, 1.8], spacing: 16 }}
              />
            ) : null}
            {i === 1 ? (
              <g>
                <rect
                  x={x + 82}
                  y={WIN.y + 150}
                  width={7}
                  height={190}
                  fill={iron}
                />
                <path
                  d={`M${x + 60} ${WIN.y + 250}H${x + 112}`}
                  stroke={iron}
                  strokeWidth={5}
                />
                <rect
                  x={x + 68}
                  y={WIN.y + 116}
                  width={35}
                  height={62}
                  rx={10}
                  fill={shade(iron, -0.2)}
                />
                <circle
                  cx={x + 85.5}
                  cy={WIN.y + 136}
                  r={9}
                  fill={p.warm}
                  filter={ids.url('glow')}
                  className="training-floor-signal"
                />
                <circle
                  cx={x + 85.5}
                  cy={WIN.y + 160}
                  r={7}
                  fill={mix(iron, p.glow, 0.25)}
                />
              </g>
            ) : null}
            <path
              d={`M${x} ${WIN.y + 310}Q${x + 64} ${WIN.y + 290} ${x + WIN.width} ${WIN.y + 306}V${WIN.y + WIN.height}H${x}Z`}
              fill={shade(iron, p.dark ? -0.3 : 0.25)}
              opacity={0.8}
            />
          </g>
          <path
            d={
              `M${x + WIN.width / 2} ${WIN.y + 8}V${WIN.y + WIN.height}` +
              [0, 1, 2, 3]
                .map(
                  k => `M${x + 8} ${WIN.y + 96 + k * 62}H${x + WIN.width - 8}`
                )
                .join('')
            }
            stroke={iron}
            strokeWidth={5}
          />
          <rect
            x={x - 8}
            y={WIN.y + WIN.height - 4}
            width={WIN.width + 16}
            height={12}
            rx={3}
            fill={shade(iron, p.dark ? 0.2 : -0.1)}
          />
          <path
            d={`M${x + 8} ${FLOOR}H${x + WIN.width - 8}L${x + WIN.width - 70} ${H}H${x - 110}Z`}
            fill={ids.url('shaft')}
          />
        </g>
      ))}

      {/* The floor and its mat. */}
      <rect y={FLOOR} width={W} height={H - FLOOR} fill={ids.url('floor')} />
      <rect
        y={FLOOR}
        width={W}
        height={3}
        fill={p.dark ? p.glow : p.ink}
        opacity={p.dark ? 0.25 : 0.15}
      />
      {WINDOWS.map(x => (
        <path
          key={x}
          d={`M${x + 8} ${FLOOR}H${x + WIN.width - 8}L${x + WIN.width - 70} ${H}H${x - 110}Z`}
          fill={p.glow}
          opacity={p.dark ? 0.07 : 0.1}
        />
      ))}
      <path
        d={`M640 ${FLOOR + 34}H${W}M600 ${FLOOR + 74}H${W}`}
        stroke={p.dark ? p.pale : p.ink}
        strokeOpacity={0.07}
        strokeWidth={2}
      />

      {/* The hanging lamp and its light. */}
      <ellipse
        cx={BELL.x}
        cy={330}
        rx={250}
        ry={250}
        fill={ids.url('lamp')}
        className="training-floor-lamp"
      />
      <path
        d={`M${BELL.x - 44} 168H${BELL.x + 44}L${BELL.x + 170} ${FLOOR}H${BELL.x - 170}Z`}
        fill={ids.url('cone')}
      />
      <rect x={BELL.x - 2} y={0} width={4} height={120} fill={iron} />
      <path
        d={`M${BELL.x - 16} 118H${BELL.x + 16}L${BELL.x + 52} 166H${BELL.x - 52}Z`}
        fill={p.dark ? shade(p.body[2], -0.2) : p.body[2]}
        {...rim(p.pale, 1.5, 0.3)}
      />
      <ellipse
        cx={BELL.x}
        cy={168}
        rx={46}
        ry={7}
        fill={p.warm}
        filter={ids.url('glow')}
      />

      {/* The rack, with the bar across it. */}
      {[RACK.left, RACK.right].map(x => (
        <g key={x}>
          <rect
            x={x - 34}
            y={FLOOR - 10}
            width={68}
            height={12}
            rx={4}
            fill={iron}
          />
          <rect
            x={x - 7}
            y={250}
            width={14}
            height={FLOOR - 256}
            rx={3}
            fill={steel}
          />
          {[0, 1, 2, 3, 4, 5, 6].map(k => (
            <circle
              key={k}
              cx={x}
              cy={276 + k * 40}
              r={2.5}
              fill={p.ink}
              opacity={0.5}
            />
          ))}
          <path
            d={`M${x - 7} ${RACK.bar + 6}H${x - 22}V${RACK.bar - 10}`}
            fill="none"
            stroke={steel}
            strokeWidth={6}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>
      ))}
      <rect
        x={RACK.left}
        y={262}
        width={RACK.right - RACK.left}
        height={10}
        rx={3}
        fill={shade(steel, -0.15)}
      />
      <rect
        x={RACK.left - 64}
        y={RACK.bar - 4}
        width={RACK.right - RACK.left + 128}
        height={8}
        rx={4}
        fill={mix(p.pale, steel, 0.4)}
      />
      <Plate x={RACK.left - 50} w={16} h={118} color={plates[0]} p={p} />
      <Plate x={RACK.left - 68} w={12} h={86} color={plates[1]} p={p} />
      <Plate x={RACK.right + 34} w={16} h={118} color={plates[0]} p={p} />
      <Plate x={RACK.right + 56} w={12} h={86} color={plates[1]} p={p} />
      <rect
        x={RACK.left - 30}
        y={RACK.bar - 9}
        width={10}
        height={18}
        rx={3}
        fill={shade(steel, 0.25)}
      />
      <rect
        x={RACK.right + 20}
        y={RACK.bar - 9}
        width={10}
        height={18}
        rx={3}
        fill={shade(steel, 0.25)}
      />

      {/* The coiled rope. */}
      <g fill="none" stroke={rope} strokeLinecap="round">
        <ellipse cx={600} cy={FLOOR + 30} rx={52} ry={14} strokeWidth={9} />
        <ellipse
          cx={600}
          cy={FLOOR + 22}
          rx={46}
          ry={12}
          strokeWidth={9}
          stroke={shade(rope, -0.14)}
        />
        <ellipse cx={600} cy={FLOOR + 14} rx={40} ry={10} strokeWidth={9} />
        <path
          d={`M638 ${FLOOR + 12}C672 ${FLOOR + 30} 702 ${FLOOR + 52} 744 ${FLOOR + 50}`}
          strokeWidth={9}
        />
      </g>
      <rect
        x={740}
        y={FLOOR + 43}
        width={20}
        height={14}
        rx={4}
        fill={p.ink}
        opacity={0.7}
      />

      {/* Chalk dust in the lamp's light. */}
      {chalk.map((s, i) => (
        <circle
          key={i}
          className="bxs-rise"
          style={{ animationDelay: `${s.delay}s` }}
          cx={s.x}
          cy={s.y}
          r={s.r}
          fill={p.pale}
          opacity={n(0.3 + s.tint * 0.4)}
        />
      ))}

      {/* The box, and the kettlebell on it. */}
      <ellipse
        cx={BOX.x + BOX.width / 2}
        cy={FLOOR + 4}
        rx={104}
        ry={9}
        fill={p.ink}
        opacity={0.3}
      />
      <path
        d={roundRect(BOX.x, BOX.y, BOX.width, BOX.height, 6)}
        fill={ids.url('wood')}
      />
      <path
        d={`M${BOX.x + 10} ${BOX.y + 12}H${BOX.x + BOX.width - 10}M${BOX.x + 10} ${BOX.y + BOX.height - 12}H${BOX.x + BOX.width - 10}`}
        stroke={shade(wood, -0.3)}
        strokeOpacity={0.6}
        strokeWidth={2}
      />
      <rect
        x={BOX.x + BOX.width / 2 - 24}
        y={BOX.y + 34}
        width={48}
        height={18}
        rx={9}
        fill={shade(wood, -0.45)}
      />
      {[14, BOX.width - 14].map(dx =>
        [26, BOX.height - 26].map(dy => (
          <circle
            key={`${dx}-${dy}`}
            cx={BOX.x + dx}
            cy={BOX.y + dy}
            r={3}
            fill={shade(wood, -0.4)}
          />
        ))
      )}
      <g
        transform={`translate(${BELL.x} ${BELL.foot}) scale(1.3) translate(${-BELL.x} ${-BELL.foot})`}
      >
        <path
          d={`M${BELL.x - 30} ${BELL.foot - 56}V${BELL.foot - 96}Q${BELL.x - 30} ${BELL.foot - 116} ${BELL.x - 10} ${BELL.foot - 116}H${BELL.x + 10}Q${BELL.x + 30} ${BELL.foot - 116} ${BELL.x + 30} ${BELL.foot - 96}V${BELL.foot - 56}`}
          fill="none"
          stroke={p.body[1]}
          strokeWidth={14}
          strokeLinecap="round"
        />
        <path
          d={`M${BELL.x - 30} ${BELL.foot - 56}V${BELL.foot - 96}Q${BELL.x - 30} ${BELL.foot - 116} ${BELL.x - 10} ${BELL.foot - 116}H${BELL.x + 10}Q${BELL.x + 30} ${BELL.foot - 116} ${BELL.x + 30} ${BELL.foot - 96}V${BELL.foot - 56}`}
          fill="none"
          {...rim(p.glow, 2, 0.6)}
          transform="translate(0 -7)"
        />
        <path
          d={`M${BELL.x - 42} ${BELL.foot - 34}A42 40 0 1 1 ${BELL.x + 42} ${BELL.foot - 34}Q${BELL.x + 42} ${BELL.foot} ${BELL.x + 22} ${BELL.foot}H${BELL.x - 22}Q${BELL.x - 42} ${BELL.foot} ${BELL.x - 42} ${BELL.foot - 34}Z`}
          fill={ids.url('bell')}
          {...rim(p.glow, 2.5, 0.7)}
        />
        <path
          d={`M${BELL.x - 28} ${BELL.foot - 48}Q${BELL.x - 24} ${BELL.foot - 68} ${BELL.x - 6} ${BELL.foot - 72}`}
          fill="none"
          stroke={p.pale}
          strokeOpacity={0.45}
          strokeWidth={5}
          strokeLinecap="round"
        />
      </g>
      {/* The dumbbells. */}
      {[0, 1].map(i => {
        const x = 912 + i * 36;
        const y = FLOOR + 22 + i * 26;
        return (
          <g key={i}>
            <ellipse
              cx={x + 38}
              cy={y + 16}
              rx={52}
              ry={5}
              fill={p.ink}
              opacity={0.3}
            />
            <rect
              x={x + 14}
              y={y - 4}
              width={48}
              height={8}
              rx={4}
              fill={mix(p.pale, steel, 0.4)}
            />
            <path
              d={roundRect(x, y - 15, 22, 30, 6)}
              fill={i ? p.body[1] : p.body[0]}
              {...rim(p.pale, 1, 0.3)}
            />
            <path
              d={roundRect(x + 54, y - 15, 22, 30, 6)}
              fill={i ? p.body[1] : p.body[0]}
              {...rim(p.pale, 1, 0.3)}
            />
          </g>
        );
      })}
    </SceneFrame>
  );
}

/**
 * Schoolhouse hill: a school on its hill, for a school's home page. A path
 * runs down from its door, kites fly over the hills beside it, and a berry
 * bramble grows along the front.
 *
 * The school stands right of the middle and the first kite left of it, so a
 * page can lay words over the hills at the left. A box much narrower than the
 * drawing at `fit="cover"` trims the school, so give a phone a wide one. The seed places the clouds
 * and the bramble's leaves. A dark palette lights some of the windows, by the
 * seed, and brings out the stars.
 */
import {
  Field,
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  Stars,
  between,
  mix,
  n,
  paletteFor,
  random,
  roundRect,
  shade,
  smooth,
  subSeed,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';
import { BERRY, Bramble, CREAM, Kite, LEAF } from '../meadow-kit';

const W = 1200;
const H = 675;

function cloud(x: number, y: number, s: number): string {
  const puff = (dx: number, dy: number, r: number) => {
    const cx = n(x + dx * s);
    const cy = n(y + dy * s);
    const rr = n(r * s);
    return `M${n(cx - rr)} ${cy}A${rr} ${rr} 0 1 1 ${n(cx + rr)} ${cy}A${rr} ${rr} 0 1 1 ${n(cx - rr)} ${cy}Z`;
  };
  return (
    puff(-26, 4, 16) +
    puff(-4, -8, 22) +
    puff(22, 0, 17) +
    puff(40, 8, 11) +
    roundRect(x - 42 * s, y + 2 * s, 92 * s, 18 * s, 9 * s)
  );
}

export function SchoolhouseHill(props: SceneProps) {
  const { seed = 1 } = props;
  const p = paletteFor(props, 'day');
  const ids = useSceneIds('schoolhouse-hill', props.idPrefix);
  const next = random(subSeed(seed, 1));
  const dark = p.dark;
  const grass = dark ? mix(LEAF, p.field[0], 0.55) : LEAF;
  const farHill = dark
    ? mix(LEAF, p.field[1], 0.72)
    : mix(LEAF, p.field[1], 0.62);
  const midHill = dark
    ? mix(LEAF, p.field[1], 0.6)
    : mix(LEAF, '#ffffff', 0.22);
  const wall = dark ? mix(CREAM, p.field[1], 0.55) : CREAM;
  const wallShade = shade(wall, -0.1);
  const roof = dark ? shade(BERRY, -0.25) : BERRY;
  const trim = dark ? mix('#ffffff', p.field[1], 0.4) : '#ffffff';
  const lit = (i: number) => dark && (i * 7 + seed) % 3 !== 0;
  const pane = (i: number) =>
    lit(i)
      ? p.warm
      : dark
        ? shade(p.field[1], -0.2)
        : mix(p.body[0], '#ffffff', 0.6);
  const clouds = [0, 1, 2].map(() => ({
    x: between(next, 120, 1080),
    y: between(next, 70, 220),
    s: between(next, 0.8, 1.4),
  }));

  // The school: two wings and a taller centre gable with the bell tower.
  const GROUND = 456;
  const windows: [number, number][] = [];
  for (const x0 of [684, 714, 744, 884, 914, 944]) windows.push([x0, 380]);

  return (
    <SceneFrame
      {...props}
      name="schoolhouse-hill"
      width={W}
      height={H}
      label={
        props.label ??
        'A schoolhouse with a bell tower on a hill under a sky of kites, with a berry bramble in front of it.'
      }
    >
      <defs>
        <Glow id={ids.id('glow')} blur={4} strength={1.3} />
        <Radial
          id={ids.id('sun')}
          stops={[
            [0, p.warm, dark ? 0.0 : 0.55],
            [1, p.warm, 0],
          ]}
        />
        <Linear
          id={ids.id('hill')}
          stops={[
            [0, midHill],
            [1, shade(midHill, -0.12)],
          ]}
        />
        <Linear
          id={ids.id('meadow')}
          stops={[
            [0, grass],
            [1, shade(grass, -0.25)],
          ]}
        />
        <Linear
          id={ids.id('roof')}
          stops={[
            [0, shade(roof, 0.12)],
            [1, shade(roof, -0.15)],
          ]}
        />
        <Radial
          id={ids.id('window')}
          stops={[
            [0, p.warm, 0.7],
            [1, p.warm, 0],
          ]}
        />
      </defs>
      <Field ids={ids} palette={p} width={W} height={H} />
      {dark ? (
        <Stars
          seed={subSeed(seed, 2)}
          count={70}
          box={{ x: 0, y: 0, width: W, height: 380 }}
          palette={p}
        />
      ) : (
        <circle cx={160} cy={130} r={150} fill={ids.url('sun')} />
      )}
      {!dark && <circle cx={160} cy={130} r={38} fill={shade(p.warm, 0.35)} />}
      {clouds.map((c, i) => (
        <path
          key={i}
          className="bxs-drift"
          style={{ animationDelay: `${i * 3}s` }}
          d={cloud(c.x, c.y, c.s)}
          fill={dark ? mix('#ffffff', p.field[1], 0.82) : '#ffffff'}
          fillOpacity={dark ? 0.5 : 0.9}
        />
      ))}

      {/* far hills */}
      <path
        d={
          smooth([
            [0, 470],
            [180, 430],
            [420, 455],
            [640, 410],
            [900, 440],
            [1200, 405],
            [1200, 675],
            [0, 675],
          ]) + 'Z'
        }
        fill={farHill}
      />
      {/* the school's hill */}
      <path
        d={`M300 675C420 530 500 456 640 452C700 450 760 455 820 455C1000 445 1120 470 1200 500L1200 675Z`}
        fill={ids.url('hill')}
      />

      {/* trees */}
      {[
        [628, GROUND - 2, 1],
        [1018, GROUND + 4, 1.1],
        [1090, GROUND + 18, 0.8],
      ].map(([tx, ty, s], i) => (
        <g key={i}>
          <rect
            x={n(tx - 4 * s)}
            y={n(ty - 40 * s)}
            width={n(8 * s)}
            height={n(40 * s)}
            rx={3}
            fill={dark ? '#3a2a2a' : '#8a5a3c'}
          />
          <circle
            cx={n(tx)}
            cy={n(ty - 58 * s)}
            r={n(30 * s)}
            fill={shade(grass, -0.05)}
          />
          <circle
            cx={n(tx - 16 * s)}
            cy={n(ty - 44 * s)}
            r={n(22 * s)}
            fill={shade(grass, -0.14)}
          />
          <circle
            cx={n(tx + 16 * s)}
            cy={n(ty - 46 * s)}
            r={n(22 * s)}
            fill={grass}
          />
        </g>
      ))}

      {/* the schoolhouse */}
      <g>
        <ellipse
          cx={820}
          cy={GROUND + 4}
          rx={190}
          ry={12}
          fill={p.ink}
          fillOpacity={0.12}
        />
        {/* wings */}
        <rect x={670} y={350} width={300} height={GROUND - 350} fill={wall} />
        <rect
          x={670}
          y={430}
          width={300}
          height={GROUND - 430}
          fill={wallShade}
        />
        <path d="M652 352L688 318H952L988 352Z" fill={ids.url('roof')} />
        <rect x={652} y={350} width={336} height={6} fill={shade(roof, -0.3)} />
        {windows.map(([wx, wy], i) => (
          <g key={i}>
            {lit(i) && (
              <rect
                x={wx - 10}
                y={wy - 10}
                width={40}
                height={50}
                fill={ids.url('window')}
              />
            )}
            <rect
              x={wx}
              y={wy}
              width={20}
              height={30}
              rx={3}
              fill={pane(i)}
              stroke={trim}
              strokeWidth={3}
            />
            <path
              d={`M${wx + 10} ${wy}V${wy + 30}M${wx} ${wy + 15}H${wx + 20}`}
              stroke={trim}
              strokeWidth={2}
            />
          </g>
        ))}
        {/* bell tower, its foot behind the gable's roof */}
        <rect x={802} y={224} width={36} height={58} fill={wall} />
        <path
          d="M808 266V244A12 12 0 0 1 832 244V266Z"
          fill={dark ? shade(p.field[1], -0.3) : shade(wall, -0.35)}
        />
        <g filter={ids.url('glow')}>
          <path d="M813 256Q813 244 820 243Q827 244 827 256Z" fill={p.warm} />
          <circle cx={820} cy={258} r={2.4} fill={shade(p.warm, -0.3)} />
        </g>
        <path d="M796 226L820 196L844 226Z" fill={ids.url('roof')} />
        <path
          d="M820 196V184"
          stroke={trim}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <circle cx={820} cy={182} r={3} fill={p.warm} />
        {/* centre gable */}
        <rect
          x={765}
          y={316}
          width={110}
          height={GROUND - 316}
          fill={shade(wall, 0.04)}
        />
        <path d="M748 320L820 262L892 320Z" fill={ids.url('roof')} />
        <path
          d="M748 320L820 262L892 320"
          fill="none"
          stroke={trim}
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <circle
          cx={820}
          cy={300}
          r={10}
          fill={dark ? p.warm : mix(p.body[0], '#ffffff', 0.55)}
          stroke={trim}
          strokeWidth={3}
        />
        {/* door */}
        <path
          d={`M798 ${GROUND}V412A22 22 0 0 1 842 412V${GROUND}Z`}
          fill={dark ? shade(p.body[2], -0.2) : p.body[1]}
          stroke={trim}
          strokeWidth={3}
        />
        <path d={`M820 392V${GROUND}`} stroke={trim} strokeWidth={2} />
        <rect
          x={790}
          y={GROUND}
          width={60}
          height={5}
          rx={2}
          fill={shade(wall, -0.2)}
        />
        <rect
          x={784}
          y={GROUND + 5}
          width={72}
          height={5}
          rx={2}
          fill={shade(wall, -0.28)}
        />
        {/* upper windows in the gable */}
        {[777, 849].map((x0, i) => (
          <g key={x0}>
            {lit(i + 9) && (
              <rect
                x={x0 - 8}
                y={330}
                width={30}
                height={44}
                fill={ids.url('window')}
              />
            )}
            <rect
              x={x0}
              y={340}
              width={14}
              height={24}
              rx={7}
              fill={pane(i + 9)}
              stroke={trim}
              strokeWidth={2.5}
            />
          </g>
        ))}
      </g>

      {/* the path down the hill */}
      <path
        d={`M806 ${GROUND + 10}C790 520 700 560 690 675H760C770 590 830 540 836 ${GROUND + 10}Z`}
        fill={dark ? mix('#e8d8b8', p.field[1], 0.6) : '#f1e2c4'}
      />

      {/* meadow in front */}
      <path
        d="M0 580C200 560 360 600 520 610C700 622 900 600 1200 620V675H0Z"
        fill={ids.url('meadow')}
      />

      {/* kites, the hero one in the school's berry */}
      <Kite
        x={470}
        y={170}
        w={108}
        color={BERRY}
        bow={p.warm}
        spar={trim}
        string={dark ? p.pale : p.ink}
        sx={250}
        sy={675}
        glow={p.glow}
        tilt={-14}
        className="bxs-bob"
      />
      <Kite
        x={300}
        y={300}
        w={64}
        color={p.warm}
        bow={BERRY}
        spar={trim}
        string={dark ? p.pale : p.ink}
        sx={170}
        sy={675}
        tilt={8}
        className="bxs-bob"
        delay={1.6}
      />
      <Kite
        x={1060}
        y={150}
        w={58}
        color={p.body[0]}
        bow={p.warm}
        spar={trim}
        string={dark ? p.pale : p.ink}
        sx={1200}
        sy={560}
        tilt={14}
        className="bxs-bob"
        delay={3}
      />
      <Sparkle
        x={540}
        y={118}
        size={9}
        color={p.glow}
        className="bxs-twinkle"
        delay={0.4}
      />
      <Sparkle
        x={398}
        y={226}
        size={6}
        color={p.warm}
        className="bxs-twinkle"
        delay={1.8}
      />

      {/* the bramble */}
      <Bramble
        x={20}
        baseY={H + 6}
        spread={300}
        seed={subSeed(seed, 5)}
        dark={dark}
        warm={p.warm}
      />
      <Bramble
        x={1190}
        baseY={H + 10}
        spread={150}
        seed={subSeed(seed, 6)}
        dark={dark}
        warm={p.warm}
        flip
      />
    </SceneFrame>
  );
}

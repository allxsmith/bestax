/**
 * Fair tent: a striped tent on a meadow, for a school fair, a bake sale or a
 * fund drive. Its table holds a pie, cupcakes, lemonade and books, bunting
 * runs from its peak to both edges, and balloons are tied to a pole. Nobody
 * is in the picture.
 *
 * The tent stands in the middle, so a box of another shape at `fit="cover"`
 * keeps it and trims the meadow at its sides. The seed lays out the bramble.
 * A dark palette strings lights along the bunting and brings out the stars.
 */
import {
  Field,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  Stars,
  mix,
  n,
  paletteFor,
  shade,
  subSeed,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';
import { BERRY, Bramble, CREAM, Kite, LEAF } from '../meadow-kit';

const W = 1200;
const H = 675;
const BLUE = '#3767c2';

/** Points along a sagging string from a to b, `sag` deep at its middle. */
function sagging(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  sag: number,
  count: number
): [number, number][] {
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    return [ax + (bx - ax) * t, ay + (by - ay) * t + sag * 4 * t * (1 - t)];
  });
}

export function FairTent(props: SceneProps) {
  const { seed = 1 } = props;
  const p = paletteFor(props, 'sunlit');
  const ids = useSceneIds('fair-tent', props.idPrefix);
  const dark = p.dark;
  const grass = dark ? mix(LEAF, p.field[0], 0.55) : LEAF;
  const cream = dark ? mix(CREAM, p.field[1], 0.35) : CREAM;
  const berry = dark ? shade(BERRY, -0.12) : BERRY;
  const blue = dark ? mix(BLUE, p.field[1], 0.25) : BLUE;
  const flags = [berry, p.warm, blue, grass];
  const PEAK: [number, number] = [600, 150];

  const strings = [
    sagging(0, 70, PEAK[0], PEAK[1] + 6, 60, 11),
    sagging(PEAK[0], PEAK[1] + 6, 1200, 70, 60, 11),
  ];
  const eaveL = 352;
  const eaveR = 848;
  const EAVE = 300;
  const stripes = 10;
  const wedge = (i: number) => {
    const x0 = eaveL + ((eaveR - eaveL) * i) / stripes;
    const x1 = eaveL + ((eaveR - eaveL) * (i + 1)) / stripes;
    return `M${PEAK[0]} ${PEAK[1]}L${n(x0)} ${EAVE}Q${n((x0 + x1) / 2)} ${EAVE + 6} ${n(x1)} ${EAVE}Z`;
  };
  const scallops = Array.from({ length: 12 }, (_, i) => {
    const x0 = eaveL + ((eaveR - eaveL) * i) / 12;
    const w = (eaveR - eaveL) / 12;
    return {
      d: `M${n(x0)} ${EAVE}A${n(w / 2)} ${n(w / 2.4)} 0 0 0 ${n(x0 + w)} ${EAVE}Z`,
      color: i % 2 ? cream : berry,
    };
  });

  return (
    <SceneFrame
      {...props}
      name="fair-tent"
      width={W}
      height={H}
      label={
        props.label ??
        'A striped fair tent strung with bunting over a table of a pie, cupcakes, lemonade and books, with balloons and kites.'
      }
    >
      <defs>
        <Radial
          id={ids.id('bulb')}
          stops={[
            [0, p.warm, 0.7],
            [1, p.warm, 0],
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
          id={ids.id('shade')}
          stops={[
            [0, p.ink, dark ? 0.9 : 0.28],
            [1, p.ink, dark ? 0.45 : 0.05],
          ]}
        />
        <Linear
          id={ids.id('jar')}
          stops={[
            [0, '#fff3b0'],
            [1, '#ffd24a'],
          ]}
        />
      </defs>
      <Field ids={ids} palette={p} width={W} height={H} />
      {dark && (
        <Stars
          seed={subSeed(seed, 2)}
          count={60}
          box={{ x: 0, y: 0, width: W, height: 360 }}
          palette={p}
        />
      )}

      <Kite
        x={190}
        y={330}
        w={56}
        color={BERRY}
        bow={p.warm}
        spar={cream}
        string={dark ? p.pale : p.ink}
        sx={60}
        sy={675}
        tilt={-10}
        className="bxs-bob"
      />
      <Kite
        x={1040}
        y={210}
        w={50}
        color={blue}
        bow={p.warm}
        spar={cream}
        string={dark ? p.pale : p.ink}
        sx={1200}
        sy={600}
        tilt={12}
        className="bxs-bob"
        delay={2}
      />

      {/* hills and meadow */}
      <path
        d="M0 470C200 430 380 455 560 440C760 424 980 450 1200 430V675H0Z"
        fill={dark ? mix(LEAF, p.field[1], 0.7) : mix(LEAF, p.field[1], 0.6)}
      />
      <path
        d="M0 560C240 540 420 566 640 560C860 554 1000 548 1200 566V675H0Z"
        fill={ids.url('meadow')}
      />

      {/* bunting from the tent's peak to the edges */}
      {strings.map((pts, s) => (
        <g key={s}>
          <path
            d={`M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}`}
            fill="none"
            stroke={dark ? p.pale : p.ink}
            strokeOpacity={0.45}
            strokeWidth={1.4}
          />
          {pts.slice(0, -1).map(([x, y], i) => {
            const [x2, y2] = pts[i + 1];
            const mx = (x + x2) / 2;
            const my = (y + y2) / 2;
            return (
              <g key={i}>
                <path
                  d={`M${n(x + 6)} ${n(y + (y2 - y) * 0.12)}L${n(x2 - 6)} ${n(y2 - (y2 - y) * 0.12)}L${n(mx)} ${n(my + 34)}Z`}
                  fill={flags[(i + s) % 4]}
                />
                {dark && (
                  <g
                    className="bxs-twinkle"
                    style={{ animationDelay: `${n((i % 5) * 0.6)}s` }}
                  >
                    <circle
                      cx={n(x2)}
                      cy={n(y2 + 3)}
                      r={13}
                      fill={ids.url('bulb')}
                    />
                    <circle cx={n(x2)} cy={n(y2 + 3)} r={3.2} fill={p.warm} />
                  </g>
                )}
              </g>
            );
          })}
        </g>
      ))}

      {/* the tent: shade inside, poles, the striped roof and its scalloped edge */}
      <rect x={372} y={EAVE} width={456} height={260} fill={ids.url('shade')} />
      <rect
        x={366}
        y={EAVE}
        width={10}
        height={262}
        rx={4}
        fill={shade(cream, -0.18)}
      />
      <rect
        x={824}
        y={EAVE}
        width={10}
        height={262}
        rx={4}
        fill={shade(cream, -0.18)}
      />
      {Array.from({ length: stripes }, (_, i) => (
        <path
          key={i}
          d={wedge(i)}
          fill={i % 2 ? cream : berry}
          stroke={shade(cream, -0.12)}
          strokeWidth={1}
        />
      ))}
      {scallops.map((sc, i) => (
        <path key={i} d={sc.d} fill={sc.color} />
      ))}
      <path
        d={`M${eaveL} ${EAVE}H${eaveR}`}
        stroke={shade(berry, -0.3)}
        strokeWidth={3}
      />
      <path
        d={`M${PEAK[0]} ${PEAK[1]}V112`}
        stroke={shade(cream, -0.25)}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path d="M602 112L640 124L602 136Z" fill={p.warm} />

      {/* the table and what's on it */}
      <ellipse
        cx={600}
        cy={566}
        rx={230}
        ry={12}
        fill={p.ink}
        fillOpacity={0.14}
      />
      <rect
        x={404}
        y={440}
        width={392}
        height={12}
        rx={4}
        fill={shade(blue, -0.25)}
      />
      <path
        d="M404 450H796V538Q786 548 776 538Q766 548 756 538Q746 548 736 538Q726 548 716 538Q706 548 696 538Q686 548 676 538Q666 548 656 538Q646 548 636 538Q626 548 616 538Q606 548 596 538Q586 548 576 538Q566 548 556 538Q546 548 536 538Q526 548 516 538Q506 548 496 538Q486 548 476 538Q466 548 456 538Q446 548 436 538Q426 548 416 538Q410 544 404 538Z"
        fill={blue}
      />
      <path d="M560 470H640V500L600 520L560 500Z" fill={berry} />
      <path
        d="M600 503C592 496 584 491 584 484C584 479 588 476 592 476C595 476 598 478 600 481C602 478 605 476 608 476C612 476 616 479 616 484C616 491 608 496 600 503Z"
        fill={cream}
      />
      {/* pie */}
      <ellipse cx={466} cy={438} rx={44} ry={9} fill={shade(cream, -0.1)} />
      <path d="M426 436Q428 412 466 410Q504 412 506 436Z" fill="#e7a95a" />
      <path
        d="M440 434L452 414M456 435L468 411M472 435L484 412M488 434L498 418M436 424H500M432 430H502"
        stroke="#b9763a"
        strokeWidth={2}
        strokeLinecap="round"
      />
      {/* cupcakes on a stand */}
      <rect
        x={540}
        y={432}
        width={64}
        height={5}
        rx={2}
        fill={shade(cream, -0.15)}
      />
      <rect x={569} y={420} width={6} height={14} fill={shade(cream, -0.25)} />
      <rect
        x={536}
        y={416}
        width={72}
        height={5}
        rx={2}
        fill={shade(cream, -0.1)}
      />
      {[548, 572, 596].map((cx, i) => (
        <g key={cx}>
          <path
            d={`M${cx - 10} ${400}L${cx + 10} ${400}L${cx + 8} ${416}L${cx - 8} ${416}Z`}
            fill={[p.warm, blue, LEAF][i]}
          />
          <path
            d={`M${cx - 12} 401Q${cx - 12} 386 ${cx} 384Q${cx + 12} 386 ${cx + 12} 401Z`}
            fill={i === 1 ? '#ffd6df' : cream}
          />
          <circle cx={cx} cy={382} r={4} fill={berry} />
        </g>
      ))}
      {/* lemonade */}
      <rect
        x={640}
        y={368}
        width={58}
        height={72}
        rx={12}
        fill={dark ? mix('#ffffff', p.field[1], 0.6) : '#ffffff'}
        fillOpacity={0.55}
        stroke={dark ? p.pale : '#d7c9b4'}
        strokeWidth={2}
      />
      <rect
        x={645}
        y={384}
        width={48}
        height={52}
        rx={9}
        fill={ids.url('jar')}
      />
      {[
        [656, 402],
        [680, 416],
        [662, 426],
      ].map(([cx, cy], i) => (
        <g key={i}>
          <circle
            cx={cx}
            cy={cy}
            r={7}
            fill="#fff8c8"
            stroke="#f2c94c"
            strokeWidth={2}
          />
          <path
            d={`M${cx - 5} ${cy}H${cx + 5}M${cx} ${cy - 5}V${cy + 5}`}
            stroke="#f2c94c"
            strokeWidth={1}
          />
        </g>
      ))}
      <rect
        x={662}
        y={362}
        width={14}
        height={8}
        rx={2}
        fill={shade(cream, -0.3)}
      />
      {/* books for the book fair */}
      {[
        [718, 424, 64, berry],
        [724, 410, 56, p.warm],
        [714, 396, 62, grass],
      ].map(([x, y, w, c], i) => (
        <g key={i}>
          <rect
            x={x as number}
            y={y as number}
            width={w as number}
            height={14}
            rx={3}
            fill={c as string}
          />
          <rect
            x={(x as number) + 4}
            y={(y as number) + 3}
            width={(w as number) - 8}
            height={3}
            rx={1.5}
            fill={cream}
            fillOpacity={0.8}
          />
        </g>
      ))}

      {/* chalkboard sign */}
      <path
        d="M262 572L288 470M326 572L300 470"
        stroke={shade(cream, -0.35)}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <rect
        x={256}
        y={474}
        width={76}
        height={70}
        rx={6}
        fill={dark ? '#1d2a24' : '#2f4a3c'}
        stroke={shade(cream, -0.3)}
        strokeWidth={5}
      />
      <path
        d="M268 492H318M268 504H306M268 516H314"
        stroke={cream}
        strokeOpacity={0.7}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <path
        d="M294 534C290 531 286 528 286 525C286 523 288 521 290 521C292 521 293 522 294 523C295 522 296 521 298 521C300 521 302 523 302 525C302 528 298 531 294 534Z"
        fill={berry}
      />

      {/* balloons at the right pole */}
      {[
        [872, 236, berry, 0],
        [904, 204, p.warm, 1.2],
        [848, 196, blue, 2.4],
      ].map(([bx, by, c, d], i) => (
        <g key={i}>
          <path
            d={`M${bx} ${(by as number) + 30}Q${(bx as number) - 8} ${(by as number) + 80} 832 330`}
            stroke={dark ? p.pale : p.ink}
            strokeOpacity={0.45}
            strokeWidth={1.2}
            fill="none"
          />
          <g className="bxs-bob" style={{ animationDelay: `${d}s` }}>
            <ellipse
              cx={bx as number}
              cy={by as number}
              rx={24}
              ry={29}
              fill={c as string}
            />
            <ellipse
              cx={(bx as number) - 8}
              cy={(by as number) - 10}
              rx={6}
              ry={9}
              fill="#ffffff"
              fillOpacity={0.35}
            />
            <path
              d={`M${(bx as number) - 4} ${(by as number) + 29}L${bx} ${(by as number) + 34}L${(bx as number) + 4} ${(by as number) + 29}Z`}
              fill={shade(c as string, -0.2)}
            />
          </g>
        </g>
      ))}
      <Sparkle
        x={960}
        y={150}
        size={8}
        color={p.glow}
        className="bxs-twinkle"
      />
      <Sparkle
        x={250}
        y={250}
        size={6}
        color={p.warm}
        className="bxs-twinkle"
        delay={1.4}
      />

      <Bramble
        x={10}
        baseY={H + 8}
        spread={170}
        seed={subSeed(seed, 5)}
        dark={dark}
        warm={p.warm}
      />
      <Bramble
        x={1194}
        baseY={H + 8}
        spread={190}
        seed={subSeed(seed, 6)}
        dark={dark}
        warm={p.warm}
        flip
      />
    </SceneFrame>
  );
}

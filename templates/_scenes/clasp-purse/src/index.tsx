/**
 * Clasp purse: a small leather purse, stitched around its edge and shut with
 * two brass beads. It has no field of its own, so it sits on whatever is
 * behind it. Its trick, in a SceneButton, is a click of the clasp, and a coin
 * that looks out over the frame and ducks back in. The seed sets how the
 * leather is pleated.
 */
import {
  Linear,
  SceneFrame,
  between,
  mix,
  n,
  paletteFor,
  random,
  shade,
  subSeed,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 300;
const H = 250;

const MOTION = [
  '.bxs-clasp-purse .clasp-purse-coin{transform:translateY(34px)}',
  '[data-trick] .bxs-clasp-purse .clasp-purse-coin{animation:clasp-purse-coin 1.4s ease-in-out}',
  '@keyframes clasp-purse-coin{0%,20%,100%{transform:translateY(34px)}45%,70%{transform:translateY(0)}}',
  '[data-trick] .bxs-clasp-purse .clasp-purse-front{animation:clasp-purse-click 1.4s ease-out}',
  '@keyframes clasp-purse-click{0%,26%,78%,100%{transform:translateX(0)}10%,40%,66%{transform:translateX(-9px)}}',
  '[data-trick] .bxs-clasp-purse .clasp-purse-back{animation:clasp-purse-clack 1.4s ease-out}',
  '@keyframes clasp-purse-clack{0%,26%,78%,100%{transform:translateX(0)}10%,40%,66%{transform:translateX(9px)}}',
].join('');

export function ClaspPurse(props: SceneProps) {
  const {
    seed = 1,
    label = 'A small leather purse with its brass clasp shut.',
  } = props;
  const ids = useSceneIds('clasp-purse', props.idPrefix);
  const p = paletteFor(props, 'day');
  const [lit, leather, deep] = p.body;
  const brass = p.glow;
  const bronze = shade(brass, -0.36);
  const stitch = mix(lit, p.pale, p.dark ? 0.2 : 0.42);

  const next = random(subSeed(seed, 1));
  const pleats = [96, 150, 204].map((x, i) => ({
    x,
    foot: n(x + (i - 1) * 4 + between(next, -5, 5)),
    out: n(x + (i - 1) * 12 + between(next, -3, 3)),
    y: n(between(next, 186, 200)),
  }));

  return (
    <SceneFrame
      {...props}
      name="clasp-purse"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <defs>
        <Linear
          id={ids.id('leather')}
          stops={[
            [0, lit],
            [0.45, leather],
            [1, deep],
          ]}
        />
        <Linear
          id={ids.id('bead')}
          stops={[
            [0, shade(brass, 0.5)],
            [0.5, brass],
            [1, bronze],
          ]}
        />
      </defs>
      <ellipse cx={150} cy={238} rx={112} ry={9} fill={p.ink} opacity={0.16} />

      {/* The coin waits behind the leather. */}
      <g className="clasp-purse-coin">
        <circle cx={196} cy={40} r={25} fill={bronze} />
        <circle cx={196} cy={38} r={25} fill={shade(brass, 0.2)} />
        <circle
          cx={196}
          cy={38}
          r={18}
          fill="none"
          stroke={bronze}
          strokeWidth={2.5}
        />
      </g>

      <path
        d="M62 54Q18 116 24 178Q30 234 150 234Q270 234 276 178Q282 116 238 54Z"
        fill={ids.url('leather')}
      />
      <g
        fill="none"
        stroke={deep}
        strokeWidth={4}
        strokeLinecap="round"
        opacity={0.6}
      >
        {pleats.map(({ x, foot, out, y }) => (
          <path key={x} d={`M${x} 85Q${out} 130 ${foot} ${y}`} />
        ))}
      </g>
      <path
        d="M66 92Q36 130 40 176Q46 218 150 218Q254 218 260 176Q264 130 234 92"
        fill="none"
        stroke={stitch}
        strokeWidth={2.6}
        strokeDasharray="8 7"
        strokeLinecap="round"
      />

      {/* The frame and its two beads. */}
      <g fill="none" strokeLinecap="round">
        <path
          d="M54 76Q56 52 84 52H216Q244 52 246 76"
          stroke={bronze}
          strokeWidth={17}
        />
        <path
          d="M54 74Q56 50 84 50H216Q244 50 246 74"
          stroke={brass}
          strokeWidth={12}
        />
        <path
          d="M84 47H216"
          stroke={p.pale}
          strokeWidth={2.5}
          strokeOpacity={0.6}
        />
      </g>
      <circle
        className="clasp-purse-back"
        cx={162}
        cy={33}
        r={15}
        fill={bronze}
      />
      <g className="clasp-purse-front">
        <circle cx={139} cy={33} r={15} fill={ids.url('bead')} />
        <circle cx={134} cy={27} r={4} fill={p.pale} opacity={0.85} />
      </g>
    </SceneFrame>
  );
}

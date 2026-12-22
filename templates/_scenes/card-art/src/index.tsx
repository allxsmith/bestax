/**
 * Card art: the face of a payment card, for a fintech template's cards. A
 * template gives it the issuer's name, the product, the holder and the last
 * four digits, and picks a design. The card is invented: where a card
 * network's mark would sit it carries a sparkle mark of its own, and it says
 * DEMO along its edge.
 */
import {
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
  rim,
  roundRect,
  shade,
  sin,
  smooth,
  subSeed,
  useSceneIds,
  type Palette,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 340;
const H = 214;
const CARD = roundRect(0, 0, W, H, 16);

/**
 * The designs a card comes in, each a palette: the face from `field`, its
 * light from `glow`, the chip from `warm`, and the print from `pale` on a
 * dark face and `ink` on a light one.
 */
export const CARD_DESIGNS = {
  night: {
    field: ['#0a1538', '#1b3a86', '#2f6fb8'],
    glow: '#6ee7d8',
    warm: '#e6b85a',
    pale: '#f4f7ff',
    body: ['#2f6fb8', '#1b3a86', '#0a1538'],
    ink: '#090d24',
    dark: true,
  },
  dawn: {
    field: ['#2e1740', '#94406a', '#f0a37c'],
    glow: '#ffd2a8',
    warm: '#e6b85a',
    pale: '#fff7f0',
    body: ['#f0a37c', '#94406a', '#2e1740'],
    ink: '#1d0d2a',
    dark: true,
  },
  fern: {
    field: ['#0b3328', '#17624a', '#58b483'],
    glow: '#b8f5c8',
    warm: '#e6b85a',
    pale: '#f2fff6',
    body: ['#58b483', '#17624a', '#0b3328'],
    ink: '#06201a',
    dark: true,
  },
  glacier: {
    field: ['#f4f8fd', '#d6e5f6', '#a9c7ea'],
    glow: '#ffffff',
    warm: '#e6b85a',
    pale: '#ffffff',
    body: ['#a9c7ea', '#d6e5f6', '#f4f8fd'],
    ink: '#1c2f4a',
    dark: false,
  },
  graphite: {
    field: ['#0f1115', '#252a33', '#3a414d'],
    glow: '#c9d2e3',
    warm: '#e6b85a',
    pale: '#eef1f6',
    body: ['#3a414d', '#252a33', '#0f1115'],
    ink: '#08090c',
    dark: true,
  },
  aurora: {
    field: ['#160c33', '#4a2596', '#7b4fd6'],
    glow: '#7cf2b4',
    warm: '#e6b85a',
    pale: '#f6f2ff',
    body: ['#7b4fd6', '#4a2596', '#160c33'],
    ink: '#0a0820',
    dark: true,
  },
  grove: {
    field: ['#05322d', '#0f6b5f', '#1d9c8a'],
    glow: '#ffd27a',
    warm: '#e6b85a',
    pale: '#f2fffc',
    body: ['#1d9c8a', '#0f6b5f', '#05322d'],
    ink: '#03201d',
    dark: true,
  },
} as const satisfies Record<string, Palette>;

export type CardDesign = keyof typeof CARD_DESIGNS;

/** What each design is called where a visitor picks one. */
export const CARD_DESIGN_NAMES: Record<CardDesign, string> = {
  night: 'Night sky',
  dawn: 'First light',
  fern: 'Fern',
  glacier: 'Glacier',
  graphite: 'Graphite',
  aurora: 'Aurora',
  grove: 'Grove',
};

export interface CardArtProps extends SceneProps {
  /**
   * The card's design, one of `CARD_DESIGNS` by name or a palette of your
   * own. Night sky when left out, or the kit's `palette` when that is given.
   */
  design?: CardDesign | Palette;
  /** The invented issuer's name, at the card's top. */
  issuer?: string;
  /** The card's name under it, such as "Everyday card". */
  product?: string;
  /** The name on the card, in capitals. Left empty, the card shows none. */
  holder?: string;
  /** The last four digits, after dots that stand for the rest. */
  lastFour?: string;
  /**
   * The whole number, spaced in fours, for a virtual card a visitor has
   * asked to see. Only ever one of the demo's test numbers.
   */
  number?: string;
  /** A card with no chip, that lives in the app. */
  virtual?: boolean;
  /** A frozen card: its color drained under a frost, and marked Frozen. */
  frozen?: boolean;
  /**
   * What a screen reader says, since it reads none of the words on the card.
   * Left out, a card given a design, words or a state of its own says which
   * card it is, its design by name, its number or its last four digits, and
   * whether it's frozen. The holder's name isn't said: give a `label` where
   * it tells two cards apart.
   */
  label?: string;
}

const DESCRIPTION =
  "The face of an invented payment card: a chip, a contactless mark, its issuer's name, a sparkle mark of its own and the words that say it is a demo.";

/** The slow band of light across the face. */
const MOTION = [
  '.bxs-card-art .card-art-sheen{animation:card-art-sweep 8s ease-in-out infinite}',
  '@keyframes card-art-sweep{0%{transform:translateX(-260px)}50%,100%{transform:translateX(300px)}}',
].join('');

/** A band of color across the foot of the card, its top edge a gentle wave. */
function wave(seed: number, base: number, amp: number): string {
  const next = random(seed);
  const phase = next() * 6.28;
  const freq = between(next, 0.01, 0.02);
  const points: Point[] = [];
  for (let x = -20; x <= 360; x += 38) {
    points.push([x, base + amp * sin(phase + x * freq)]);
  }
  return `${smooth(points)}L360 240L-20 240Z`;
}

/**
 * How far a line of print can run from x = 26: every letter at a wide one's
 * width, since a scene can't measure its words, and to the edge at most.
 */
const run = (word: string, size: number, spacing = 0): number =>
  Math.min(W, 26 + word.length * (size * 0.78 + spacing));

export function CardArt(props: CardArtProps) {
  const {
    seed = 1,
    issuer = 'Demo Bank',
    product = 'Everyday card',
    holder = 'A CARDHOLDER',
    lastFour = '0001',
    number,
    virtual = false,
    frozen = false,
    design: chosen,
    // The frame takes the rest: the card's own props never reach the <svg>.
    ...frame
  } = props;
  const ids = useSceneIds('card-art', props.idPrefix);
  const named = typeof chosen === 'string' ? CARD_DESIGN_NAMES[chosen] : '';
  const plain =
    !virtual &&
    !frozen &&
    !named &&
    [props.issuer, props.product, props.lastFour, number].every(
      word => word === undefined
    );
  const label =
    props.label ??
    (plain
      ? DESCRIPTION
      : `${issuer} ${virtual ? 'virtual card' : product}${
          named ? `, ${named} design` : ''
        }, ${
          number ? `number ${number}` : `ending ${lastFour}`
        }${frozen ? ', frozen' : ''}`);
  const design: Palette =
    typeof chosen === 'string'
      ? CARD_DESIGNS[chosen]
      : (chosen ??
        (props.palette ? paletteFor(props, 'night') : CARD_DESIGNS.night));
  const print = design.dark ? design.pale : design.ink;
  const small = mix(print, design.field[1], 0.3);
  const edge = shade(design.warm, -0.45);
  // A light face has a light glow, so its outline and its sparkle take ink.
  const line = design.dark
    ? design.glow
    : mix(design.ink, design.field[2], 0.5);
  const digitsY = virtual ? 126 : 146;
  // The Frozen mark sits above the digits, wherever they are.
  const markY = virtual ? 68 : 90;
  const digits = number ?? `•••• •••• •••• ${lastFour}`;
  const under = virtual ? 'Virtual card' : product;
  // Where the print and the chip are, as [right, top, bottom] from the left
  // edge. A star there would read as a dot or a mark among the words.
  const printed: [number, number, number][] = [
    [Math.max(run(issuer, 17), run(under, 10.5)), 18, 66],
    [run(digits, number ? 19 : 15, 2), digitsY - 22, digitsY + 10],
    [W, 168, H],
  ];
  if (!virtual) printed.push([114, 70, 118]);

  return (
    <SceneFrame
      {...frame}
      seed={seed}
      name="card-art"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <defs>
        <Linear
          id={ids.id('face')}
          from={[0, 1]}
          to={[1, 0]}
          stops={[
            [0, design.field[0]],
            [0.55, design.field[1]],
            [1, design.field[2]],
          ]}
        />
        <Radial
          id={ids.id('light')}
          cx={0.82}
          cy={0.12}
          r={0.75}
          stops={[
            [0, design.glow, design.dark ? 0.45 : 0.9],
            [1, design.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('sheen')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, design.pale, 0],
            [0.5, design.pale, design.dark ? 0.22 : 0.5],
            [1, design.pale, 0],
          ]}
        />
        <Linear
          id={ids.id('chip')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, shade(design.warm, 0.5)],
            [0.5, design.warm],
            [1, shade(design.warm, -0.25)],
          ]}
        />
        <clipPath id={ids.id('card')}>
          <path d={CARD} />
        </clipPath>
        {frozen && (
          <filter id={ids.id('drain')}>
            <feColorMatrix type="saturate" values="0.35" />
          </filter>
        )}
      </defs>

      <g
        clipPath={ids.url('card')}
        filter={frozen ? ids.url('drain') : undefined}
      >
        <path d={CARD} fill={ids.url('face')} />
        <path d={CARD} fill={ids.url('light')} />
        <path
          d={wave(subSeed(seed, 1), 156, 16)}
          fill={design.glow}
          opacity={design.dark ? 0.1 : 0.35}
        />
        <path
          d={wave(subSeed(seed, 2), 182, 11)}
          fill={design.glow}
          opacity={design.dark ? 0.08 : 0.25}
        />
        <Stars
          seed={subSeed(seed, 3)}
          count={24}
          box={{ x: 8, y: 8, width: 324, height: 150 }}
          palette={design}
          twinkle={false}
          options={{
            r: [0.4, 1.1],
            spacing: 14,
            avoid: (x, y) =>
              printed.some(
                ([right, top, bottom]) => x < right && y > top && y < bottom
              ),
          }}
        />
        <g className="card-art-sheen">
          <path d="M150 -10H205L120 230H65Z" fill={ids.url('sheen')} />
        </g>
        <Sparkle x={303} y={47} size={12} color={line} />

        {!virtual && (
          <>
            <rect
              x={26}
              y={78}
              width={42}
              height={32}
              rx={6}
              fill={ids.url('chip')}
            />
            <path
              d="M26 89H40M26 99H40M54 89H68M54 99H68M40 78V110M54 78V110"
              fill="none"
              stroke={edge}
              strokeOpacity={0.55}
              strokeWidth={1.2}
            />
            <path
              d="M80 88Q86 95 80 102M86 84Q95 95 86 106M92 80Q104 95 92 110"
              fill="none"
              stroke={print}
              strokeOpacity={0.85}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </>
        )}

        <g fontFamily="inherit" fill={print} direction="ltr">
          <text x={26} y={40} fontSize={17} fontWeight={700}>
            {issuer}
          </text>
          <text x={26} y={57} fontSize={10.5} fontWeight={500} fill={small}>
            {under}
          </text>
          {number ? (
            <text
              x={26}
              y={digitsY}
              fontSize={19}
              fontWeight={600}
              letterSpacing={1.5}
            >
              {digits}
            </text>
          ) : (
            <text
              x={26}
              y={digitsY}
              fontSize={15}
              fontWeight={600}
              letterSpacing={2}
            >
              {digits}
            </text>
          )}
          {holder && (
            <text
              x={26}
              y={186}
              fontSize={10}
              fontWeight={600}
              letterSpacing={1.2}
              fill={small}
            >
              {holder}
            </text>
          )}
          <text
            x={26}
            y={200}
            fontSize={7.5}
            fontWeight={700}
            letterSpacing={2.4}
            fill={small}
            opacity={0.85}
          >
            DEMO · NOT A REAL CARD
          </text>
        </g>

        <circle
          cx={295}
          cy={177}
          r={19}
          fill={print}
          fillOpacity={design.dark ? 0.14 : 0.18}
          stroke={print}
          strokeOpacity={0.5}
        />
        <Sparkle x={295} y={177} size={13} color={print} />
      </g>
      <path
        d={roundRect(0.5, 0.5, W - 1, H - 1, 15.5)}
        fill="none"
        {...rim(line, 1, 0.55)}
      />

      {frozen && (
        <g>
          <path d={CARD} fill="#ffffff" opacity={n(design.dark ? 0.3 : 0.45)} />
          <rect
            x={118}
            y={markY}
            width={104}
            height={34}
            rx={17}
            fill="#ffffff"
          />
          <path
            transform={`translate(140 ${markY + 17})`}
            d="M0 -9V9M-7.8 -4.5L7.8 4.5M-7.8 4.5L7.8 -4.5"
            fill="none"
            stroke="#2f6fb8"
            strokeWidth={2}
            strokeLinecap="round"
          />
          <text
            x={155}
            y={markY + 22}
            direction="ltr"
            fontFamily="inherit"
            fontSize={14}
            fontWeight={600}
            fill="#1c2f4a"
          >
            Frozen
          </text>
        </g>
      )}
    </SceneFrame>
  );
}

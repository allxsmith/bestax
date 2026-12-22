/**
 * Garment: the product pictures of a clothes shop, one for each kind of
 * thing it sells, each seen whole against a studio backdrop over its own
 * shadow. Nothing wears them, and none carries a mark.
 *
 * The cloth is the palette's `body`, so a shop draws a product in each of its
 * colors by handing the scene a palette made from that color, which
 * `garmentPalette` builds. Seams, stitches, buttons and the lit edge are all
 * worked out from the cloth and the backdrop, so a product reads whether its
 * cloth is nearly white or nearly black, on a light backdrop or a dark one.
 * The seed moves the creases in the cloth and nothing else.
 *
 * Each product has two closer pictures, for the second and third pictures of
 * a product page, as kinds of their own: `overshirt-detail` looks at the part
 * worth a second look, and `overshirt-cloth` at a patch of its fabric. Each is
 * the product's own picture, drawn larger and moved until that part fills the
 * frame, so it takes the color and the creases its product does.
 */
import type { ReactNode } from 'react';
import {
  Linear,
  Radial,
  SceneFrame,
  between,
  kindOf,
  mix,
  n,
  paletteFor,
  pt,
  random,
  shade,
  subSeed,
  useSceneIds,
  type Palette,
  type Point,
  type SceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 400;
const H = 500;
/** The line every garment is drawn either side of. */
const CX = 200;

/** Each kind, with what its picture shows: block.json's `kinds`. */
const KINDS = {
  overshirt:
    'An overshirt with a pointed collar, a buttoned front and two flapped chest pockets, seen from the front.',
  coat: 'A long coat with wide lapels, three buttons and two flap pockets, seen from the front.',
  'chore-jacket':
    'A chore jacket with a pointed collar, a buttoned front and two patch pockets, seen from the front.',
  knit: 'A crew-neck knitted jumper with ribbed cuffs and a ribbed hem, seen from the front.',
  tee: 'A short-sleeved tee with a crew neck, seen from the front.',
  shirt:
    'A short-sleeved shirt with a pointed collar, a buttoned front, a chest pocket and a curved hem, seen from the front.',
  dress:
    'A short-sleeved dress with a V neck, a tied belt and a flared skirt, seen from the front.',
  trousers:
    'A pair of wide-leg trousers with belt loops, a button and a pressed crease down each leg, seen from the front.',
  skirt:
    'A pleated skirt with a waistband and a button at its side, seen from the front.',
  tote: 'A canvas tote bag with two handles and a stitched patch on its front, standing upright.',
  sneakers:
    'A pair of low lace-up trainers with thick soles, seen from the side.',
  beanie:
    'A ribbed knitted beanie with a turned-up cuff and a small blank label.',
  'overshirt-detail':
    'The chest of an overshirt up close: its collar, two flapped pockets and the buttons down its front.',
  'coat-detail':
    'The front of a long coat up close: its wide lapels and its first buttons.',
  'chore-jacket-detail':
    'The lower front of a chore jacket up close: a stitched patch pocket either side of its buttons.',
  'knit-detail':
    'The neck and chest of a knitted jumper up close, showing its rows of stitches.',
  'tee-detail': 'The neck and chest of a tee up close.',
  'shirt-detail':
    'The chest of a short-sleeved shirt up close: its collar, a flapped pocket and its buttons.',
  'dress-detail': 'The waist of a dress up close, with its tied belt.',
  'trousers-detail':
    'The top of a pair of trousers up close: the waistband, its belt loops and button, and the pockets.',
  'skirt-detail':
    'The waistband of a pleated skirt up close, with its button and the tops of the pleats.',
  'tote-detail':
    'The front of a canvas tote bag up close, with its stitched patch and the foot of each handle.',
  'sneakers-detail': 'The laces and eyelets of a pair of trainers up close.',
  'beanie-detail':
    'The cuff of a knitted beanie up close, with its ribs and its small blank label.',
  'overshirt-cloth':
    'The cloth of an overshirt up close: a diagonal weave, a seam and two buttons.',
  'coat-cloth':
    'The cloth of a long coat up close: a flecked wool, a button and the tops of two pocket flaps.',
  'chore-jacket-cloth':
    'The cloth of a chore jacket up close: a square canvas weave, a seam and two buttons.',
  'knit-cloth':
    'The knit of a jumper up close: rows of stitches above its ribbed hem.',
  'tee-cloth': 'The cloth of a tee up close: a fine square weave.',
  'shirt-cloth':
    'The cloth of a shirt up close: a fine square weave, a seam and its buttons.',
  'dress-cloth':
    'The cloth of a dress up close: a fine square weave with a soft fold.',
  'trousers-cloth':
    'The cloth of a pair of trousers up close: a diagonal weave, a pressed crease and the stitching of a hem.',
  'skirt-cloth':
    'The cloth of a pleated skirt up close: a fine square weave between its pleats.',
  'tote-cloth':
    'The top edge of a canvas tote bag up close: its weave, a row of stitching and the foot of a handle.',
  'sneakers-cloth':
    'The toe of a trainer up close: its canvas, a row of stitching and the edge of its sole.',
  'beanie-cloth':
    'The knit of a beanie up close: rows of stitches drawn in toward its crown.',
} as const;

/** A kind of picture the scene draws: a product, or one of its close views. */
export type GarmentKind = keyof typeof KINDS;

/** A close view of a product: its `detail`, or its `cloth`. */
type View = 'detail' | 'cloth';

/** A product the scene draws whole: a kind that is no close view. */
export type GarmentProduct = Exclude<GarmentKind, `${string}-${View}`>;

const VIEWS: readonly View[] = ['detail', 'cloth'];

/** The product a kind shows, and which close view of it, if it is one. */
function partOf(kind: GarmentKind): { product: GarmentProduct; view?: View } {
  for (const view of VIEWS) {
    if (kind.endsWith(`-${view}`)) {
      return {
        product: kind.slice(0, -view.length - 1) as GarmentProduct,
        view,
      };
    }
  }
  return { product: kind as GarmentProduct };
}

export interface GarmentProps extends SceneProps {
  /**
   * Which picture to draw: a product, such as `coat`, or a close view of one,
   * `coat-detail` or `coat-cloth`. The overshirt when left out.
   */
  kind?: GarmentKind;
}

/** A color's red, green and blue, each from 0 to 1. */
function channels(color: string): [number, number, number] {
  const hex =
    color.length === 4 ? color.replace(/[0-9a-f]/gi, c => c + c) : color;
  const value = parseInt(hex.slice(1), 16);
  return [
    ((value >> 16) & 255) / 255,
    ((value >> 8) & 255) / 255,
    (value & 255) / 255,
  ];
}

/** How light a color is, from 0 to 1, by the weights the eye gives each channel. */
function lightness(color: string): number {
  const [red, green, blue] = channels(color);
  return 0.299 * red + 0.587 * green + 0.114 * blue;
}

/**
 * How far two colors stand apart, from 1 to 21: the contrast ratio, with each
 * channel's curve worked out in plain arithmetic, which stays within a few
 * hundredths of the exact curve's luminance.
 */
function contrast(a: string, b: string): number {
  const luminance = (color: string) => {
    const [red, green, blue] = channels(color).map(
      v => v * v * (0.8 + 0.2 * v)
    );
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const first = luminance(a);
  const second = luminance(b);
  return first > second
    ? (first + 0.05) / (second + 0.05)
    : (second + 0.05) / (first + 0.05);
}

/**
 * The palette that draws a product in one of its colors: `color`, written
 * `#rrggbb`, is the cloth, on a quiet studio backdrop that takes a little of
 * it, light unless `dark` asks for the one a dark page wants.
 */
export function garmentPalette(color: string, dark = false): Palette {
  const tint = (backdrop: string) => mix(backdrop, color, 0.07);
  return {
    field: dark
      ? [tint('#16181e'), tint('#1a1d24'), tint('#21242c')]
      : [tint('#f5f3ef'), tint('#efece6'), tint('#e5e0d7')],
    glow: mix(color, '#ffffff', dark ? 0.45 : 0.25),
    warm: '#a9764c',
    pale: dark ? '#f4f1ea' : '#ffffff',
    body: [shade(color, 0.14), color, shade(color, -0.16)],
    ink: mix(shade(color, -0.7), '#0b0c10', 0.5),
    dark,
  };
}

/**
 * Where each close view looks, in the picture's own units: the left, the top
 * and the width of a box of the picture's shape, which the view fills.
 * `detail` is the part worth a second look, a pocket and its buttons or a
 * cuff, and `cloth` a patch of the fabric near a seam.
 */
const CLOSE_UPS: Record<
  GarmentProduct,
  Record<View, readonly [x: number, y: number, width: number]>
> = {
  overshirt: { detail: [120, 72, 160], cloth: [154, 241, 80] },
  coat: { detail: [120, 72, 160], cloth: [154, 295, 80] },
  'chore-jacket': { detail: [120, 201, 160], cloth: [144, 185, 80] },
  knit: { detail: [120, 61, 160], cloth: [160, 293, 80] },
  tee: { detail: [120, 83, 160], cloth: [154, 301, 80] },
  shirt: { detail: [116, 75, 160], cloth: [160, 285, 80] },
  dress: { detail: [120, 145, 160], cloth: [134, 305, 80] },
  trousers: { detail: [120, 54, 160], cloth: [102, 355, 80] },
  skirt: { detail: [160, 47, 160], cloth: [154, 315, 80] },
  tote: { detail: [120, 185, 160], cloth: [88, 185, 80] },
  sneakers: { detail: [114, 155, 160], cloth: [64, 255, 80] },
  beanie: { detail: [120, 206, 160], cloth: [154, 155, 80] },
};

/** The colors one garment is drawn in, worked out from its palette. */
interface Paint {
  /** The cloth, lit to shaded. */
  body: readonly [string, string, string];
  /** The outline: lit where the cloth stands off its backdrop, drawn where it would melt into it. */
  edge: string;
  edgeOpacity: number;
  /** Seams, creases and the weave. */
  line: string;
  /** How strong those lines run, so pale lines on deep cloth stay as quiet as deep ones on pale. */
  lineScale: number;
  /** Top stitching. */
  stitch: string;
  /** Buttons. */
  button: string;
  /** Leather and labels. */
  patch: string;
  /** The shaded inside of a neck or a shoe. */
  inside: string;
  pale: string;
}

function paintOf(p: Palette): Paint {
  const cloth = lightness(p.body[1]);
  const backdrop = lightness(p.field[1]);
  const deep = cloth < 0.26;
  const light = cloth > 0.62;
  // Cloth that stands under 3:1 off its backdrop leans on its outline: a
  // darker line on a light backdrop, and a stronger lit one on a dark one.
  // The backdrop runs through three colors under a pool of light, so the
  // cloth is held to the one it stands off least, and a little above 3:1.
  const apart = p.field
    .map(field => contrast(p.body[1], field))
    .reduce((least, ratio) => (ratio < least ? ratio : least));
  const close = apart < 3.6;
  const drawn = close && backdrop > 0.5;
  return {
    body: p.body,
    edge: drawn
      ? shade(p.body[2], -0.5)
      : mix(p.body[0], p.pale, close ? 0.6 : 0.42),
    edgeOpacity: drawn ? 0.85 : close ? 0.8 : 0.6,
    line: deep ? mix(p.body[0], p.pale, 0.5) : mix(p.body[2], p.ink, 0.75),
    lineScale: deep ? 0.7 : 1,
    stitch: light ? mix(p.body[2], p.ink, 0.45) : p.pale,
    button: light ? mix(p.body[2], p.ink, 0.3) : mix(p.body[1], p.pale, 0.62),
    patch: mix(p.warm, p.body[2], 0.3),
    inside: deep ? shade(p.body[2], -0.55) : shade(p.body[2], -0.38),
    pale: p.pale,
  };
}

/** The weave a cloth shows. */
type Weave = 'knit' | 'twill' | 'linen' | 'canvas' | 'wool';

const WEAVES: Record<GarmentProduct, Weave> = {
  overshirt: 'twill',
  coat: 'wool',
  'chore-jacket': 'canvas',
  knit: 'knit',
  tee: 'linen',
  shirt: 'linen',
  dress: 'linen',
  trousers: 'twill',
  skirt: 'linen',
  tote: 'canvas',
  sneakers: 'canvas',
  beanie: 'knit',
};

/** A weave as a pattern that tiles across the cloth. */
function WeavePattern({
  id,
  weave,
  paint,
}: {
  id: string;
  weave: Weave;
  paint: Paint;
}) {
  const k = paint.lineScale;
  switch (weave) {
    case 'knit':
      return (
        <pattern id={id} width={10} height={9} patternUnits="userSpaceOnUse">
          <path
            d="M1 1L5 7L9 1"
            fill="none"
            stroke={paint.line}
            strokeOpacity={n(0.22 * k)}
            strokeWidth={1.3}
            strokeLinecap="round"
          />
        </pattern>
      );
    case 'twill':
      return (
        <pattern
          id={id}
          width={7}
          height={7}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-35)"
        >
          <line
            x1={0}
            y1={0}
            x2={0}
            y2={7}
            stroke={paint.line}
            strokeOpacity={n(0.12 * k)}
            strokeWidth={2}
          />
        </pattern>
      );
    case 'linen':
      return (
        <pattern id={id} width={6} height={6} patternUnits="userSpaceOnUse">
          <path
            d="M0 2H6M3 0V6"
            stroke={paint.line}
            strokeOpacity={n(0.08 * k)}
            strokeWidth={1}
          />
        </pattern>
      );
    case 'canvas':
      return (
        <pattern id={id} width={5} height={5} patternUnits="userSpaceOnUse">
          <path
            d="M0 1H5M1 0V5"
            stroke={paint.line}
            strokeOpacity={n(0.11 * k)}
            strokeWidth={1}
          />
        </pattern>
      );
    case 'wool':
      return (
        <pattern id={id} width={9} height={9} patternUnits="userSpaceOnUse">
          <circle cx={2} cy={3} r={0.9} fill={paint.pale} fillOpacity={0.14} />
          <circle
            cx={6.5}
            cy={7}
            r={0.9}
            fill={paint.line}
            fillOpacity={n(0.2 * k)}
          />
        </pattern>
      );
  }
}

/**
 * A shape painted as cloth: its color, its weave, the shade down each side,
 * the light across its shoulder and its outline. `fill` names another
 * gradient than the cloth's own, for a part in shadow.
 */
function Cloth({
  d,
  ids,
  paint,
  fill = 'cloth',
  weave = true,
}: {
  d: string;
  ids: SceneIds;
  paint: Paint;
  fill?: string;
  weave?: boolean;
}) {
  return (
    <g>
      <path d={d} fill={ids.url(fill)} />
      {weave ? <path d={d} fill={ids.url('weave')} /> : null}
      <path d={d} fill={ids.url('side')} />
      <path d={d} fill={ids.url('sheen')} />
      <path
        d={d}
        fill="none"
        stroke={paint.edge}
        strokeWidth={2.2}
        strokeOpacity={paint.edgeOpacity}
        strokeLinejoin="round"
      />
    </g>
  );
}

/** The stroke of a seam or a crease, `opacity` strong on mid cloth. */
const seam = (paint: Paint, width = 1.6, opacity = 0.45) => ({
  fill: 'none',
  stroke: paint.line,
  strokeWidth: width,
  strokeOpacity: n(opacity * paint.lineScale),
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

/** The stroke of a row of top stitching. */
const stitch = (paint: Paint) => ({
  fill: 'none',
  stroke: paint.stitch,
  strokeWidth: 1.2,
  strokeOpacity: 0.4,
  strokeDasharray: '4 4',
  strokeLinecap: 'round' as const,
});

/** The fill and ring of a button, or of anything edged like one. */
const edged = (paint: Paint, fill: string) => ({
  fill,
  stroke: paint.line,
  strokeOpacity: n(0.45 * paint.lineScale),
  strokeWidth: 1,
});

/**
 * A soft crease from (x, y), running (dx, dy) and bowed by `bow`, each moved
 * a little by the seed's stream, so no two seeds crease alike.
 */
function crease(
  next: () => number,
  [x, y]: Point,
  [dx, dy]: Point,
  bow: Point,
  vary = 5
): string {
  const j = () => between(next, -vary, vary);
  const start: Point = [x + j() / 2, y + j() / 2];
  const mid: Point = [dx / 2 + bow[0] + j(), dy / 2 + bow[1] + j()];
  const end: Point = [dx + j(), dy + j()];
  return `M${pt(start)}q${pt(mid)} ${pt(end)}`;
}

/** The same point on the other side of the garment. */
const across = ([x, y]: Point): Point => [2 * CX - x, y];

/** One span of an outline: a line to `p`, or a curve by its two handles. */
interface Span {
  p: Point;
  c1?: Point;
  c2?: Point;
}

/** A left half as path commands, from `start`. */
function forward(start: Point, spans: readonly Span[]): string {
  let d = `M${pt(start)}`;
  for (const s of spans) {
    d += s.c1 && s.c2 ? `C${pt(s.c1)} ${pt(s.c2)} ${pt(s.p)}` : `L${pt(s.p)}`;
  }
  return d;
}

/** The same half on the other side, walked back from its last point to its first. */
function back(start: Point, spans: readonly Span[]): string {
  const points = [start, ...spans.map(s => s.p)];
  let d = '';
  for (let i = spans.length - 1; i >= 0; i--) {
    const s = spans[i];
    const to = across(points[i]);
    d +=
      s.c1 && s.c2
        ? `C${pt(across(s.c2))} ${pt(across(s.c1))} ${pt(to)}`
        : `L${pt(to)}`;
  }
  return d;
}

/**
 * A garment for the upper body, by its measurements: each point is how far
 * it sits from the middle line, and how far down.
 */
interface Upper {
  neckWidth: number;
  neckY: number;
  /** How far the neckline drops at the front. */
  dip: number;
  shoulder: Point;
  arm: Point;
  waist: Point;
  hem: Point;
  /** How far the hem's middle hangs below its corners. */
  hemCurve?: number;
  sleeve: { cuff: Point; width: number };
  collar: 'shirt' | 'lapel' | 'crew' | 'v';
  placket?: 'buttons';
  pockets?: 'chest' | 'chest-pair' | 'patch' | 'flap';
  rib?: boolean;
  belt?: boolean;
}

const UPPERS: Partial<Record<GarmentProduct, Upper>> = {
  overshirt: {
    neckWidth: 26,
    neckY: 66,
    dip: 22,
    shoulder: [98, 86],
    arm: [80, 172],
    waist: [82, 300],
    hem: [86, 404],
    hemCurve: 12,
    sleeve: { cuff: [148, 352], width: 36 },
    collar: 'shirt',
    placket: 'buttons',
    pockets: 'chest-pair',
  },
  coat: {
    neckWidth: 30,
    neckY: 62,
    dip: 124,
    shoulder: [94, 84],
    arm: [74, 170],
    waist: [74, 270],
    hem: [94, 458],
    sleeve: { cuff: [146, 350], width: 36 },
    collar: 'lapel',
    pockets: 'flap',
  },
  'chore-jacket': {
    neckWidth: 26,
    neckY: 66,
    dip: 22,
    shoulder: [98, 86],
    arm: [82, 172],
    waist: [84, 300],
    hem: [88, 400],
    sleeve: { cuff: [148, 346], width: 36 },
    collar: 'shirt',
    placket: 'buttons',
    pockets: 'patch',
  },
  knit: {
    neckWidth: 30,
    neckY: 70,
    dip: 20,
    shoulder: [98, 92],
    arm: [82, 176],
    waist: [80, 300],
    hem: [82, 400],
    sleeve: { cuff: [146, 362], width: 32 },
    collar: 'crew',
    rib: true,
  },
  tee: {
    neckWidth: 30,
    neckY: 92,
    dip: 22,
    shoulder: [92, 112],
    arm: [80, 200],
    waist: [80, 300],
    hem: [82, 412],
    sleeve: { cuff: [134, 214], width: 44 },
    collar: 'crew',
  },
  shirt: {
    neckWidth: 26,
    neckY: 84,
    dip: 20,
    shoulder: [92, 104],
    arm: [80, 196],
    waist: [82, 300],
    hem: [86, 412],
    hemCurve: 16,
    sleeve: { cuff: [130, 214], width: 44 },
    collar: 'shirt',
    placket: 'buttons',
    pockets: 'chest',
  },
  dress: {
    neckWidth: 28,
    neckY: 70,
    dip: 40,
    shoulder: [70, 82],
    arm: [64, 156],
    waist: [58, 222],
    hem: [148, 462],
    hemCurve: 8,
    sleeve: { cuff: [108, 166], width: 38 },
    collar: 'v',
    belt: true,
  },
};

function UpperGarment({
  g,
  paint,
  ids,
  seed,
}: {
  g: Upper;
  paint: Paint;
  ids: SceneIds;
  seed: number;
}) {
  const next = random(seed);
  const N: Point = [CX - g.neckWidth, g.neckY];
  const S: Point = [CX - g.shoulder[0], g.shoulder[1]];
  const A: Point = [CX - g.arm[0], g.arm[1]];
  const Wa: Point = [CX - g.waist[0], g.waist[1]];
  const Hm: Point = [CX - g.hem[0], g.hem[1]];
  const CO: Point = [CX - g.sleeve.cuff[0], g.sleeve.cuff[1]];
  const CI: Point = [CO[0] + g.sleeve.width, CO[1] + g.sleeve.width * 0.22];
  const long = CO[1] - S[1] > 120;
  const open = g.collar === 'lapel' || g.collar === 'v';
  const drop = Wa[1] - A[1];
  const fall = Hm[1] - Wa[1];
  const spans: Span[] = [
    { p: S, c1: [N[0] - 10, N[1] + 2], c2: [S[0] + 14, S[1] - 4] },
    {
      p: CO,
      c1: [S[0] - 16, S[1] + 26],
      c2: [CO[0] - (long ? 4 : 10), CO[1] - (long ? 70 : 20)],
    },
    { p: CI },
    {
      p: A,
      c1: [CI[0] + (long ? 2 : -4), CI[1] - (long ? 70 : 10)],
      c2: [A[0] - 6, A[1] + (long ? 40 : 8)],
    },
    {
      p: Wa,
      c1: [A[0], A[1] + drop * 0.45],
      c2: [Wa[0], Wa[1] - drop * 0.3],
    },
    {
      p: Hm,
      c1: [Wa[0], Wa[1] + fall * 0.35],
      c2: [Hm[0] + (Wa[0] - Hm[0]) * 0.25, Hm[1] - fall * 0.25],
    },
  ];
  const curve = g.hemCurve ?? 0;
  const hemLine = curve
    ? `C${pt([CX - g.hem[0] * 0.45, Hm[1] + curve])} ${pt([CX + g.hem[0] * 0.45, Hm[1] + curve])} ${pt(across(Hm))}`
    : `L${pt(across(Hm))}`;
  const front: Point = [CX, g.neckY + g.dip];
  const neckFront = open
    ? `L${pt(front)}L${pt(N)}`
    : `C${pt([across(N)[0] - 4, front[1]])} ${pt([N[0] + 4, front[1]])} ${pt(N)}`;
  const body = `${forward(N, spans)}${hemLine}${back(N, spans)}${neckFront}Z`;
  // The back of the neck, seen through the opening.
  const inside = open
    ? `M${pt(N)}L${pt(front)}L${pt(across(N))}C${pt([across(N)[0] - 4, g.neckY + 10])} ${pt([N[0] + 4, g.neckY + 10])} ${pt(N)}Z`
    : `M${pt(N)}C${pt([N[0] + 4, front[1]])} ${pt([across(N)[0] - 4, front[1]])} ${pt(across(N))}C${pt([across(N)[0] - 4, g.neckY + 9])} ${pt([N[0] + 4, g.neckY + 9])} ${pt(N)}Z`;
  /** How low the hem hangs at `x`. */
  const hemAt = (x: number) => {
    const t = (x - CX) / g.hem[0];
    return Hm[1] + curve * 0.75 * (1 - t * t);
  };
  const sides = [1, -1] as const;
  /** `p` on the left for 1, and on the right for -1. */
  const side = (s: 1 | -1, p: Point): Point => (s === 1 ? p : across(p));
  const ribFill = shade(paint.body[2], -0.06);
  const buttons = g.placket === 'buttons' ? 6 : 0;

  return (
    <g>
      <path d={inside} fill={paint.inside} />
      <Cloth d={body} ids={ids} paint={paint} />
      {sides.map(s => {
        const sh = side(s, S);
        const ar = side(s, A);
        return (
          <path
            key={s}
            d={`M${pt(sh)}C${pt([sh[0] + s * 10, sh[1] + 40])} ${pt([ar[0] - s * 4, ar[1] - 30])} ${pt(ar)}`}
            {...seam(paint, 1.4, 0.35)}
          />
        );
      })}
      {sides.map(s => (
        <path
          key={s}
          d={crease(
            next,
            side(s, [A[0] + 14, A[1] + 16]),
            [s * 6, 70],
            [s * 12, 0]
          )}
          {...seam(paint, 3, 0.1)}
        />
      ))}
      {long
        ? sides.map(s => (
            <path
              key={s}
              d={crease(
                next,
                side(s, [CO[0] + 8, CO[1] - 110]),
                [s * 22, -2],
                [0, 7],
                3
              )}
              {...seam(paint, 2.5, 0.14)}
            />
          ))
        : null}
      {open ? null : (
        <path
          d={`M${pt([N[0] + 1, g.neckY + 3])}C${pt([N[0] + 5, front[1] + 7])} ${pt([across(N)[0] - 5, front[1] + 7])} ${pt([across(N)[0] - 1, g.neckY + 3])}`}
          {...seam(paint, g.rib ? 10 : 6, 0.12)}
          strokeLinecap="butt"
        />
      )}
      {g.rib ? (
        <g>
          <path
            d={`M${pt([Hm[0] + 1, Hm[1] - 26])}C${pt([CX - 40, Hm[1] - 24])} ${pt([CX + 40, Hm[1] - 24])} ${pt([across(Hm)[0] - 1, Hm[1] - 26])}L${pt(across(Hm))}L${pt(Hm)}Z`}
            fill={ribFill}
          />
          {Array.from({ length: Math.floor((g.hem[0] * 2) / 7) }, (_, i) => (
            <line
              key={i}
              x1={n(Hm[0] + 5 + i * 7)}
              y1={n(Hm[1] - 24)}
              x2={n(Hm[0] + 5 + i * 7)}
              y2={n(Hm[1] - 2)}
              stroke={paint.line}
              strokeOpacity={n(0.2 * paint.lineScale)}
              strokeWidth={1.4}
            />
          ))}
          {sides.map(s => {
            const co = side(s, CO);
            const ci = side(s, CI);
            return (
              <path
                key={s}
                d={`M${pt(co)}L${pt(ci)}L${pt([ci[0] + s * 2, ci[1] - 24])}L${pt([co[0] + s * 3, co[1] - 26])}Z`}
                fill={ribFill}
                stroke={paint.edge}
                strokeOpacity={n(paint.edgeOpacity * 0.6)}
                strokeWidth={1.2}
                strokeLinejoin="round"
              />
            );
          })}
        </g>
      ) : (
        sides.map(s => {
          const co = side(s, CO);
          const ci = side(s, CI);
          return (
            <path
              key={s}
              d={`M${pt([co[0] + s * 2, co[1] - 16])}L${pt([ci[0] + s, ci[1] - 15])}`}
              {...seam(paint, 1.4, 0.35)}
            />
          );
        })
      )}
      {g.collar === 'shirt'
        ? sides.map(s => {
            const c = side(s, N);
            return (
              <path
                key={s}
                d={`M${pt([c[0] - s * 4, g.neckY - 6])}L${pt([c[0] - s * 20, g.neckY + 40])}L${pt([CX - s * 3, front[1] + 8])}C${pt([CX - s * 16, g.neckY + 14])} ${pt([c[0] + s * 6, g.neckY + 4])} ${pt([c[0] - s * 4, g.neckY - 6])}Z`}
                fill={paint.body[0]}
                stroke={paint.edge}
                strokeOpacity={paint.edgeOpacity}
                strokeWidth={1.6}
                strokeLinejoin="round"
              />
            );
          })
        : null}
      {g.collar === 'lapel'
        ? sides.map(s => {
            const c = side(s, N);
            return (
              <path
                key={s}
                d={`M${pt([c[0] + s * 6, g.neckY - 4])}L${pt([c[0] - s * 30, g.neckY + 58])}L${pt([c[0] - s * 18, g.neckY + 66])}L${pt([c[0] - s * 24, g.neckY + 78])}L${pt([CX - s * 2, front[1]])}L${pt([c[0] + s * 10, g.neckY + 26])}Z`}
                fill={paint.body[0]}
                stroke={paint.edge}
                strokeOpacity={paint.edgeOpacity}
                strokeWidth={1.6}
                strokeLinejoin="round"
              />
            );
          })
        : null}
      {buttons ? (
        <g>
          <path
            d={`M${CX + 8} ${n(front[1] + 6)}V${n(hemAt(CX + 8) - 2)}`}
            {...seam(paint, 1.3, 0.4)}
          />
          {Array.from({ length: buttons }, (_, i) => {
            const top = front[1] + 22;
            const y = top + ((Hm[1] - 30 - top) / (buttons - 1)) * i;
            return (
              <circle
                key={i}
                cx={CX}
                cy={n(y)}
                r={5}
                {...edged(paint, paint.button)}
              />
            );
          })}
        </g>
      ) : null}
      {g.collar === 'lapel' ? (
        <g>
          <path
            d={`M${CX} ${n(front[1])}V${n(hemAt(CX) - 1)}`}
            {...seam(paint, 1.5, 0.45)}
          />
          {[0, 1, 2].map(i => (
            <circle
              key={i}
              cx={CX + 16}
              cy={n(front[1] + 26 + i * 58)}
              r={6.5}
              {...edged(paint, paint.button)}
            />
          ))}
        </g>
      ) : null}
      {g.pockets === 'chest' || g.pockets === 'chest-pair'
        ? (g.pockets === 'chest-pair' ? sides : ([1] as const)).map(s => {
            const x = n(CX - s * (g.shoulder[0] * 0.5) - 23);
            const y = front[1] + 34;
            return (
              <g key={s}>
                <rect
                  x={x}
                  y={y}
                  width={46}
                  height={52}
                  rx={5}
                  {...edged(paint, paint.body[1])}
                  strokeWidth={1.4}
                />
                <rect
                  x={x + 4}
                  y={y + 4}
                  width={38}
                  height={44}
                  rx={3}
                  {...stitch(paint)}
                />
                <path
                  d={`M${x - 2} ${y}h50v15q-25 7 -50 0Z`}
                  {...edged(paint, paint.body[0])}
                  strokeWidth={1.4}
                  strokeLinejoin="round"
                />
                <circle
                  cx={x + 23}
                  cy={y + 11}
                  r={3}
                  {...edged(paint, paint.button)}
                />
              </g>
            );
          })
        : null}
      {g.pockets === 'patch'
        ? sides.map(s => {
            const x = n(CX - s * (g.hem[0] * 0.55) - 30);
            const y = Hm[1] - 110;
            return (
              <g key={s}>
                <rect
                  x={x}
                  y={y}
                  width={60}
                  height={66}
                  rx={6}
                  {...edged(paint, paint.body[1])}
                  strokeWidth={1.4}
                />
                <rect
                  x={x + 4}
                  y={y + 4}
                  width={52}
                  height={58}
                  rx={4}
                  {...stitch(paint)}
                />
              </g>
            );
          })
        : null}
      {g.pockets === 'flap'
        ? sides.map(s => {
            const x = n(CX - s * (g.hem[0] * 0.55) - 30);
            const y = Hm[1] - 130;
            return (
              <path
                key={s}
                d={`M${x} ${y}h60v14q-30 6 -60 0Z`}
                {...edged(paint, paint.body[0])}
                strokeWidth={1.4}
                strokeLinejoin="round"
              />
            );
          })
        : null}
      {g.belt ? (
        <g>
          <path
            d={`M${pt([Wa[0] - 2, Wa[1] - 9])}C${pt([CX - 40, Wa[1] - 5])} ${pt([CX + 40, Wa[1] - 5])} ${pt([across(Wa)[0] + 2, Wa[1] - 9])}V${n(Wa[1] + 9)}C${pt([CX + 40, Wa[1] + 13])} ${pt([CX - 40, Wa[1] + 13])} ${pt([Wa[0] - 2, Wa[1] + 9])}Z`}
            fill={paint.body[2]}
            stroke={paint.edge}
            strokeOpacity={n(paint.edgeOpacity * 0.6)}
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
          <path
            d={`M${CX + 18} ${n(Wa[1] + 4)}q-6 34 10 54M${CX + 18} ${n(Wa[1] + 4)}q18 24 22 56`}
            fill="none"
            stroke={paint.body[2]}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <path
            d={`M${CX + 18} ${n(Wa[1] + 4)}q22 -26 34 -6q-14 14 -34 6Z`}
            fill={paint.body[1]}
            stroke={paint.body[2]}
            strokeWidth={5}
            strokeLinejoin="round"
          />
          {sides.map(s => (
            <path
              key={s}
              d={crease(
                next,
                [CX - s * 40, Wa[1] + 34],
                [-s * 34, 150],
                [-s * 4, 0],
                8
              )}
              {...seam(paint, 2.4, 0.13)}
            />
          ))}
        </g>
      ) : null}
    </g>
  );
}

function Trousers({
  paint,
  ids,
  seed,
}: {
  paint: Paint;
  ids: SceneIds;
  seed: number;
}) {
  const next = random(seed);
  return (
    <g>
      <Cloth
        d="M112 62L288 62C296 100 300 130 300 160C304 300 308 400 310 462L212 462C210 380 206 262 200 206C194 262 190 380 188 462L90 462C92 400 96 300 100 160C100 130 104 100 112 62Z"
        ids={ids}
        paint={paint}
      />
      <path
        d="M112 62L288 62L290 86L110 86Z"
        fill={paint.body[2]}
        stroke={paint.edge}
        strokeOpacity={paint.edgeOpacity}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      {[128, 170, 230, 272].map(x => (
        <rect
          key={x}
          x={x - 4}
          y={58}
          width={8}
          height={32}
          rx={2}
          {...edged(paint, paint.body[1])}
        />
      ))}
      <circle cx={200} cy={74} r={5} {...edged(paint, paint.button)} />
      <path d="M204 88C222 120 224 160 206 194" {...seam(paint, 1.4, 0.4)} />
      <path d="M116 94L140 150M284 94L260 150" {...seam(paint, 1.4, 0.4)} />
      <path d="M150 90L142 462M250 90L258 462" {...seam(paint, 2, 0.16)} />
      <path d="M92 444L188 444M212 444L308 444" {...seam(paint, 1.4, 0.3)} />
      {([1, -1] as const).map(s => (
        <path
          key={s}
          d={crease(next, [CX - s * 84, 286], [s * 30, 10], [0, 8], 6)}
          {...seam(paint, 2.6, 0.12)}
        />
      ))}
      {([1, -1] as const).map(s => (
        <path
          key={s}
          d={crease(next, [CX - s * 26, 330], [-s * 26, 14], [0, 6], 6)}
          {...seam(paint, 2.6, 0.1)}
        />
      ))}
    </g>
  );
}

function Skirt({
  paint,
  ids,
  seed,
}: {
  paint: Paint;
  ids: SceneIds;
  seed: number;
}) {
  const next = random(seed);
  return (
    <g>
      <Cloth
        d="M136 70L264 70C300 180 330 300 352 424C300 444 250 436 200 446C150 436 100 444 48 424C70 300 100 180 136 70Z"
        ids={ids}
        paint={paint}
      />
      {[-3, -2, -1, 0, 1, 2, 3].map(i => {
        // Each pleat falls from the waistband to its own place on the hem.
        const foot = n(200 + i * 44 + between(next, -5, 5));
        // The hem curls up toward the skirt's sides, so the outer pleats
        // stop higher than the rest.
        const hem = i === 3 || i === -3 ? 426 : 436;
        return (
          <path
            key={i}
            d={`M${200 + i * 18} 96L${foot} ${hem}`}
            {...seam(paint, i % 2 ? 2.4 : 1.4, i % 2 ? 0.16 : 0.32)}
          />
        );
      })}
      <path
        d="M136 70L264 70L268 94L132 94Z"
        fill={paint.body[2]}
        stroke={paint.edge}
        strokeOpacity={paint.edgeOpacity}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <circle cx={252} cy={82} r={4.5} {...edged(paint, paint.button)} />
    </g>
  );
}

function Tote({
  paint,
  ids,
  seed,
}: {
  paint: Paint;
  ids: SceneIds;
  seed: number;
}) {
  const next = random(seed);
  const strap = shade(paint.body[1], -0.12);
  const handle = 'M140 200C140 96 260 96 260 200';
  return (
    <g>
      <path
        d="M150 198C150 112 250 112 250 198"
        fill="none"
        stroke={shade(strap, -0.22)}
        strokeWidth={13}
        strokeLinecap="round"
      />
      <Cloth
        d="M88 196L312 196L324 418Q326 442 300 442L100 442Q74 442 76 418Z"
        ids={ids}
        paint={paint}
      />
      <path
        d="M88 196L312 196L313 222L87 222Z"
        fill={paint.body[2]}
        opacity={0.55}
      />
      <path d="M90 216L310 216" {...stitch(paint)} />
      <path
        d={handle}
        fill="none"
        stroke={paint.edge}
        strokeOpacity={paint.edgeOpacity}
        strokeWidth={17}
        strokeLinecap="round"
      />
      <path
        d={handle}
        fill="none"
        stroke={strap}
        strokeWidth={14}
        strokeLinecap="round"
      />
      <rect x={132} y={196} width={16} height={44} rx={3} fill={strap} />
      <rect x={252} y={196} width={16} height={44} rx={3} fill={strap} />
      <path
        d="M134 232L146 232M134 236L146 236M254 232L266 232M254 236L266 236"
        {...stitch(paint)}
        strokeDasharray="2 2"
      />
      <rect
        x={176}
        y={262}
        width={48}
        height={30}
        rx={5}
        fill={paint.patch}
        stroke={shade(paint.patch, -0.4)}
        strokeOpacity={0.6}
      />
      <rect
        x={180}
        y={266}
        width={40}
        height={22}
        rx={3}
        fill="none"
        stroke={paint.pale}
        strokeOpacity={0.5}
        strokeDasharray="3 3"
      />
      <path d="M100 430L300 430" {...seam(paint, 1.2, 0.3)} />
      <path
        d={crease(next, [104, 262], [8, 124], [10, 0], 6)}
        {...seam(paint, 3, 0.1)}
      />
      <path
        d={crease(next, [298, 252], [-6, 132], [-10, 0], 6)}
        {...seam(paint, 3, 0.1)}
      />
    </g>
  );
}

/** One trainer, seen from its outer side; `fill` names its cloth gradient. */
function Shoe({
  paint,
  ids,
  fill,
  sole,
  creases,
}: {
  paint: Paint;
  ids: SceneIds;
  fill: string;
  sole: string;
  creases: ReactNode;
}) {
  const far = fill !== 'cloth';
  const body = far ? paint.body.map(c => shade(c, -0.16)) : paint.body;
  return (
    <g>
      <path
        d="M44 322Q42 354 84 356L326 356Q362 354 360 320Q330 334 280 334L96 334Q58 334 44 322Z"
        fill={sole}
        stroke={shade(sole, -0.28)}
        strokeOpacity={0.8}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <path
        d="M50 344L356 342"
        stroke={shade(sole, -0.34)}
        strokeOpacity={0.6}
        strokeWidth={1.4}
      />
      <Cloth
        d="M50 322C46 290 68 272 112 266C150 260 178 244 200 226C216 212 230 204 250 202L316 202C340 202 352 214 354 234L358 322Q300 336 200 336Q100 336 50 322Z"
        ids={ids}
        paint={paint}
        fill={fill}
      />
      <path
        d="M50 322C46 294 64 278 100 272C110 290 110 314 104 334Q66 332 50 322Z"
        fill={shade(body[0], 0.08)}
        opacity={0.9}
      />
      <path
        d="M250 204C274 192 318 192 334 204C318 214 270 216 250 204Z"
        fill={paint.inside}
      />
      <path d="M338 206L356 212L358 262L344 262Z" fill={shade(body[2], -0.2)} />
      <path d="M58 316Q200 330 352 314" {...stitch(paint)} />
      {creases}
      {[0, 1, 2, 3, 4].map(i => (
        <circle
          key={i}
          cx={172 + i * 16}
          cy={248 - i * 9}
          r={3}
          fill={paint.inside}
        />
      ))}
      {[0, 1, 2, 3].map(i => (
        <path
          key={i}
          d={`M${168 + i * 16} ${236 - i * 9}L${190 + i * 16} ${254 - i * 9}`}
          stroke={sole}
          strokeWidth={4}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}

function Sneakers({
  paint,
  ids,
  seed,
  sole,
}: {
  paint: Paint;
  ids: SceneIds;
  seed: number;
  sole: string;
}) {
  const next = random(seed);
  const toe = (
    <g>
      <path
        d={crease(next, [118, 282], [22, 30], [10, 0], 4)}
        {...seam(paint, 2.4, 0.14)}
      />
      <path
        d={crease(next, [142, 272], [20, 34], [10, 0], 4)}
        {...seam(paint, 2.4, 0.12)}
      />
    </g>
  );
  return (
    <g transform="translate(-24 -10) scale(1.05)">
      <g transform="translate(22 -34)">
        <Shoe
          paint={paint}
          ids={ids}
          fill="cloth-far"
          sole={shade(sole, -0.14)}
          creases={null}
        />
      </g>
      <Shoe paint={paint} ids={ids} fill="cloth" sole={sole} creases={toe} />
    </g>
  );
}

function Beanie({
  paint,
  ids,
  seed,
}: {
  paint: Paint;
  ids: SceneIds;
  seed: number;
}) {
  const next = random(seed);
  return (
    <g>
      <Cloth
        d="M92 300C90 188 140 136 200 136C260 136 310 188 308 300Z"
        ids={ids}
        paint={paint}
      />
      {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => (
        <path
          key={i}
          d={`M${200 + i * 24} 296Q${n(200 + i * 18 + between(next, -3, 3))} 200 ${200 + i * 4} 142`}
          {...seam(paint, 2, 0.12)}
        />
      ))}
      <Cloth
        d="M84 292Q200 280 316 292L318 350Q200 364 82 350Z"
        ids={ids}
        paint={paint}
        fill="cuff"
        weave={false}
      />
      {Array.from({ length: 33 }, (_, i) => {
        // The ribs follow the cuff's two bows and stop just inside them: its
        // top edge rises 6 to the middle, and its bottom one falls 7.
        const x = 88 + i * 7;
        const t = (x - 200) / 116;
        const sag = 6 * (1 - t * t);
        return (
          <line
            key={i}
            x1={x}
            y1={n(293.5 - sag)}
            x2={x}
            y2={n(348.5 + sag * 1.16)}
            stroke={paint.line}
            strokeOpacity={n(0.2 * paint.lineScale)}
            strokeWidth={1.5}
          />
        );
      })}
      <rect
        x={182}
        y={306}
        width={36}
        height={24}
        rx={4}
        fill={paint.patch}
        stroke={shade(paint.patch, -0.4)}
        strokeOpacity={0.6}
      />
    </g>
  );
}

/** Where each garment's shadow falls: its middle, how low, and how wide. */
const SHADOWS: Partial<
  Record<GarmentProduct, readonly [number, number, number]>
> = {
  sneakers: [200, 370, 172],
  beanie: [200, 372, 130],
  tote: [200, 452, 130],
};

export function Garment(props: GarmentProps) {
  const kind = kindOf(KINDS, props.kind);
  const { seed = 1, label = KINDS[kind] } = props;
  const ids = useSceneIds('garment', props.idPrefix);
  const p = paletteFor(props, 'sunlit');
  const paint = paintOf(p);
  const { product, view } = partOf(kind);
  const upper = UPPERS[product];
  // A close view is the whole picture, grown until its box fills the frame.
  const [boxX, boxY, boxWidth] = view ? CLOSE_UPS[product][view] : [0, 0, W];
  const zoom = W / boxWidth;
  const creases = subSeed(seed, 1);
  const [shadowX, shadowY, shadowR] = SHADOWS[product] ?? [200, 478, 110];
  const sole = mix(p.pale, p.warm, 0.12);
  const shadeColor = mix(p.body[2], p.ink, 0.8);

  return (
    <SceneFrame {...props} name="garment" width={W} height={H} label={label}>
      <defs>
        <Linear
          id={ids.id('field')}
          stops={[
            [0, p.field[0]],
            [0.6, p.field[1]],
            [1, p.field[2]],
          ]}
        />
        <Radial
          id={ids.id('light')}
          cx={0.5}
          cy={0.38}
          r={0.55}
          stops={[
            [0, p.pale, p.dark ? 0.08 : 0.75],
            [1, p.pale, 0],
          ]}
        />
        <Radial
          id={ids.id('shadow')}
          stops={[
            [0, p.ink, p.dark ? 0.6 : 0.26],
            [0.55, p.ink, p.dark ? 0.3 : 0.12],
            [1, p.ink, 0],
          ]}
        />
        <Linear
          id={ids.id('cloth')}
          from={[0, 0]}
          to={[0.25, 1]}
          stops={[
            [0, p.body[0]],
            [0.5, p.body[1]],
            [1, p.body[2]],
          ]}
        />
        {product === 'sneakers' ? (
          <Linear
            id={ids.id('cloth-far')}
            from={[0, 0]}
            to={[0.25, 1]}
            stops={[
              [0, shade(p.body[0], -0.16)],
              [0.5, shade(p.body[1], -0.16)],
              [1, shade(p.body[2], -0.16)],
            ]}
          />
        ) : null}
        {product === 'beanie' ? (
          <Linear
            id={ids.id('cuff')}
            stops={[
              [0, p.body[1]],
              [1, p.body[2]],
            ]}
          />
        ) : null}
        <Linear
          id={ids.id('side')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shadeColor, 0.32],
            [0.2, shadeColor, 0],
            [0.8, shadeColor, 0],
            [1, shadeColor, 0.36],
          ]}
        />
        <Radial
          id={ids.id('sheen')}
          cx={0.36}
          cy={0.16}
          r={0.6}
          stops={[
            [0, p.pale, 0.28],
            [1, p.pale, 0],
          ]}
        />
        <WeavePattern
          id={ids.id('weave')}
          weave={WEAVES[product]}
          paint={paint}
        />
      </defs>
      <g
        transform={
          view
            ? `translate(${n(-boxX * zoom)} ${n(-boxY * zoom)}) scale(${n(zoom)})`
            : undefined
        }
      >
        <rect width={W} height={H} fill={ids.url('field')} />
        <rect width={W} height={H} fill={ids.url('light')} />
        <ellipse
          cx={shadowX}
          cy={shadowY}
          rx={n(shadowR * 1.2)}
          ry={n(shadowR * 0.17)}
          fill={ids.url('shadow')}
        />
        {upper ? (
          <UpperGarment g={upper} paint={paint} ids={ids} seed={creases} />
        ) : product === 'trousers' ? (
          <Trousers paint={paint} ids={ids} seed={creases} />
        ) : product === 'skirt' ? (
          <Skirt paint={paint} ids={ids} seed={creases} />
        ) : product === 'tote' ? (
          <Tote paint={paint} ids={ids} seed={creases} />
        ) : product === 'sneakers' ? (
          <Sneakers paint={paint} ids={ids} seed={creases} sole={sole} />
        ) : (
          <Beanie paint={paint} ids={ids} seed={creases} />
        )}
      </g>
    </SceneFrame>
  );
}

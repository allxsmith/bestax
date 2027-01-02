/**
 * Home cameras: what a house's outdoor cameras see, for a smart home's live
 * views and its clips. Three kinds, by the `kind` prop: the porch (the
 * default), the drive and the garden, sixteen to nine as a camera's picture
 * is. Each is an evening, or a day when the palette is light. A parcel on the
 * step, the garage's door and the car in it are props, so a clip can show
 * what it's about. At rest the garden's lights glow. The seed picks the
 * trees' leaves and how the hills lie.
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
  paletteOf,
  pick,
  random,
  subSeed,
  useSceneIds,
  type SceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 480;
const H = 270;
const NIGHT = '#131034';
const RED = '#e4572e';

/** What each kind shows, its default label, in block.json's order. */
const KINDS = {
  porch:
    "A porch camera's picture: the front step with its mat and a potted plant, and a path that runs to a gap in a picket fence between two trees.",
  drive:
    "A drive camera's picture: a garage at the end of a wide drive, with a tree at either side.",
  garden:
    "A garden camera's picture: a round table with two chairs on the lawn, and lights strung over it from a tree to a shed.",
} as const;

export type HomeCamera = keyof typeof KINDS;

export interface HomeCamerasProps extends SceneProps {
  kind?: HomeCamera;
  /** Whether a parcel waits on the porch's step. */
  hasParcel?: boolean;
  /** Whether the drive's garage stands open. */
  isGarageOpen?: boolean;
  /** Whether the car is in it, which shows while it's open. */
  hasCar?: boolean;
}

interface Paints {
  ids: SceneIds;
  isDay: boolean;
  /** A color as the hour leaves it: itself by day, dimmer in the evening. */
  at: (color: string) => string;
  trees: readonly [string, string];
}

/** The evening every kind is drawn in when no palette is asked for. */
const EVENING = {
  top: '#4a458f',
  low: '#f09a80',
  far: '#51498a',
  near: '#3a4a5e',
};
const DAY = { top: '#8fc1ee', low: '#dcedf7', far: '#9dbfc9', near: '#79ab7c' };

function skyOf(palette: SceneProps['palette']) {
  if (!palette) return { ...EVENING, isDay: false };
  // The library's own day is the one a house wakes to, with a blue sky.
  if (palette === 'day') return { ...DAY, isDay: true };
  const { field, body, dark } = paletteOf(palette);
  return {
    top: field[0],
    low: field[2],
    far: mix(field[2], body[1], 0.35),
    near: mix(field[1], body[2], 0.4),
    isDay: !dark,
  };
}

function Tree({
  x,
  y,
  r,
  foot,
  leaf,
  paints,
}: {
  x: number;
  y: number;
  r: number;
  foot: number;
  leaf: string;
  paints: Paints;
}) {
  return (
    <g>
      <rect
        x={x - 5}
        y={y + r * 0.6}
        width="10"
        height={n(foot - y - r * 0.6)}
        fill={paints.at('#6a4a58')}
      />
      <circle cx={x} cy={y} r={r} fill={paints.at(leaf)} />
    </g>
  );
}

const PICKETS = Array.from({ length: 21 }, (_, at) => at)
  .filter(at => at < 8 || at > 11)
  .map(at => `M${62 + at * 18} 140v-32`)
  .join('');

function Porch({
  paints,
  hasParcel,
}: {
  paints: Paints;
  hasParcel: boolean;
}): ReactNode {
  const { at, trees } = paints;
  return (
    <g>
      <path d="M206 128h68l120 142H86z" fill={at('#b5a8b6')} />
      <path
        d="M226 158h56M210 184h86M190 214h124"
        stroke={at('#9a8ca0')}
        strokeWidth="3"
      />
      <Tree x={52} y={66} r={34} foot={138} leaf={trees[0]} paints={paints} />
      <Tree x={424} y={60} r={42} foot={136} leaf={trees[1]} paints={paints} />
      <path
        d="M56 124h138M275 124h153"
        stroke={at('#fff8ee')}
        strokeWidth="5"
      />
      <path d={PICKETS} stroke={at('#fff8ee')} strokeWidth="6" />
      <path d="M0 226h480v44H0z" fill={at('#786a8e')} />
      <path d="M0 226h480" stroke={at('#9a8db2')} strokeWidth="4" />
      <rect
        x="170"
        y="238"
        width="140"
        height="28"
        rx="4"
        fill={at('#4c8a80')}
      />
      <path
        d="M182 252h116"
        stroke={at('#8cc4b8')}
        strokeWidth="3"
        strokeDasharray="6 5"
      />
      <path
        d="M352 226v-40q-26-10-22-30 20 2 24 20 4-26 26-26 2 26-22 38v38z"
        fill={at('#5fb085')}
      />
      <path d="M334 226h44l-6 34h-32z" fill={at('#ee7f58')} />
      {hasParcel && (
        <g>
          <rect
            x="196"
            y="196"
            width="84"
            height="52"
            rx="2"
            fill={at('#f0b878')}
          />
          <path d="M238 196v52" stroke={at('#c4894f')} strokeWidth="9" />
          <rect x="206" y="206" width="22" height="13" fill={at('#ffffff')} />
        </g>
      )}
    </g>
  );
}

function Drive({
  paints,
  isGarageOpen,
  hasCar,
}: {
  paints: Paints;
  isGarageOpen: boolean;
  hasCar: boolean;
}): ReactNode {
  const { ids, at, isDay, trees } = paints;
  return (
    <g>
      <path d="M150 140h180l150 130H0z" fill={at('#b5a8b6')} />
      <Tree x={54} y={92} r={44} foot={174} leaf={trees[0]} paints={paints} />
      <Tree x={438} y={96} r={38} foot={172} leaf={trees[1]} paints={paints} />
      <rect x="120" y="46" width="240" height="116" fill={at('#f6eef4')} />
      <path d="M106 48l134-34 134 34z" fill={at('#6a5ca6')} />
      <rect x="150" y="66" width="180" height="96" fill="#2a2149" />
      {isGarageOpen ? (
        <g>
          <rect
            x="150"
            y="66"
            width="180"
            height="96"
            fill={ids.url('light')}
            opacity={isDay ? 0.4 : 0.75}
          />
          <rect x="150" y="62" width="180" height="10" fill={at(RED)} />
        </g>
      ) : (
        <g>
          <rect x="150" y="66" width="180" height="96" fill={at('#5aa08f')} />
          <path
            d="M150 90h180M150 114h180M150 138h180"
            stroke={at('#458474')}
            strokeWidth="3"
          />
        </g>
      )}
      {isGarageOpen && hasCar && (
        <g>
          <path
            d="M176 162v-26q0-8 8-10l12-22q3-6 10-6h68q7 0 10 6l12 22q8 2 8 10v26z"
            fill={at('#4b71c4')}
          />
          <path
            d="M200 126l9-17q2-3 5-3h52q3 0 5 3l9 17z"
            fill={at('#dcebfb')}
          />
          <rect x="182" y="134" width="20" height="9" rx="4" fill={at(RED)} />
          <rect x="278" y="134" width="20" height="9" rx="4" fill={at(RED)} />
          <rect
            x="218"
            y="142"
            width="44"
            height="12"
            rx="2"
            fill={at('#fff6dc')}
          />
          <rect x="182" y="158" width="20" height="12" rx="3" fill="#17132e" />
          <rect x="278" y="158" width="20" height="12" rx="3" fill="#17132e" />
        </g>
      )}
    </g>
  );
}

/** Each bulb along the garden's string, which hangs from tree to shed. */
const BULBS = [
  [104, 84],
  [142, 95],
  [181, 102],
  [220, 105],
  [259, 105],
  [297, 101],
  [330, 95],
] as const;

function Garden({ paints }: { paints: Paints }): ReactNode {
  const { ids, at, isDay, trees } = paints;
  return (
    <g>
      <path d="M0 150h480v120H0z" fill={at('#6aa583')} />
      <path
        d="M150 270q40-70 90-120h40q-10 70 20 120z"
        fill={at('#b5a8b6')}
        opacity="0.7"
      />
      <Tree x={70} y={76} r={54} foot={184} leaf={trees[0]} paints={paints} />
      <rect x="350" y="86" width="96" height="86" fill={at('#a87ea4')} />
      <path d="M338 90l60-34 60 34z" fill={at('#6a5ca6')} />
      <rect x="384" y="116" width="28" height="56" fill={at('#4c8a80')} />
      <path
        d="M76 70Q210 124 352 88"
        stroke="#2a2149"
        strokeWidth="2.5"
        fill="none"
      />
      {BULBS.map(([x, y], index) => (
        <g key={x}>
          <g opacity={isDay ? 0.35 : 0.8}>
            <circle
              className="bxs-twinkle"
              style={{ animationDelay: `${n(index * 0.4)}s` }}
              cx={x}
              cy={y}
              r="26"
              fill={ids.url('light')}
            />
          </g>
          <circle cx={x} cy={y} r="5" fill="#fff0b8" />
        </g>
      ))}
      <path d="M220 200v36M196 238h48" stroke={at('#a87443')} strokeWidth="7" />
      <ellipse cx="220" cy="196" rx="58" ry="12" fill={at('#e6ab70')} />
      <path
        d="M136 204v30M162 204v30M134 196v-26M280 204v30M306 204v30M308 196v-26"
        stroke={at('#c04f2a')}
        strokeWidth="5"
      />
      <rect x="132" y="196" width="34" height="8" rx="3" fill={at('#f06a3e')} />
      <rect x="276" y="196" width="34" height="8" rx="3" fill={at('#f06a3e')} />
    </g>
  );
}

export function HomeCameras(props: HomeCamerasProps) {
  const {
    seed = 1,
    hasParcel = false,
    isGarageOpen = true,
    hasCar = true,
  } = props;
  const kind = kindOf(KINDS, props.kind);
  const ids = useSceneIds('home-cameras', props.idPrefix);
  const sky = skyOf(props.palette);
  const next = random(subSeed(seed, 1));
  const paints: Paints = {
    ids,
    isDay: sky.isDay,
    at: color => (sky.isDay ? color : mix(color, NIGHT, 0.3)),
    trees: [
      pick(next, ['#4f8f6c', '#3f8277', '#5d9a63']),
      pick(next, ['#e8894f', '#d98c4a', '#e07a4c']),
    ],
  };
  const lift = n(between(next, -8, 8));

  return (
    <SceneFrame
      {...props}
      name="home-cameras"
      width={W}
      height={H}
      label={props.label ?? KINDS[kind]}
    >
      <defs>
        <Linear
          id={ids.id('sky')}
          stops={[
            [0, sky.top],
            [0.7, sky.low],
          ]}
        />
        <Radial
          id={ids.id('light')}
          stops={[
            [0, '#ffe9a8'],
            [1, '#ffc24d', 0],
          ]}
        />
      </defs>
      <rect width={W} height={H} fill={ids.url('sky')} />
      <path
        d={`M0 ${n(106 + lift)}Q120 ${n(66 + lift)} 250 ${n(100 - lift)}T480 ${n(82 - lift)}V270H0z`}
        fill={sky.far}
      />
      <path
        d={`M0 132Q160 ${n(104 - lift)} 300 130T480 118V270H0z`}
        fill={sky.near}
      />
      {kind === 'porch' && <Porch paints={paints} hasParcel={hasParcel} />}
      {kind === 'drive' && (
        <Drive paints={paints} isGarageOpen={isGarageOpen} hasCar={hasCar} />
      )}
      {kind === 'garden' && <Garden paints={paints} />}
    </SceneFrame>
  );
}

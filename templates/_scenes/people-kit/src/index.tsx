/**
 * People kit: the drawn people the team scenes share. Nobody has eyes, a
 * nose or a mouth. A person is known by their hair or hat, their skin and
 * what they wear, which still tells them apart at the size of an avatar.
 *
 * A person is drawn round the middle of their head at (0, 0), about 240 wide
 * at the shoulders, with the body running on down to y = 280 for a desk or
 * the frame's edge to cover.
 */
import type { ReactNode } from 'react';
import { Linear, mix, shade, type Palette, type SceneIds } from '../scene-kit';

/** What each person is known by. */
export type PersonName =
  | 'goggles'
  | 'curls'
  | 'headphones'
  | 'beanie'
  | 'bob'
  | 'headscarf'
  | 'buns'
  | 'cap';

/** What a person does: sit, lean in, nod, or hold a hand up. */
export type Pose = 'rest' | 'lean' | 'nod' | 'hand';

/** A color as it looks in the scene's light. */
export type Tone = (color: string) => string;

const INK = '#0d1b26';
const AMBER = '#eda326';
const RUST = '#c0614a';
const STEEL = '#33434c';
const LENS = '#9fd2d4';

const channel = (hex: string, at: number) =>
  parseInt(hex.slice(1 + at * 2, 3 + at * 2), 16);

/** `color`, written #rrggbb, under a light of the color `light`, as bright as `level`. */
function under(color: string, light: string, level: number): string {
  const lit = [0, 1, 2].map(at =>
    Math.min(
      255,
      Math.round((channel(color, at) * channel(light, at) * level) / 255)
    )
      .toString(16)
      .padStart(2, '0')
  );
  return `#${lit.join('')}`;
}

/**
 * The tone a palette gives a room: colors as they are on a light one, and
 * lamplit on a dark one, `level` as bright. The light takes the palette's own
 * warm accent, so a room after dark is a warm one and never a gray one.
 */
export function roomTone(p: Palette, level: number): Tone {
  if (!p.dark) return color => color;
  const light = mix(p.warm, p.pale, 0.5);
  return color => under(color, light, level);
}

/** The same for a person, whose light is brighter and nearer white. */
export function personTone(p: Palette): Tone {
  if (!p.dark) return color => color;
  const light = mix(p.warm, p.pale, 0.72);
  return color => under(color, light, 0.95);
}

interface Look {
  skin: string;
  /** Hair, or the hat or scarf that covers it. */
  hair: string;
  top: string;
  /** A second color: an apron, a shirt, stripes, a scarf. */
  trim: string;
}

const LOOKS: Record<PersonName, Look> = {
  goggles: { skin: '#f0c6a6', hair: '#a9adb0', top: RUST, trim: '#50606a' },
  curls: { skin: '#b97a50', hair: '#2f221f', top: '#d9a441', trim: '#f4ead7' },
  headphones: {
    skin: '#f3cfb3',
    hair: '#23272e',
    top: '#5a6fa8',
    trim: '#e6b9a2',
  },
  beanie: { skin: '#7b4c33', hair: '#e0873f', top: '#4f7d5a', trim: '#efe3cb' },
  bob: { skin: '#e9b48e', hair: '#8c4a2b', top: '#1c7f78', trim: '#e9dcc3' },
  headscarf: {
    skin: '#d39a6d',
    hair: '#7a4a78',
    top: '#2f4a63',
    trim: '#f1e7d6',
  },
  buns: { skin: '#8c5a3c', hair: '#1f1a1c', top: '#e5ddcf', trim: '#1c7f78' },
  cap: { skin: '#eebd97', hair: '#c99a4b', top: '#6c5b8f', trim: '#2c5e66' },
};

/** A person's colors in the scene's light, and what shades them. */
interface Paints extends Look {
  tone: Tone;
}

const deep = (color: string, amount = 0.18) => mix(color, INK, amount);

const SHOULDERS =
  'M-34 72C-70 82 -104 92 -112 138L-122 280H122L112 138C104 92 70 82 34 72C16 86 -16 86 -34 72Z';

/** The hair that falls behind the neck and shoulders. */
const BEHIND: Partial<Record<PersonName, (c: Paints) => ReactNode>> = {
  curls: c => (
    <path
      d="M-52 0C-62 -40 -40 -72 0 -72C40 -72 62 -40 52 0C50 20 -50 20 -52 0Z"
      fill={deep(c.hair, 0.1)}
    />
  ),
  headphones: c => (
    <path
      d="M-52 -10C-54 -54 -28 -70 2 -69C36 -68 54 -46 52 -8C52 40 64 82 54 118L-54 118C-64 82 -52 34 -52 -10Z"
      fill={deep(c.hair, 0.15)}
    />
  ),
  bob: c => (
    <path
      d="M-55 -8C-58 -52 -32 -72 2 -70C38 -68 58 -44 54 -4C53 22 60 42 46 52C30 60 -32 60 -48 52C-62 42 -54 20 -55 -8Z"
      fill={deep(c.hair, 0.2)}
    />
  ),
  headscarf: c => (
    <path
      d="M-60 6C-64 -48 -34 -76 0 -76C36 -76 64 -48 60 6C58 40 74 74 70 112L-72 112C-74 74 -58 40 -60 6Z"
      fill={deep(c.hair)}
    />
  ),
  buns: c => (
    <>
      <circle cx={-40} cy={-54} r={27} fill={c.hair} />
      <circle cx={40} cy={-54} r={27} fill={c.hair} />
    </>
  ),
  cap: c => (
    <path
      d="M30 -30C62 -30 74 2 66 44C62 62 48 66 42 54C48 30 44 6 30 -8Z"
      fill={deep(c.hair, 0.12)}
    />
  ),
};

const CURLS = [
  [-40, -24, 17],
  [-33, -44, 19],
  [-14, -56, 20],
  [10, -57, 20],
  [31, -45, 19],
  [41, -23, 16],
  [-2, -42, 17],
  [20, -38, 14],
  [-22, -36, 14],
] as const;

/** The hair, hat or scarf over the head. */
const OVER: Record<PersonName, (c: Paints) => ReactNode> = {
  goggles: c => (
    <>
      <path
        d="M-46 -6C-52 -44 -26 -64 2 -63C32 -62 52 -42 46 -6C42 -20 38 -28 28 -34C8 -30 -16 -32 -30 -36C-38 -28 -42 -18 -46 -6Z"
        fill={c.hair}
      />
      <path
        d="M-48 -34C-20 -46 20 -46 48 -34"
        fill="none"
        stroke={c.tone(STEEL)}
        strokeWidth={7}
      />
      {[-35, 4].map(x => (
        <rect
          key={x}
          x={x}
          y={-55}
          width={31}
          height={21}
          rx={9}
          fill={c.tone(LENS)}
          stroke={c.tone(STEEL)}
          strokeWidth={4}
        />
      ))}
    </>
  ),
  curls: c => (
    <g fill={c.hair}>
      {CURLS.map(([x, y, r]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={r} />
      ))}
    </g>
  ),
  headphones: c => (
    <>
      <path
        d="M-46 14C-52 -38 -30 -63 2 -63C36 -62 52 -38 46 14C42 -12 26 -34 0 -46C-26 -34 -42 -12 -46 14Z"
        fill={c.hair}
      />
      <path
        d="M-52 2C-56 -50 -30 -72 0 -72C32 -72 56 -50 52 2"
        fill="none"
        stroke={c.tone('#e9e2d4')}
        strokeWidth={7}
      />
      {[-60, 43].map(x => (
        <rect
          key={x}
          x={x}
          y={-10}
          width={17}
          height={33}
          rx={8}
          fill={c.tone('#e58a5b')}
        />
      ))}
    </>
  ),
  beanie: c => (
    <>
      <path
        d="M-50 -14C-52 -56 -28 -76 0 -76C30 -76 52 -56 50 -14Z"
        fill={c.hair}
      />
      <rect
        x={-54}
        y={-27}
        width={108}
        height={21}
        rx={10}
        fill={deep(c.hair, 0.2)}
      />
      <circle cx={0} cy={-78} r={11} fill={shade(c.hair, 0.25)} />
      <path
        d="M-36 -25v17M-18 -25v17M0 -25v17M18 -25v17M36 -25v17"
        stroke={deep(c.hair, 0.36)}
        strokeWidth={3}
      />
    </>
  ),
  bob: c => (
    <>
      <path
        d="M-47 6C-54 -40 -28 -64 4 -63C38 -62 54 -38 47 8C42 -8 40 -20 34 -28C12 -22 -8 -30 -18 -42C-22 -24 -38 -16 -47 6Z"
        fill={c.hair}
      />
      <path
        d="M-30 -44C-18 -56 8 -60 26 -48"
        fill="none"
        stroke={shade(c.hair, 0.2)}
        strokeWidth={4}
        strokeLinecap="round"
        opacity={0.55}
      />
    </>
  ),
  headscarf: c => (
    <path
      fillRule="evenodd"
      d="M0 -68C36 -68 56 -44 54 0C52 34 34 66 8 72C-26 72 -52 36 -54 0C-56 -44 -34 -68 0 -68ZM0 -44C-24 -44 -38 -26 -37 2C-36 30 -20 50 0 51C20 50 36 30 37 2C38 -26 24 -44 0 -44Z"
      fill={c.hair}
    />
  ),
  buns: c => (
    <>
      <path
        d="M-46 0C-52 -40 -28 -62 0 -62C28 -62 52 -40 46 0C40 -22 22 -36 0 -37C-22 -36 -40 -22 -46 0Z"
        fill={c.hair}
      />
      <path
        d="M-49 -26C-24 -46 24 -46 49 -26"
        fill="none"
        stroke={c.trim}
        strokeWidth={9}
      />
    </>
  ),
  cap: c => (
    <>
      <path
        d="M-46 4C-50 -18 -46 -30 -40 -36L40 -36C48 -28 50 -16 46 4C42 -8 40 -16 36 -22L-36 -22C-42 -14 -44 -6 -46 4Z"
        fill={c.hair}
      />
      <path
        d="M-49 -28C-50 -58 -26 -74 0 -74C28 -74 50 -58 49 -28Z"
        fill={c.trim}
      />
      <path
        d="M-50 -32C-20 -42 40 -42 72 -26C70 -18 40 -22 -50 -24Z"
        fill={deep(c.trim, 0.25)}
      />
    </>
  ),
};

/** What they wear over the shoulders, clipped to them. */
const WORN: Record<PersonName, (c: Paints) => ReactNode> = {
  goggles: c => (
    <>
      <path
        d="M-44 96L-34 84L-24 130H24L34 84L44 96L52 270H-52Z"
        fill={c.trim}
      />
      <rect
        x={-26}
        y={164}
        width={52}
        height={38}
        rx={6}
        fill={deep(c.trim, 0.25)}
      />
      <path
        d="M10 164v-18M16 164v-14"
        stroke={c.tone(AMBER)}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </>
  ),
  curls: c => (
    <>
      <path d="M-22 78L0 120L22 78C12 88 -12 88 -22 78Z" fill={c.trim} />
      <path
        d="M-24 76L0 124L24 76"
        fill="none"
        stroke={deep(c.top, 0.25)}
        strokeWidth={9}
        strokeLinejoin="round"
      />
      <path d="M0 124V270" stroke={deep(c.top, 0.25)} strokeWidth={5} />
      <circle cx={0} cy={156} r={5} fill={c.trim} />
      <circle cx={0} cy={190} r={5} fill={c.trim} />
    </>
  ),
  headphones: c => (
    <>
      <path
        d="M-34 70C-18 92 18 92 34 70L42 92C18 116 -18 116 -42 92Z"
        fill={c.trim}
      />
      <path
        d="M10 100C20 130 18 160 26 178L44 172C38 146 40 122 34 96Z"
        fill={deep(c.trim, 0.12)}
      />
    </>
  ),
  beanie: c => (
    <>
      <path
        d="M-60 104V270M-20 104V270M20 104V270M60 104V270"
        stroke={shade(c.top, 0.22)}
        strokeWidth={5}
        opacity={0.7}
      />
      <path
        d="M-100 140H100M-100 176H100M-100 212H100"
        stroke={deep(c.top, 0.3)}
        strokeWidth={5}
        opacity={0.55}
      />
      <path
        d="M-28 76C-14 90 14 90 28 76L32 88C14 102 -14 102 -32 88Z"
        fill={c.trim}
      />
    </>
  ),
  bob: c => (
    <>
      <path
        d="M-30 74C-16 92 16 92 30 74L36 84C18 106 -18 106 -36 84Z"
        fill={deep(c.top, 0.2)}
      />
      <path
        d="M-62 150H62M-66 176H66"
        stroke={c.trim}
        strokeWidth={9}
        opacity={0.8}
      />
    </>
  ),
  headscarf: c => (
    <>
      <path d="M-26 80L0 150L26 80Z" fill={c.trim} />
      <path
        d="M-40 76L-4 156L-46 122ZM40 76L4 156L46 122Z"
        fill={deep(c.top, 0.3)}
      />
      <path
        d="M-40 62C-20 92 24 94 42 60C50 80 40 104 8 108C-26 108 -48 88 -40 62Z"
        fill={c.hair}
      />
      <path
        d="M-26 78C-6 92 18 92 34 78"
        fill="none"
        stroke={deep(c.hair, 0.25)}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </>
  ),
  buns: c => (
    <>
      <path
        d="M-30 76C-14 94 14 94 30 76L34 88C16 104 -16 104 -34 88Z"
        fill={deep(c.top, 0.15)}
      />
      <circle cx={-40} cy={146} r={8} fill={c.trim} />
      <circle cx={-24} cy={162} r={5} fill={c.tone(AMBER)} />
      <circle cx={36} cy={138} r={6} fill={c.tone(RUST)} />
    </>
  ),
  cap: c => (
    <>
      <path
        d="M-28 78L0 100L28 78L34 92L6 116L0 108L-6 116L-34 92Z"
        fill={shade(c.top, 0.25)}
      />
      <path d="M0 110V270" stroke={deep(c.top, 0.3)} strokeWidth={4} />
    </>
  ),
};

/** A raised arm and an open hand, close beside the head. */
function Arm({ c }: { c: Paints }) {
  const palm = mix(c.skin, '#ffe0c4', 0.24);
  return (
    <g transform="translate(-24 0)">
      <path
        d="M108 236C132 200 134 130 124 62"
        fill="none"
        stroke={deep(c.top, 0.14)}
        strokeWidth={44}
        strokeLinecap="round"
      />
      <path
        d="M103 72L146 66"
        stroke={deep(c.top, 0.34)}
        strokeWidth={12}
        strokeLinecap="round"
      />
      <path
        d="M122 60L120 34"
        stroke={deep(c.skin, 0.14)}
        strokeWidth={27}
        strokeLinecap="round"
      />
      <g stroke={palm} strokeWidth={12} strokeLinecap="round">
        <path d="M108 8L102 -30M118 4L116 -40M129 5L131 -37M138 10L145 -24" />
        <path d="M106 26L90 8" />
      </g>
      <rect x={101} y={-2} width={44} height={42} rx={17} fill={palm} />
    </g>
  );
}

/**
 * The motion of a person in the scene `scene`, which it passes to SceneFrame.
 * They breathe all the time. Leaning in and raising a hand ease into place
 * and back out of it as the pose changes, and a nod dips twice and comes back
 * up. Each pose's attributes draw it too, so a still picture holds the lean,
 * the dipped head or the raised hand.
 */
export const personMotion = (scene: string): string => {
  const at = `.bxs-${scene} .${scene}`;
  return [
    `${at}-breathe{animation:${scene}-breathe 4.8s ease-in-out infinite}`,
    `@keyframes ${scene}-breathe{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}`,
    `${at}-lean,${at}-arm{transition:transform .6s cubic-bezier(.3,.9,.4,1)}`,
    `${at}-lean{transform:none}`,
    `${at}-lean-in{transform:translate(-6px,260px) rotate(-4deg) translate(0,-250px) scale(1.13)}`,
    `${at}-lean-over{transform:translate(-20px,0)}`,
    `${at}-arm{transform:translateY(${ARM_DOWN}px)}`,
    `${at}-arm-up{transform:none}`,
    `${at}-nod{animation:${scene}-nod 1.5s ease-in-out both}`,
    `@keyframes ${scene}-nod{0%,50%,100%{transform:none}25%,72%{transform:translate(2px,12px) rotate(3deg)}}`,
    `${at}-brow{animation:${scene}-brow 1.5s ease-in-out both}`,
    `@keyframes ${scene}-brow{0%,50%,100%{transform:none}25%,72%{transform:translateY(9px) scaleY(1.04)}}`,
  ].join('');
};

/**
 * Where the whole person stands in each pose. With a hand up they shift over
 * to make room, so a tile as narrow as nine to sixteen still shows the hand.
 */
const STANCE: Partial<Record<Pose, { on: string; transform: string }>> = {
  lean: {
    on: 'lean-in',
    transform: 'translate(-6 260) rotate(-4) translate(0 -250) scale(1.13)',
  },
  hand: { on: 'lean-over', transform: 'translate(-20 0)' },
};

/** How far down an arm waits, out of the picture, until it's raised. */
const ARM_DOWN = 290;

export interface PersonProps {
  who: PersonName;
  /** The light they sit in, as personTone gives it. */
  tone: Tone;
  ids: SceneIds;
  /**
   * The scene's name, for one whose people move, which passes personMotion to
   * its frame. Left out, the person sits still, with no arm to raise.
   */
  scene?: string;
  pose?: Pose;
  /** Where in a breath they start, in seconds, so a full call never breathes as one. */
  breath?: number;
}

export function Person({
  who,
  tone,
  ids,
  scene,
  pose = 'rest',
  breath = 0,
}: PersonProps) {
  const look = LOOKS[who];
  const c: Paints = {
    tone,
    skin: tone(look.skin),
    hair: tone(look.hair),
    top: tone(look.top),
    trim: tone(look.trim),
  };
  const stance = STANCE[pose];
  const nodding = pose === 'nod';
  const raised = pose === 'hand';
  const part = (name: string, on = true) =>
    scene && on ? `${scene}-${name}` : undefined;
  return (
    <g
      className={
        scene
          ? `${scene}-lean${stance ? ` ${scene}-${stance.on}` : ''}`
          : undefined
      }
      transform={stance?.transform}
    >
      <defs>
        <Linear
          id={ids.id('top')}
          to={[1, 1]}
          stops={[
            [0, shade(c.top, 0.1)],
            [1, deep(c.top, 0.24)],
          ]}
        />
        <Linear
          id={ids.id('skin')}
          to={[1, 0.7]}
          stops={[
            [0, shade(c.skin, 0.12)],
            [0.6, c.skin],
            [1, deep(c.skin, 0.17)],
          ]}
        />
        <clipPath id={ids.id('shoulders')}>
          <path d={SHOULDERS} />
        </clipPath>
      </defs>
      <g
        className={part('breathe')}
        style={scene ? { animationDelay: `${breath}s` } : undefined}
      >
        <g
          className={part('nod', nodding)}
          transform={nodding ? 'translate(2 12) rotate(3)' : undefined}
        >
          {BEHIND[who]?.(c)}
        </g>
        <path d="M-19 34V74C-12 92 12 92 19 74V34Z" fill={deep(c.skin, 0.14)} />
        <path d={SHOULDERS} fill={ids.url('top')} />
        <g clipPath={ids.url('shoulders')}>
          {WORN[who](c)}
          <path
            d="M-78 150C-84 190 -84 230 -86 280M78 150C84 190 84 230 86 280"
            stroke={INK}
            strokeOpacity={0.2}
            strokeWidth={4}
            fill="none"
          />
        </g>
        <g
          className={part('nod', nodding)}
          transform={nodding ? 'translate(2 12) rotate(3)' : undefined}
        >
          {who !== 'headscarf' && (
            <>
              <ellipse
                cx={-45}
                cy={6}
                rx={8}
                ry={12}
                fill={deep(c.skin, 0.1)}
              />
              <ellipse cx={45} cy={6} rx={8} ry={12} fill={deep(c.skin, 0.2)} />
            </>
          )}
          <path
            d="M-44 -12C-44 -46 -24 -58 0 -58C24 -58 44 -46 44 -12C44 26 24 54 0 54C-24 54 -44 26 -44 -12Z"
            fill={ids.url('skin')}
          />
          <g
            className={part('brow', nodding)}
            transform={nodding ? 'translate(0 9) scale(1 1.04)' : undefined}
          >
            {OVER[who](c)}
          </g>
        </g>
        {scene && (
          <g
            className={`${scene}-arm${raised ? ` ${scene}-arm-up` : ''}`}
            transform={raised ? undefined : `translate(0 ${ARM_DOWN})`}
          >
            <Arm c={c} />
          </g>
        )}
      </g>
    </g>
  );
}

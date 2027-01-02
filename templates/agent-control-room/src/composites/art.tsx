import type { CSSProperties } from 'react';
import type { Agent } from '../agents';

/**
 * The drawings: a signal, a train and the signal box. Each draws inside an
 * `<svg>` of the page's own and says nothing to a screen reader, since the
 * words beside it do.
 */

/** Moves a drawing by CSS, so it glides when its place changes. */
const at = (x: number, y: number, scale = 1): CSSProperties => ({
  transform: `translate(${x}px, ${y}px) scale(${scale})`,
});

/** Red for a question, yellow for stuck, white for one still to come. */
export type Tone = 'stop' | 'hold' | 'next';

const ARM: Record<Tone, { arm: string; band: string; lamp: string }> = {
  stop: { arm: 'var(--clackbox-stop)', band: '#fff', lamp: '#ffb1a8' },
  hold: { arm: 'var(--clackbox-hold)', band: '#15171b', lamp: '#ffe49a' },
  next: {
    arm: 'var(--bulma-scheme-main)',
    band: 'var(--bulma-text)',
    lamp: 'var(--bulma-scheme-main)',
  },
};

/** A signal whose foot is at x and y. Cleared, its arm goes up and turns green. */
export function Signal({
  x = 0,
  y = 0,
  height = 40,
  tone = 'stop',
  isClear = false,
  isLeaving = false,
}: {
  x?: number;
  y?: number;
  height?: number;
  tone?: Tone;
  isClear?: boolean;
  /** Fades once its arm is up, since its train has gone past. */
  isLeaving?: boolean;
}) {
  const { arm, band, lamp } = ARM[tone];
  const ink = 'var(--bulma-text)';
  return (
    <g
      className={`signal${isClear ? ' is-clear' : ''}${isLeaving ? ' is-leaving' : ''}`}
      style={at(x, y)}
    >
      <rect
        x={-1.6}
        y={-height}
        width={3.2}
        height={height}
        rx={1}
        fill={ink}
      />
      <path d="M-4 0h8l-1.5-4h-5z" fill={ink} />
      <path d={`M0 ${-height - 7}l3.4 7h-6.8z`} fill={ink} />
      <g transform={`translate(0 ${8 - height})`}>
        <g className="signal-arm">
          <rect
            x={-25}
            y={-4.5}
            width={26}
            height={9}
            rx={1}
            fill={isClear ? 'var(--clackbox-go)' : arm}
            stroke={tone === 'next' && !isClear ? ink : 'none'}
            strokeWidth={1.6}
          />
          <rect
            x={-20}
            y={-4.5}
            width={4}
            height={9}
            fill={isClear ? '#fff' : band}
          />
          <circle r={4} cx={2} fill={ink} />
          <circle r={2.1} cx={2} fill={isClear ? '#7df0b8' : lamp} />
        </g>
      </g>
    </g>
  );
}

/** A signal on its own, `size` pixels tall. */
export const SignalPicture = ({
  size,
  ...signal
}: {
  size: number;
  tone?: Tone;
  isClear?: boolean;
}) => (
  <svg
    className="signal-picture"
    viewBox="-28 -50 36 52"
    width={size * 0.7}
    height={size}
    aria-hidden="true"
  >
    <Signal {...signal} />
  </svg>
);

const IRON = 'var(--clackbox-iron)';
const LIGHT = '#ffe9ae';

const Wheel = ({ x, r }: { x: number; r: number }) => (
  <>
    <circle
      cx={x}
      cy={-r}
      r={r}
      fill={IRON}
      stroke="var(--bulma-scheme-main)"
    />
    <circle cx={x} cy={-r} r={1.3} fill="#c9ccd2" />
  </>
);

/** A train whose front is at x, with a wagon for each finished step. */
export function Train({
  x,
  y,
  color,
  wagons = 0,
  hasSmoke = false,
  isGhost = false,
  scale = 1,
}: {
  x: number;
  y: number;
  color: string;
  wagons?: number;
  hasSmoke?: boolean;
  /** Pale, for one that hasn't set off. */
  isGhost?: boolean;
  scale?: number;
}) {
  return (
    <g className="train" style={at(x, y, scale)} opacity={isGhost ? 0.38 : 1}>
      {Array.from({ length: wagons }, (_, index) => (
        <g key={index} transform={`translate(${-75 - index * 25} 0)`}>
          <rect x={21} y={-8} width={6} height={2} fill={IRON} />
          <path d="M0-19h22v13H0z" fill={color} opacity={0.8} />
          <path d="M0-19h22v3H0z" fill="#fff" opacity={0.28} />
          <path d="M7.3-16v10M14.6-16v10" stroke="#fff" strokeOpacity={0.35} />
          <Wheel x={5} r={3.4} />
          <Wheel x={17} r={3.4} />
        </g>
      ))}
      <g transform="translate(-48 0)">
        <rect x={-1} y={-8} width={48} height={4} fill={IRON} />
        <path d="M1-27h15v20H1z" fill={color} />
        <rect x={4} y={-23} width={9} height={8} rx={1} fill={LIGHT} />
        <path d="M-2-30h21v3.4H-2z" fill={IRON} />
        <path d="M16-21h24a4 4 0 0 1 4 4v9H16z" fill={color} />
        <path d="M16-21h24a4 4 0 0 1 4 4v1H16z" fill="#fff" opacity={0.25} />
        <path
          d="M22-21v13M30-21v13"
          stroke="#fff"
          strokeOpacity={0.5}
          strokeWidth={1.2}
        />
        <path d="M35-21l-1.5-9h7l-1.5 9z" fill={IRON} />
        <path d="M24-21c0-5 6-5 6 0z" fill="#e0b24a" />
        <path d="M44-8h5l-3 6h-3z" fill="#cf2318" />
        <circle cx={44.5} cy={-16} r={2} fill={LIGHT} />
        <Wheel x={6} r={4.4} />
        <Wheel x={20} r={5.4} />
        <Wheel x={32} r={5.4} />
        <Wheel x={41} r={3.6} />
        <path d="M20-5.4h12" stroke="#c9ccd2" strokeWidth={1.8} />
        {hasSmoke ? (
          <g fill="var(--clackbox-ghost)" opacity={0.55}>
            <circle cx={35} cy={-35} r={3.6} />
            <circle cx={28} cy={-40} r={5} />
            <circle cx={18} cy={-43} r={6.2} />
          </g>
        ) : null}
      </g>
    </g>
  );
}

/** An agent's engine on a plate, beside its name. */
export const Plate = ({
  agent,
  size = 40,
}: {
  agent: Pick<Agent, 'color'>;
  size?: number;
}) => (
  <span
    className="plate"
    style={{ width: size * 1.35, height: size }}
    aria-hidden="true"
  >
    <svg viewBox="-54 -36 60 38" width={size * 1.25}>
      <Train x={0} y={0} color={agent.color} />
    </svg>
  </span>
);

const BRICK = '#a5452f';
const CREAM = '#f1ece0';
const GLASS = '#2d3b46';
const SLATE = '#363d48';

/** The signal box, standing on y with its middle at x. */
export const SignalBox = ({
  x,
  y,
  scale = 1,
}: {
  x: number;
  y: number;
  scale?: number;
}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path d="M62 0v-5h7v-7h7v-7h7v-7h7v-7h7v-7h8v40z" fill="#9a9ea6" />
    <path d="M64-14l40-38" stroke="#15171b" strokeWidth={2} />
    <rect x={-62} y={-42} width={124} height={42} fill={BRICK} />
    {[36, 29, 22, 15, 8, 1].map(up => (
      <path key={up} d={`M-62 ${-up}h124`} stroke="#c8735b" opacity={0.7} />
    ))}
    <rect x={-46} y={-31} width={18} height={31} fill={GLASS} />
    <path d="M-37-31V0M-46-16h18" stroke="#8ea2ae" />
    <rect x={18} y={-31} width={18} height={18} fill={GLASS} />
    <path d="M27-31v18M18-22h18" stroke="#8ea2ae" />
    <rect x={-70} y={-47} width={142} height={6} fill={CREAM} />
    <rect x={-66} y={-84} width={132} height={37} fill={CREAM} />
    {[-60, -36, -12, 12, 36].map(left => (
      <g key={left}>
        <rect x={left} y={-79} width={23} height={27} fill="#ffdf94" />
        <path
          d={`M${left + 11.5}-79v27M${left}-66h23`}
          stroke={CREAM}
          strokeWidth={2}
        />
      </g>
    ))}
    {[-28, -20, -12, -4, 4, 12].map(left => (
      <path
        key={left}
        d={`M${left}-52l${left === -12 ? 7 : 2}-13`}
        stroke={left === -12 ? '#cf2318' : '#15171b'}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    ))}
    <path d="M-78-84H78L54-109H-54z" fill="#4a5361" />
    <path d="M-54-109H54v-4H-54z" fill={SLATE} />
    <rect x={34} y={-126} width={11} height={22} fill={BRICK} />
    <rect x={32} y={-129} width={15} height={4} fill={SLATE} />
    <rect x={-36} y={-97} width={72} height={13} rx={1.5} fill="#15171b" />
    <text
      y={-87.2}
      textAnchor="middle"
      fontSize={9.6}
      fontWeight={800}
      letterSpacing={1.3}
      fill="#fff"
    >
      CLACKBOX
    </text>
  </g>
);

/** Clackbox's mark: a signal at stop. */
export const Mark = () => (
  <svg viewBox="0 0 40 40" width={34} height={34} aria-hidden="true">
    <rect width={40} height={40} rx={8} fill="#cf2318" />
    <rect x={27} y={6} width={4} height={29} rx={1} fill="#fff" />
    <rect x={5} y={11} width={25} height={9} rx={1} fill="#fff" />
    <rect x={10} y={11} width={4} height={9} fill="#cf2318" />
    <circle cx={29} cy={15.5} r={5} fill="#15171b" />
    <circle cx={29} cy={15.5} r={2.2} fill="#ffb1a8" />
  </svg>
);

/** A signal at clear on a green disc, for a question nobody need ask again. */
export const ClearDisc = () => (
  <svg
    className="clear-disc"
    viewBox="0 0 92 92"
    width={92}
    height={92}
    aria-hidden="true"
  >
    <circle cx={46} cy={46} r={46} fill="#1c8657" />
    <g transform="translate(58 78)" fill="#fff">
      <rect x={-2.5} y={-60} width={5} height={60} />
      <g transform="translate(0 -50) rotate(-45)">
        <rect x={-40} y={-7} width={42} height={14} rx={1.5} />
        <rect x={-32} y={-7} width={6} height={14} fill="#1c8657" />
      </g>
    </g>
  </svg>
);

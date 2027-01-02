import { useId } from 'react';
import { SegmentedControl } from '@allxsmith/bestax-bulma';
import type { Lever, Reach } from '../agents';

const PLATE = {
  words: 'var(--clackbox-words)',
  money: 'var(--clackbox-money)',
  other: 'var(--clackbox-other)',
};
const DOES: [Reach, string][] = [
  ['alone', 'Alone'],
  ['ask', 'Ask me'],
  ['never', 'Never'],
];

/** Pulled over it does the thing alone, upright it asks, and with its catch locked it can't. */
const Picture = ({ lever, number }: { lever: Lever; number: number }) => (
  <svg viewBox="0 0 120 214" aria-hidden="true">
    <g className={`lever-arm${lever.reach === 'alone' ? ' is-pulled' : ''}`}>
      <rect x={46} y={66} width={8} height={126} fill={PLATE[lever.kind]} />
      <rect x={44.5} y={20} width={11} height={50} rx={4} fill="#d8dbe1" />
      <rect x={46.5} y={20} width={3} height={50} rx={1.5} fill="#fff" />
      <path
        d="M58 30q9 12 0 32"
        fill="none"
        stroke="#8d939e"
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <circle
        cx={50}
        cy={96}
        r={11}
        fill="#f1ece0"
        stroke="#15171b"
        strokeWidth={1.5}
      />
      <text
        x={50}
        y={100.6}
        textAnchor="middle"
        fontSize={12.5}
        fontWeight={800}
        fill="#15171b"
      >
        {number}
      </text>
    </g>
    <path d="M-1 176h122v38H-1z" fill="#23272e" />
    <path d="M-1 176h122v4H-1z" fill="#565d69" />
    <rect x={36} y={182} width={62} height={8} rx={4} fill="#0c0d10" />
    {lever.reach === 'never' ? (
      <g transform="translate(50 150)">
        <rect x={-14} y={-6} width={28} height={22} rx={3} fill="#f2b21b" />
        <path
          d="M-8-6v-6a8 8 0 0 1 16 0v6"
          fill="none"
          stroke="#f2b21b"
          strokeWidth={4}
        />
        <circle r={3} cy={4} fill="#15171b" />
      </g>
    ) : null}
  </svg>
);

/** The frame before an agent has a lever: three stand faint until there's one to pull. */
export const EmptyFrame = ({ children }: { children: string }) => (
  <div className="levers-none">
    <p>{children}</p>
    <svg viewBox="0 0 250 176" aria-hidden="true">
      {Object.values(PLATE).map((plate, index) => (
        <g key={plate} transform={`translate(${index * 80} 0)`}>
          <rect x={41} y={66} width={8} height={110} fill={plate} />
          <rect x={39.5} y={20} width={11} height={50} rx={4} fill="#8d939e" />
          <circle cx={45} cy={96} r={11} fill="#f1ece0" stroke="#15171b" />
        </g>
      ))}
    </svg>
  </div>
);

/** A lever for each thing an agent might do. */
export function LeverFrame({
  levers,
  onChange,
}: {
  levers: Lever[];
  onChange: (levers: Lever[]) => void;
}) {
  const id = useId();
  return (
    <ol className="levers">
      {levers.map((lever, index) => (
        <li key={lever.id} className="lever">
          <div className="lever-picture">
            <Picture lever={lever} number={index + 1} />
          </div>
          <div className="lever-words">
            <strong id={`${id}-${lever.id}`}>{lever.name}</strong>
            <SegmentedControl
              aria-labelledby={`${id}-${lever.id}`}
              className={`lever-choice is-${lever.reach}`}
              hasAddons={false}
              value={lever.reach}
              onChange={reach =>
                onChange(
                  levers.map(each =>
                    each.id === lever.id
                      ? { ...each, reach: reach as Reach }
                      : each
                  )
                )
              }
            >
              {DOES.map(([reach, text]) => (
                <SegmentedControl.Segment key={reach} value={reach}>
                  {text}
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
          </div>
        </li>
      ))}
    </ol>
  );
}

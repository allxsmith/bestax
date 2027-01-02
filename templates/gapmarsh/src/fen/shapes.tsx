import { rng } from '../blocks/skelderby-world';

/** A round shape, a little off, the same one for the same seed. */
export function blob(
  x: number,
  y: number,
  width: number,
  height: number,
  seed: number
) {
  const next = rng(seed);
  const points = Array.from({ length: 9 }, (_, at) => {
    const turn = (at / 9) * Math.PI * 2;
    const reach = 0.94 + next() * 0.18;
    return [
      x + Math.cos(turn) * width * reach,
      y + Math.sin(turn) * height * reach,
    ] as const;
  });
  const between = (at: number) => {
    const one = points[at % 9]!;
    const two = points[(at + 1) % 9]!;
    return `${((one[0] + two[0]) / 2).toFixed(1)} ${((one[1] + two[1]) / 2).toFixed(1)}`;
  };
  const curves = points.map(
    (point, at) =>
      `Q${point[0].toFixed(1)} ${point[1].toFixed(1)} ${between(at)}`
  );
  return `M${between(8)}${curves.join('')}Z`;
}

/** A tuft of sedge. */
export const Tuft = ({
  x,
  y,
  size = 1,
}: {
  x: number;
  y: number;
  size?: number;
}) => (
  <path
    transform={`translate(${x} ${y}) scale(${size})`}
    d="M0 0q-3-9-8-12M0 0q-1-12 0-18M0 0q3-9 8-13"
    stroke="var(--gapmarsh-grass)"
    strokeWidth="1.7"
    strokeLinecap="round"
    fill="none"
  />
);

/** The flag over an island that can still be reached. */
export const Flag = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path
      d="M0 0V-30"
      stroke="var(--gapmarsh-pole)"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M1-30Q9-34 17-29T30-29V-16Q24-13 17-16T1-17Z"
      fill="var(--gapmarsh-berry)"
    />
  </g>
);

/** The heron that stands on one nobody can reach. */
export const Heron = ({ x, y }: { x: number; y: number }) => (
  <g
    transform={`translate(${x} ${y})`}
    stroke="var(--gapmarsh-heron-edge)"
    fill="none"
    strokeLinecap="round"
  >
    <path d="M0 0V-13M5 0V-13" strokeWidth="1.6" />
    <path
      d="M-9-15Q-4-25 8-22Q12-20 9-16Q2-9-9-15Z"
      fill="var(--gapmarsh-heron)"
      strokeWidth="1.2"
    />
    <path d="M8-21Q15-27 10-33Q7-38 12-41" strokeWidth="4.6" />
    <path
      d="M8-21Q15-27 10-33Q7-38 12-41"
      stroke="var(--gapmarsh-heron)"
      strokeWidth="2.8"
    />
    <path d="M14-42L26-39" stroke="var(--gapmarsh-bill)" strokeWidth="2.6" />
    <path d="M10-43L2-46" strokeWidth="1.8" />
  </g>
);

/** A gate, open with an arrow through it, or shut and barred. */
export const Gate = ({ isClosed = false }: { isClosed?: boolean }) => (
  <svg
    viewBox="0 0 36 36"
    className={isClosed ? 'gate-sign is-closed' : 'gate-sign'}
    aria-hidden="true"
  >
    <circle cx="18" cy="18" r="16.5" />
    <path
      d={
        isClosed
          ? 'M9.5 11V26M26.5 11V26M9.5 14.5H26.5M9.5 22.5H26.5M10 22L26 15'
          : 'M9.5 10.5V25.5M26.5 10.5V25.5M5.5 18H21.5M17.5 13.8L21.8 18L17.5 22.2'
      }
    />
  </svg>
);

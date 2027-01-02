/*
 * The small drawings: Purslet's mark, the purse's clasp, and a badge for each
 * coin and site of the demo. A coin or a site with no drawing here gets its
 * first letter. All of it was drawn for this template.
 */

/** Purslet's mark. The favicon is the same drawing. */
export const Mark = ({ size = 36 }: { size?: number }) => (
  <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
    <path
      d="M8 15H32Q39 24 35 32Q31 37 20 37Q9 37 5 32Q1 24 8 15Z"
      fill="var(--leather)"
    />
    <path
      d="M9 20Q20 25 31 20"
      fill="none"
      stroke="var(--stitch)"
      strokeWidth="1.6"
      strokeDasharray="2.5 2.2"
    />
    <path
      d="M7 15.5H33"
      stroke="var(--brass)"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <circle cx="17" cy="9.5" r="3.8" fill="var(--brass)" />
    <circle cx="23.5" cy="9.5" r="3.8" fill="var(--bronze)" />
  </svg>
);

/** The purse's brass frame and its two beads, across the top of the leather. */
export const Clasp = () => (
  <svg viewBox="0 0 360 44" className="clasp" aria-hidden>
    <g fill="none" strokeLinecap="round">
      <path
        d="M14 40Q14 26 34 26H326Q346 26 346 40"
        stroke="var(--bronze)"
        strokeWidth="13"
      />
      <path
        d="M14 38Q14 24 34 24H326Q346 24 346 38"
        stroke="var(--brass)"
        strokeWidth="9"
      />
      <path
        d="M36 21.5H324"
        stroke="var(--on-leather)"
        strokeOpacity=".55"
        strokeWidth="2"
      />
    </g>
    <circle cx="160" cy="13" r="11" fill="var(--brass)" />
    <circle cx="200" cy="13" r="11" fill="var(--bronze)" />
    <circle cx="157" cy="9" r="3.5" fill="var(--on-leather)" opacity=".75" />
  </svg>
);

/** A coin's color and its picture, by symbol. */
const COINS: Record<string, [color: string, path: string]> = {
  OATM: ['#8a9a3a', 'M20 10Q28 20 20 30Q12 20 20 10ZM20 13V27'],
  TNSY: [
    '#d9a420',
    [0, 1, 2, 3, 4, 5]
      .map(i => {
        const x = [20, 26.5, 26.5, 20, 13.5, 13.5][i];
        const y = [12.5, 16.25, 23.75, 27.5, 23.75, 16.25][i];
        return `M${x - 3.6} ${y}a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0`;
      })
      .join('') + 'M17.5 20a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0',
  ],
  MSWK: [
    '#4f8f74',
    'M20 29V19M20 22Q12 22 12 13Q20 13 20 22M20 19Q28 19 28 11Q20 11 20 19',
  ],
  PBLT: [
    '#8b79b8',
    'M11 23a6 4.5 0 1 0 12 0a6 4.5 0 1 0 -12 0M20.5 18a4.5 3.5 0 1 0 9 0a4.5 3.5 0 1 0 -9 0',
  ],
};
const PLAIN = '#77748a';

export const coinColor = (symbol: string) => COINS[symbol]?.[0] ?? PLAIN;

const Letter = ({ of }: { of: string }) => (
  <text
    x="20"
    y="21"
    fill="#fff"
    fontSize="19"
    fontWeight="700"
    textAnchor="middle"
    dominantBaseline="central"
  >
    {of.charAt(0)}
  </text>
);

export const CoinMark = ({
  symbol,
  size = 36,
}: {
  symbol: string;
  size?: number;
}) => (
  <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
    <circle cx="20" cy="20" r="19" fill={coinColor(symbol)} />
    {COINS[symbol] ? (
      <path
        d={COINS[symbol][1]}
        fill="none"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ) : (
      <Letter of={symbol} />
    )}
  </svg>
);

/** A site's color and its picture, by the address it's served from. */
const SITES: Record<string, [color: string, path: string]> = {
  'gullmarket.example': ['#3f6f8c', 'M8 20Q14 12 20 20Q26 12 32 20M20 20V22'],
  'oldquay.example': ['#7b4a32', 'M12 28V14H24V20M12 20H28V28M9 28H31'],
  'tidepool.example': [
    '#2d8a86',
    'M9 17Q14 12 20 17T31 17M9 25Q14 20 20 25T31 25',
  ],
  'lanternfish.example': [
    '#a8457a',
    'M10 20Q18 11 26 20Q18 29 10 20ZM26 20L32 15V25ZM15 19V19.5',
  ],
};

export const SiteMark = ({
  origin,
  name,
  size = 40,
}: {
  origin: string;
  name: string;
  size?: number;
}) => {
  const [color, path] = SITES[origin] ?? [PLAIN];
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
      <rect width="40" height="40" rx="11" fill={color} />
      {path ? (
        <path
          d={path}
          fill="none"
          stroke="#fff"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <Letter of={name} />
      )}
    </svg>
  );
};

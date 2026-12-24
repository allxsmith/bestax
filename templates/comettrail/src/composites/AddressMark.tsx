// The picture beside a demo address: a pattern drawn from the address, the
// same on both sides, so two addresses look different at a glance. It is no
// barcode: it has none of a QR code's corner squares, and nothing scans it.
import { Box } from '@allxsmith/bestax-bulma';
import { seeded } from '../blocks/live-data';
import type { Coin } from '../data/coins';

const SIZE = 7;
const HALF = Math.ceil(SIZE / 2);

export function AddressMark({
  coin,
  address,
}: {
  coin: Coin;
  address: string;
}) {
  const next = seeded(
    [...address].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 7) %
      2147483647
  );
  const dots = Array.from({ length: SIZE * HALF }, (_, at) => ({
    x: at % HALF,
    y: Math.floor(at / HALF),
    r: 0.18 + next() * 0.28,
    show: next() > 0.35,
  })).filter(({ show }) => show);
  return (
    <Box hasShadow={false} bgColor="scheme-main-ter" p="3" mb="0">
      <svg
        role="img"
        aria-label={`A pattern that stands for this ${coin.name} address. It can't be scanned.`}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        width="112"
        height="112"
        style={{ display: 'block' }}
      >
        {dots.flatMap(({ x, y, r }) =>
          [...new Set([x, SIZE - 1 - x])].map(column => (
            <circle
              key={`${column}-${y}`}
              cx={column + 0.5}
              cy={y + 0.5}
              r={r}
              fill={`hsl(${coin.hue + (y - 3) * 8} 60% 55%)`}
            />
          ))
        )}
      </svg>
    </Box>
  );
}

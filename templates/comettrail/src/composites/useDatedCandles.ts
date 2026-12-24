// A coin's candles for a chart. A span of a few days in candles shorter than
// a day also says each candle's day, since its clock times come round again.
import {
  timeLabel,
  useCandles,
  type Candle,
  type CandleSpan,
} from '../blocks/market-data';
import type { Coin } from '../data/coins';

const A_DAY = 1440;

export function useDatedCandles(coin: Coin, span: CandleSpan): Candle[] {
  const candles = useCandles(coin, span);
  const { count, minutes } = span;
  // Spans end at midnight, and here each covers whole days.
  const days = (count * minutes) / A_DAY;
  if (minutes >= A_DAY || days <= 1) return candles;
  return candles.map((candle, at) => {
    const day = Math.floor((at * minutes) / A_DAY);
    const date = timeLabel(day, { count: days, minutes: A_DAY });
    return { ...candle, time: `${date}, ${candle.time}` };
  });
}

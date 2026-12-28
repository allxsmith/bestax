// Market data: an invented market that ticks with the live-data block's
// clock. The sums are in ./market; here are the hooks that read them at the
// clock's tick, and the arrow that says which way a price moved.
import { Icon, Span } from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { useLive } from '../live-data';
import {
  DAY,
  bookAt,
  candlesAt,
  quoteAt,
  type Book,
  type Candle,
  type Instrument,
  type Quote,
  type Span as CandleSpan,
} from './market';

export {
  DAY,
  bookAt,
  candles,
  candlesAt,
  formatPrice,
  priceAt,
  quoteAt,
  timeLabel,
  type Book,
  type Candle,
  type Instrument,
  type Level,
  type Quote,
} from './market';
export type { Span as CandleSpan } from './market';
export {
  isToday,
  keepDate,
  marketCalendar,
  todaysDate,
  writeDate,
  type MarketCalendar,
} from './calendar';

/** The instrument's price and its day so far, moving with the live clock. */
export function useQuote(instrument: Instrument): Quote {
  return quoteAt(instrument, useLive().tick);
}

/** A span's candles, the last one following the live price. */
export function useCandles(
  instrument: Instrument,
  span: CandleSpan = DAY
): Candle[] {
  return candlesAt(instrument, useLive().tick, span);
}

/** An order book round the live price. */
export function useBook(
  instrument: Instrument,
  options?: { levels?: number; step?: number }
): Book {
  return bookAt(instrument, useLive().tick, options);
}

/**
 * A move, in percent: an arrow and the figure, in the success color up and
 * the danger color down. The arrow carries the direction in words, so it
 * isn't told by color alone. The direction is the shown figure's: a move that
 * rounds to nothing has a dash and no color, and is named "No change".
 */
export function Change({
  value,
  decimals = 2,
  suffix,
}: {
  /** The move in percent, below zero for a fall. */
  value: number;
  decimals?: number;
  /** Words after the figure: "today". */
  suffix?: string;
}) {
  const shown = Number(value.toFixed(decimals));
  const [icon, name, color] =
    shown > 0
      ? (['fas fa-arrow-up', 'Up', 'success'] as const)
      : shown < 0
        ? (['fas fa-arrow-down', 'Down', 'danger'] as const)
        : (['fas fa-minus', 'No change', undefined] as const);
  return (
    <Span
      textColor={color}
      colorShade={shown === 0 ? undefined : 'on-scheme'}
      textWeight="semibold"
      style={{ whiteSpace: 'nowrap' }}
    >
      <Icon name={icon} size="small" ariaLabel={name} />{' '}
      {Math.abs(shown).toFixed(decimals)}%{suffix ? ` ${suffix}` : ''}
    </Span>
  );
}

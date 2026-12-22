// The invented market's sums, apart from React: every price, candle and book
// level is worked out from an instrument's seed and the live clock's tick,
// so two parts of a page that show one instrument always agree, and a page
// loaded twice shows the same market.
import { between, seeded } from '../live-data';

/** Something with a price: an invented coin, share or contract. */
export interface Instrument {
  /** Its ticker, which names it across the page: "BMTH". */
  symbol: string;
  name: string;
  /** Any whole number, its own: the instrument's whole history comes from it. */
  seed: number;
  /** Its price as the page loads. */
  price: number;
  /** The decimals its price is written to. */
  decimals: number;
  /** How far a candle moves, as a share of the price. 0.006 when left out. */
  volatility?: number;
}

export interface Candle {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Span {
  /** How many candles. */
  count: number;
  /** The minutes one candle covers: 15, 60, or 1440 for a day. */
  minutes: number;
}

export interface Level {
  price: number;
  size: number;
  total: number;
}

export interface Book {
  /** The asks as a book lists them, the best ask last. */
  asks: Level[];
  /** The bids, the best bid first. */
  bids: Level[];
  /** The gap between the best ask and the best bid. */
  spread: number;
}

export interface Quote {
  price: number;
  /** The day's first price. */
  open: number;
  /** The move since the open, in percent. */
  change: number;
  high: number;
  low: number;
  volume: number;
}

/** The day a quote covers: 96 candles of 15 minutes. */
export const DAY: Span = { count: 96, minutes: 15 };

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const two = (value: number) => String(value).padStart(2, '0');

/**
 * What the axis writes under candle `index` of `count`. Candles shorter than
 * a day end at midnight and read as clock times; days read as dates of an
 * invented year, ending on its last day.
 */
export function timeLabel(index: number, { count, minutes }: Span): string {
  if (minutes >= 1440) {
    let day = (((365 - (count - index)) % 365) + 365) % 365;
    let month = 0;
    while (day >= MONTH_DAYS[month]) day -= MONTH_DAYS[month++];
    return `${MONTHS[month]} ${day + 1}`;
  }
  const at = ((((index - count) * minutes) % 1440) + 1440) % 1440;
  return `${two(Math.floor(at / 60))}:${two(at % 60)}`;
}

const round = (value: number, decimals: number) => {
  const scale = 10 ** decimals;
  return Math.round(value * scale) / scale;
};

/**
 * The instrument's history over a span, oldest first: a seeded walk, scaled
 * so its last candle closes on the instrument's price. Every span of one
 * instrument ends at the same price, and the same call draws the same
 * candles.
 */
export function candles(instrument: Instrument, span: Span = DAY): Candle[] {
  const { seed, price, decimals, volatility = 0.006 } = instrument;
  const next = seeded(seed * 131 + span.minutes);
  // Longer candles move further, by the square root of their length.
  const move = volatility * Math.sqrt(span.minutes / 15);
  let last = 1;
  const raw = Array.from({ length: span.count }, () => {
    const open = last;
    const close = Math.max(0.2, open * (1 + between(next, -0.92, 1) * move));
    const high = Math.max(open, close) * (1 + next() * move * 0.6);
    const low = Math.min(open, close) * (1 - next() * move * 0.6);
    const volume = between(next, 300, 1200) * (1 + Math.abs(close - open) * 40);
    last = close;
    return { open, high, low, close, volume };
  });
  const scale = price / last;
  return raw.map((candle, index) => ({
    time: timeLabel(index, span),
    open: round(candle.open * scale, decimals),
    high: round(candle.high * scale, decimals),
    low: round(candle.low * scale, decimals),
    close: round(candle.close * scale, decimals),
    volume: Math.round(candle.volume),
  }));
}

// Each instrument's walk since the page loaded, a tick apart, with the
// highest and lowest price so far at each tick. It is kept so the price at a
// tick is worked out once however many parts of a page ask.
interface Path {
  prices: number[];
  highs: number[];
  lows: number[];
}
const paths = new Map<string, Path>();

/** The furthest the walk is followed: ticks past it hold its last price. */
const LAST_TICK = 100_000;

function pathTo(instrument: Instrument, tick: number): [Path, number] {
  const { symbol, seed, price, decimals, volatility = 0.006 } = instrument;
  // A tick is a whole count of the clock; anything else reads as the tick
  // it falls in, and a tick that isn't a number as the first.
  const at = Math.min(LAST_TICK, Math.max(0, Math.floor(tick) || 0));
  const key = `${symbol}:${seed}:${price}:${decimals}:${volatility}`;
  let path = paths.get(key);
  if (!path) {
    path = { prices: [price], highs: [price], lows: [price] };
    paths.set(key, path);
  }
  const floor = 10 ** -decimals;
  for (let k = path.prices.length; k <= at; k++) {
    const draw = seeded(seed * 9973 + k);
    // A tick is a few seconds, so it moves a fraction of what a candle
    // does. The walk keeps its full precision, so a price whose moves are
    // smaller than its last decimal still drifts, and never to nothing.
    const moved = Math.max(
      floor,
      path.prices[k - 1] * (1 + between(draw, -1, 1) * volatility * 0.2)
    );
    path.prices.push(moved);
    path.highs.push(Math.max(path.highs[k - 1], moved));
    path.lows.push(Math.min(path.lows[k - 1], moved));
  }
  return [path, at];
}

/** The instrument's price after `tick` ticks of the live clock. */
export function priceAt(instrument: Instrument, tick: number): number {
  const [path, at] = pathTo(instrument, tick);
  return round(path.prices[at], instrument.decimals);
}

/**
 * The span's candles with the live price in the last one: its close follows
 * the price, and its high and low stretch to hold it.
 */
export function candlesAt(
  instrument: Instrument,
  tick: number,
  span: Span = DAY
): Candle[] {
  const history = candles(instrument, span);
  const [path, at] = pathTo(instrument, tick);
  const price = round(path.prices[at], instrument.decimals);
  const last = history[history.length - 1];
  if (!last) return history;
  return [
    ...history.slice(0, -1),
    {
      ...last,
      close: price,
      // The wick holds every price since the page loaded, so a high once
      // reached stays.
      high: Math.max(last.high, round(path.highs[at], instrument.decimals)),
      low: Math.min(last.low, round(path.lows[at], instrument.decimals)),
      volume: last.volume + at * 3,
    },
  ];
}

/** The instrument's day so far: its price, and how it has moved. */
export function quoteAt(instrument: Instrument, tick: number): Quote {
  const day = candlesAt(instrument, tick);
  const price = priceAt(instrument, tick);
  const open = day[0]?.open ?? price;
  return {
    price,
    open,
    change: open === 0 ? 0 : ((price - open) / open) * 100,
    high: Math.max(...day.map(candle => candle.high)),
    low: Math.min(...day.map(candle => candle.low)),
    volume: day.reduce((sum, candle) => sum + candle.volume, 0),
  };
}

/**
 * An order book round the instrument's price at a tick: `levels` asks above
 * it and as many bids below as stay above zero, a price step apart, with
 * sizes from the seed and the tick. The step is one unit of the price's last
 * decimal unless `step` says otherwise. It's rounded to whole units, one at
 * least, since a finer one would put a level on the price.
 */
export function bookAt(
  instrument: Instrument,
  tick: number,
  { levels = 7, step }: { levels?: number; step?: number } = {}
): Book {
  const { seed, decimals } = instrument;
  const unit = 10 ** -decimals;
  const gap = unit * Math.max(1, Math.round((step ?? unit) / unit));
  const price = priceAt(instrument, tick);
  const next = seeded(seed * 577 + tick);
  // Whole steps, so a price on the grid is neither an ask nor a bid.
  const at = Math.round(price / gap);
  const side = (direction: 1 | -1) => {
    let total = 0;
    return Array.from({ length: levels }, (_, k) => {
      const size = round(between(next, 0.2, 4.6), 3);
      total = round(total + size, 3);
      return {
        price: round((at + direction * (k + 1)) * gap, decimals),
        size,
        total,
      };
    });
  };
  const asks = side(1).reverse();
  // A cheap instrument has fewer steps under its price than levels asked
  // for, and no one bids nothing.
  const bids = side(-1).filter(level => level.price > 0);
  return { asks, bids, spread: round(2 * gap, decimals) };
}

/** A price written to the instrument's decimals, with thousands marked. */
export const formatPrice = (instrument: Instrument, price: number) =>
  price.toLocaleString('en-US', {
    minimumFractionDigits: instrument.decimals,
    maximumFractionDigits: instrument.decimals,
  });

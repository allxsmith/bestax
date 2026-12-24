// A coin's candles for a chart, with their times counted back from now.
import {
  useCandles,
  type Candle,
  type CandleSpan,
} from '../blocks/market-data';
import type { Coin } from '../data/coins';
import { onMarketDays, onMarketTimes } from '../data/days';

export const datedCandles = (candles: Candle[], span: CandleSpan): Candle[] =>
  span.minutes >= 1440 ? onMarketDays(candles) : onMarketTimes(candles, span);

export const useDatedCandles = (coin: Coin, span: CandleSpan): Candle[] =>
  datedCandles(useCandles(coin, span), span);

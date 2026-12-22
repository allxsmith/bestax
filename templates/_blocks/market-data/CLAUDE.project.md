## The invented market: market-data

`src/blocks/market-data/` works out an invented market from seeds, moving with the live-data
block's clock: prices, the candles behind them and an order book round the last price.

- An `Instrument` is a symbol, a name, a `seed` of its own, its `price` as the page loads and the
  `decimals` its price is written to. Keep the names invented, never a real coin, share or company.
- `useQuote(instrument)` gives the price and the day so far (open, change in percent, high, low,
  volume), `useCandles(instrument, span)` a span's candles with the live price in the last one,
  and `useBook(instrument)` the asks and bids round the price. All three read the clock, so they
  need live-data's `LiveProvider` above them, and a `LiveToggle` on the page to stop it.
- Everything comes from the seed and the clock's tick, so two parts of a page that show one
  instrument agree, and a reload starts from the same market. Every span adds up the same steps
  of 15 minutes, so a candle's `minutes` is a multiple of 15. Never draw a price from
  `Math.random`.
- `candles`, `priceAt`, `quoteAt`, `candlesAt` and `bookAt` are the same sums without the clock,
  for a mock API or a list that doesn't move.
- `Change` writes a move in percent with an arrow, colored up or down, and a dash when it
  rounds to nothing. `formatPrice` writes a
  price to its instrument's decimals.
- With a real feed, keep the types and replace the hooks: the order-book, order-ticket and
  price-history blocks take plain levels, amounts and candles, wherever they come from.

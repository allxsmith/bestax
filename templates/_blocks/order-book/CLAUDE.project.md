## The order book: order-book

`src/blocks/order-book/` holds `OrderBook`, a table of asks over bids with the last price and the
spread between them.

- Give it `asks` with the best ask last and `bids` with the best bid first, each level a `price`,
  a `size` and a `total`, the size of that level and every better one. The bar behind a row draws
  its total against the deepest on either side.
- `formatPrice`, `formatSize` and `formatTotal` write the numbers, and `labels` and `sides` name
  the columns and the two sides, so the same book lists a coin's pair or a contract's Yes and No.
- `onPick` makes each price a button that hands its level back. Use it to fill the price of an
  order ticket beside the book, and leave it out where there's no ticket.
- The rest are the section box's props: `title`, `note`, `icon`, `actions`.
- The levels are the page's to keep. With the live-data block, redraw them on its tick and keep a
  `LiveToggle` on the page, since a book that moves needs a way to stop it.

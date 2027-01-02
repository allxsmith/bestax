/** The pages of the bar, for it, the phone menu and the find box. */
export const PAGES = [
  { to: '/', name: 'The line' },
  { to: '/stock', name: 'Stock' },
  { to: '/invoices', name: 'Invoices' },
  { to: '/expenses', name: 'Expenses' },
];
/** The pages that belong under one of those, and aren't in the bar. */
export const MORE = [
  { to: '/count', name: 'Count the stock' },
  { to: '/invoices/new', name: 'New invoice' },
  { to: '/claim', name: 'Claim something back' },
];

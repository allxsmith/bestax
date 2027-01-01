/** How the pages write a figure. */

const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** `1,332` */
export const count = (value: number) => whole.format(Math.round(value) || 0);

/** `$94,315`, or `−$1,180` for money lost. */
export const money = (value: number) =>
  `${Math.round(value) < 0 ? '−' : ''}$${count(Math.abs(value))}`;

/** `$1.5K`, for an axis. */
export const shortMoney = (value: number) =>
  Math.abs(value) < 1000
    ? money(value)
    : `${value < 0 ? '−' : ''}$${Math.abs(value) / 1000}K`;

/** `$1.42` */
export const cents = (value: number) => `$${value.toFixed(2)}`;

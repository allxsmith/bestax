/** How the pages write a figure. */

const fixed = (digits: number) => {
  const format = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  // A sum of tenths can land a hair under zero, which isn't a negative figure.
  return (value: number) =>
    format.format(value + 0).replace(/^-(?=[0.]*$)/, '');
};

/** `350` */
export const whole = fixed(0);
/** `84.6` */
export const tenths = fixed(1);

const cents = fixed(2);

/** `$4.55`, or `−$1.18` for money that came back. */
export const dollars = (value: number) => {
  const text = cents(Math.abs(value));
  return value < 0 && text !== '0.00' ? `−$${text}` : `$${text}`;
};

/** `26¢` */
export const perKwh = (price: number) => `${Math.round(price * 100)}¢`;

/** `68%` */
export const percent = (part: number, total: number) =>
  `${total ? Math.round((part / total) * 100) : 0}%`;

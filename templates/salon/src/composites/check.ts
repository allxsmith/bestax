export const isEmail = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

export const isPhone = (value: string) => value.replace(/\D/g, '').length >= 7;

/** What a field takes to show what is wrong with it. */
export const problemProps = (message: string | undefined, hint?: string) => ({
  message: message ?? hint,
  messageColor: message ? ('danger' as const) : undefined,
  color: message ? ('danger' as const) : undefined,
  'aria-invalid': message ? true : undefined,
});

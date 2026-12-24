import { z } from 'zod';

export const isEmail = (text: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text.trim());

/** An email in a form's schema. Trimmed first, since a phone can fill one in with a space after it. */
export const emailField = z
  .string()
  .trim()
  .pipe(z.email('Enter an email like name@example.com.'));

import { z } from 'zod';

const plainOf = (text: string) =>
  text
    .trim()
    .replace(/^\$\s*/, '')
    .replace(/,(?=\d{3})/g, '');

/** What's typed so far, for a total that keeps up. Anything else is 0. */
export const soFar = (text: string) => Number(plainOf(text)) || 0;

/** An amount of money as it's typed, with or without its sign and commas. Nothing typed is 0. */
export const amount = (problem: string) =>
  z
    .string()
    .trim()
    .transform((text, context) => {
      const plain = plainOf(text);
      if (!plain) return 0;
      if (/^\d+(\.\d{1,2})?$/.test(plain)) return Number(plain);
      context.addIssue({ code: 'custom', message: problem });
      return z.NEVER;
    });

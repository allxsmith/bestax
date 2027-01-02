import type { Inquiries } from './types.ts';

/** Leave this as the email, and the demo's message doesn't go through. */
export const FAILS = 'fail@example.com';

/** A demo that sends nothing anywhere, and takes a moment over it. */
export const createMockInquiries = (): Inquiries => ({
  send: async ({ contact }) => {
    await new Promise(resolve => setTimeout(resolve, 600));
    if (contact === FAILS) throw new Error('The demo was asked to fail');
  },
});

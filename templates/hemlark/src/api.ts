// The shop's API, as the pages call it: plain fetches through the auth
// kit's client, which the mock answers in the browser (src/mocks/) until a
// real backend does. Each call asks the server to send one email.
import { post } from './blocks/auth-kit';

export interface Mail {
  to: string;
  subject: string;
  text: string;
  link?: string;
}

export const api = {
  /** The receipt of an order that was placed. */
  receipt: async (mail: Mail) => {
    await post('/api/receipts', mail);
  },
  /** Signs an address up for the monthly letter. */
  letter: (mail: Mail) => post('/api/letters', mail),
  /** Emails a gift card to whoever it is for. */
  giftCard: (mail: Mail) => post('/api/gift-cards', mail),
  /** Says a shopper will hear when a size is back. */
  alert: (mail: Mail) => post('/api/stock-alerts', mail),
  /** Sends a question to the shop, and its copy to the shopper. */
  question: (mail: Mail) => post('/api/questions', mail),
};

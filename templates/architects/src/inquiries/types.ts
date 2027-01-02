import type { Size } from '../costs.ts';

/** What somebody tells the practice about the building they want. */
export interface Inquiry {
  where: string;
  /** What isn't working now. */
  problem: string;
  name: string;
  /** An email address or a phone number, whichever they answer. */
  contact: string;
  size: Size;
}

/** Where a message goes. Write one of these over your own server or form service. */
export interface Inquiries {
  /** Settles when the message is safe with the practice, and rejects if it isn't. */
  send: (inquiry: Inquiry) => Promise<void>;
}

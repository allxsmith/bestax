import { createMockWallet } from './mock-wallet.ts';
import type { Wallet } from './types.ts';

/** The wallet behind every page and the extension. Put your own in this line. */
export const wallet: Wallet = createMockWallet();

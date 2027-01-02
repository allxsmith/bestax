import { demoHub } from './demoHub';
import type { HomeHub } from './types';

/** The house this app runs. Put your own hub here: the README shows one. */
export const hub: HomeHub = demoHub;

export type * from './types';

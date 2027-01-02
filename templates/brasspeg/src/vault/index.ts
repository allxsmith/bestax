/**
 * The store the app runs on. Hand out your own here and every page follows.
 * README.md ("A store of your own") shows the start of one that talks to a server.
 */
import { createDemoStore } from './demo';
import type { VaultStore } from './store';

export const store: VaultStore = createDemoStore();

export * from './store';

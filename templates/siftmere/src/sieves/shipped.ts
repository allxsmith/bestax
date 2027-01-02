import { service } from '../blocks/skelderby-world';
import type { Sieve } from './index.ts';

export const shipped: Sieve = {
  id: 'shipped',
  ask: 'Is it in the app we ship?',
  no: 'Only used to build or test',
  why: 'Tools that build and test never reach a customer.',
  noise: 'tools that only build and test',
  blind:
    'A build tool can still do harm if the build server is open. Ours was, so ropewalk went back in.',
  passes: alert => alert.isShipped,
  caught: () => 'only the build server holds it',
  yes: alert => `Yes. ${service(alert.service).name} ships with it.`,
};

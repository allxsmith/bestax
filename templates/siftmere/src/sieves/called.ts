import { service } from '../blocks/skelderby-world';
import type { Sieve } from './index.ts';

export const called: Sieve = {
  id: 'called',
  ask: 'Do we use that part?',
  no: 'We never call that part',
  why: 'Most of a package sits unused. A fault there can’t run.',
  noise: 'parts we never call',
  blind:
    'It reads the code. Code that picks a function by name while it runs can hide from it.',
  passes: alert => alert.isCalled,
  caught: alert => `${service(alert.service).name} never calls that part`,
  yes: alert =>
    alert.usedFor
      ? `Yes. ${service(alert.service).name} uses it for ${alert.usedFor}.`
      : `Yes. ${service(alert.service).name} calls it.`,
};

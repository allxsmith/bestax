import { finding, service } from '../blocks/skelderby-world';
import type { Sieve } from './index.ts';

export const outside: Sieve = {
  id: 'outside',
  ask: 'Can anyone outside get to it?',
  no: 'Only the inside network can',
  why: 'Nothing from outside reaches that code, not even through another service.',
  noise: 'code only the inside network gets to',
  blind:
    'It trusts the map of what faces outside. If the map is old, so is the answer.',
  passes: alert => alert.reach !== undefined,
  caught: alert =>
    `nothing outside reaches it in ${service(alert.service).name}`,
  yes: ({ reach, service: id }) => {
    if (reach?.by === 'service')
      return `Yes, through ${service(reach.service).name}, which faces the public.`;
    if (reach?.by === 'finding')
      return `Yes, while ${reach.finding} is open: ${finding(reach.finding).title}.`;
    return `Yes. ${service(id).host} faces the public.`;
  },
};

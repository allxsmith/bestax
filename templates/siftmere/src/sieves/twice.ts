import { s, service, words } from '../blocks/skelderby-world';
import type { Sieve } from './index.ts';

export const twice: Sieve = {
  id: 'twice',
  ask: 'Haven’t we counted it already?',
  no: 'The same fault, found again',
  why: 'One fault in one package is reported again by every service that holds it.',
  noise: 'the same faults again',
  blind:
    'It matches by package and fault. Two services can hold the same one and use it differently.',
  passes: alert => !alert.sameAs,
  caught: alert =>
    `it’s ${alert.sameAs}, found again in ${service(alert.service).name}`,
  yes: (alert, all) => {
    const copies = all.filter(
      ({ sameAs }) => sameAs === alert.id || sameAs === alert.finding
    ).length;
    return copies
      ? `Yes, once. ${words(copies)} more ${s(copies, 'copy', 'copies')} went out here.`
      : 'Yes, once.';
  },
};

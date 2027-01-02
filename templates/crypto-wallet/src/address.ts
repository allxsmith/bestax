import type { Network, Person } from './wallet/types.ts';

/*
 * What an address of the demo's networks looks like: two letters for the
 * network and five groups of four. Yours look different, so this file is the
 * one to change with the wallet.
 */

const PREFIXES: Record<string, string> = {
  lanternway: 'lw',
  marlstone: 'ms',
  practice: 'lp',
};

const SHAPE = /^([a-z]{2})(-[a-z0-9]{4}){5}$/;

/** What is wrong with `address` as one on `network`, or nothing. */
export function checkAddress(
  address: string,
  network: string,
  networks: Network[]
) {
  if (!SHAPE.test(address))
    return 'That isn’t a whole address. It has two letters and five groups of four.';
  const own = networks.find(each => PREFIXES[each.id] === address.slice(0, 2));
  if (own?.id === network) return undefined;
  const wanted = networks.find(each => each.id === network)?.name;
  return own
    ? `That address is on ${own.name}, and this coin is on ${wanted}.`
    : `That address isn’t on ${wanted}.`;
}

/** The network an address is on, by its first letters. */
export const networkOf = (address: string) =>
  Object.keys(PREFIXES).find(id => address.startsWith(`${PREFIXES[id]}-`));

/** "lw-k7m2…r5wn", for where the whole of it won't fit. */
export const shortAddress = (address: string) =>
  SHAPE.test(address) ? `${address.slice(0, 7)}…${address.slice(-4)}` : address;

/**
 * The saved person whose address `address` is a near copy of: it starts and
 * ends as theirs does and differs in the middle. People check the two ends of
 * an address, and somebody can make one to match both.
 */
export const nearCopyOf = (address: string, people: Person[]) =>
  people.some(person => person.address === address)
    ? undefined
    : people.find(
        person =>
          person.address.slice(0, 7) === address.slice(0, 7) &&
          person.address.slice(-4) === address.slice(-4)
      );

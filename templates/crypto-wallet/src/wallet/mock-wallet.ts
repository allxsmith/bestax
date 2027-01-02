import { compare, isZero, subtract } from '../amount.ts';
import { now } from '../clock.ts';
import { checkAddress } from '../address.ts';
import * as records from './mock-records.ts';
import type { Holding, Move, Order, Slip, Wallet } from './types.ts';

/** How long the demo's wallet takes to answer, and a payment to arrive. */
const ANSWERS_IN = 160;
const ARRIVES_IN = 4000;
/** Send 13 of any coin and the demo fails, so you can see how that looks. */
const UNLUCKY = '13';

const wait = (ms: number) => new Promise(done => setTimeout(done, ms));
/** The extension's window starts shut, and so does the page that shows it shut. */
const startsShut = () =>
  /\/(popup\.html|unlock\/?)$/.test(window.location.pathname);

/**
 * A wallet that holds nothing and sends nothing. It lives in the page's
 * memory, so a reload starts it over, and nothing typed in it is kept.
 */
export function createMockWallet({
  isOpen = !startsShut(),
}: {
  /** Whether the purse starts open. */
  isOpen?: boolean;
} = {}): Wallet {
  let open = isOpen;
  let made = 0;
  let networks = records.networks;
  let grants = records.grants;
  let asks = records.asks;
  let people = records.people;
  let waysBack = records.waysBack;
  let holdings = records.holdings;
  let moves = records.moves;

  const listeners = new Set<() => void>();
  const changed = () => listeners.forEach(listener => listener());
  const id = (kind: string) => `${kind}-${(made += 1)}`;
  const isOn = ({ network }: { network: string }) =>
    networks.some(each => each.id === network && each.on);
  const held = ({
    account,
    network,
    symbol,
  }: Pick<Order, 'account' | 'network' | 'symbol'>) =>
    holdings[account]?.find(
      each => each.network === network && each.symbol === symbol
    );

  const take = (
    order: Pick<Order, 'account' | 'network' | 'symbol'>,
    amount: string
  ) => {
    holdings = {
      ...holdings,
      [order.account]: holdings[order.account].map((each): Holding =>
        each === held(order)
          ? { ...each, amount: subtract(each.amount, amount) }
          : each
      ),
    };
  };
  const note = (account: string, move: Move) => {
    moves = { ...moves, [account]: [move, ...moves[account]] };
  };

  function workOut(order: Order): Slip {
    const network = networks.find(each => each.id === order.network);
    const holding = held(order);
    if (!network?.fee || !holding)
      throw new Error('That coin isn’t in this purse.');
    const { fee } = network;
    const isFeeCoin = fee.symbol === order.symbol;
    const left = subtract(holding.amount, order.amount);
    const leaves = isFeeCoin ? subtract(left, fee.amount) : left;
    const feeHeld = held({ ...order, symbol: fee.symbol });
    const canPay =
      compare(leaves, '0') >= 0 &&
      (isFeeCoin || compare(feeHeld?.amount ?? '0', fee.amount) >= 0);
    const person = people.find(each => each.address === order.to);
    const times = person?.sent ?? 0;
    const problem = checkAddress(order.to, order.network, networks);
    return {
      id: id('slip'),
      order,
      fee,
      leaves,
      seconds: 20,
      checks: [
        ...(times > 0
          ? [
              {
                ok: true,
                words: `You’ve sent here ${times === 1 ? 'once' : `${times} times`}.`,
              },
            ]
          : []),
        problem
          ? { ok: false, words: problem, stops: true }
          : { ok: true, words: 'The address is on the right network.' },
        canPay
          ? { ok: true, words: 'You have enough for it and the fee.' }
          : {
              ok: false,
              words: `You don’t have enough for it and the fee of ${fee.amount} ${fee.symbol}.`,
              stops: true,
            },
      ],
    };
  }

  return {
    async unlock() {
      await wait(ANSWERS_IN * 2);
      open = true;
      changed();
    },
    async lock() {
      open = false;
      changed();
    },
    isOpen: async () => open,

    networks: async () => networks,
    async setNetwork(network, on) {
      await wait(ANSWERS_IN);
      if (!on && networks.filter(each => each.on).length === 1)
        throw new Error('Keep one network on, or there is nothing to show.');
      networks = networks.map(each =>
        each.id === network ? { ...each, on } : each
      );
      changed();
    },
    accounts: async () => records.accounts,
    async holdings(account) {
      await wait(ANSWERS_IN);
      return (holdings[account] ?? []).filter(isOn);
    },
    async moves(account, { by, find = [], from, count }) {
      await wait(ANSWERS_IN);
      const words = find.map(each => each.toLowerCase());
      const found = (moves[account] ?? []).filter(move => {
        if (!isOn(move) || (by && move.by !== by)) return false;
        const text = [move.with, move.symbol, move.note, coinOf(move)]
          .join(' ')
          .toLowerCase();
        return !words.length || words.some(word => text.includes(word));
      });
      return { moves: found.slice(from, from + count), total: found.length };
    },

    async prepare(order) {
      await wait(ANSWERS_IN);
      return workOut(order);
    },
    async send({ order }) {
      await wait(ANSWERS_IN * 4);
      const slip = workOut(order);
      const stop = slip.checks.find(check => check.stops);
      if (stop) throw new Error(stop.words);
      if (order.amount === UNLUCKY)
        throw new Error('The network turned it away. Nothing was sent.');
      const move: Move = {
        id: id('sent'),
        at: now(),
        way: 'out',
        amount: order.amount,
        symbol: order.symbol,
        network: order.network,
        with: order.to,
        by: 'you',
        state: 'sending',
        note: order.note || undefined,
      };
      take(order, order.amount);
      take({ ...order, symbol: slip.fee.symbol }, slip.fee.amount);
      note(order.account, move);
      people = people.map(each =>
        each.address === order.to
          ? { ...each, sent: (each.sent ?? 0) + 1 }
          : each
      );
      changed();
      setTimeout(() => {
        moves = {
          ...moves,
          [order.account]: moves[order.account].map(each =>
            each.id === move.id ? { ...each, state: 'settled' } : each
          ),
        };
        changed();
      }, ARRIVES_IN);
      return move;
    },

    grants: async account =>
      grants.filter(grant => grant.account === account && isOn(grant)),
    async setLimit(grant, limit) {
      await wait(ANSWERS_IN * 2);
      grants =
        limit === null || isZero(limit)
          ? grants.filter(each => each.id !== grant)
          : grants.map(each => (each.id === grant ? { ...each, limit } : each));
      changed();
    },
    asks: async () => asks.filter(({ grant }) => isOn(grant)),
    async answer(ask, answer) {
      await wait(ANSWERS_IN * 2);
      const asked = asks.find(each => each.id === ask);
      if (!asked) throw new Error('The site has stopped asking.');
      const { grant } = asked;
      if (answer.say === 'once') {
        take(grant, answer.amount);
        note(grant.account, {
          id: id('once'),
          at: now(),
          way: 'out',
          amount: answer.amount,
          symbol: grant.symbol,
          network: grant.network,
          with: grant.site,
          by: 'site',
          state: 'settled',
          note: 'You allowed it once',
        });
      } else if (answer.say === 'limited') {
        const { limit, until } = answer;
        grants = [...grants, { ...grant, id: id('grant'), limit, until }];
      }
      asks = asks.filter(each => each !== asked);
      changed();
    },

    people: async () => people,
    async addPerson(person) {
      await wait(ANSWERS_IN);
      const added = { ...person, id: id('person') };
      people = [...people, added];
      changed();
      return added;
    },
    async removePerson(person) {
      await wait(ANSWERS_IN);
      people = people.filter(each => each.id !== person);
      changed();
    },

    waysBack: async () => waysBack,
    async checkWayBack(way) {
      await wait(ANSWERS_IN * 5);
      waysBack = waysBack.map(each =>
        each.id === way ? { ...each, checkedAt: now() } : each
      );
      return waysBack.find(each => each.id === way)!;
    },

    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

const coinOf = ({ symbol }: Move) =>
  Object.values(records.holdings)
    .flat()
    .find(each => each.symbol === symbol)?.coin;

import { useEffect, useMemo, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useForm } from '@allxsmith/bestax-forms';
import { checkAddress, nearCopyOf, networkOf } from '../address.ts';
import { compare, isAmount, isZero } from '../amount.ts';
import { coins } from '../format.ts';
import { usePurse } from '../purse.tsx';
import { mostOf } from '../site.ts';
import type { Check, Holding, Network, Order, Slip } from '../wallet/types.ts';

/** How long after the last key the slip is worked out. */
const PAUSE = 250;

export const coinKey = ({ network, symbol }: Holding) => `${network}/${symbol}`;

/** What a payment has to be, and what to say when it isn't. */
const schemaFor = (holdings: Holding[], networks: Network[]) =>
  z
    .object({
      to: z.string().trim().min(1, 'Paste an address, or pick somebody'),
      coin: z.string(),
      // Commas are how people copy a number, so they're fine.
      amount: z
        .string()
        .transform(text => text.replace(/[,\s]/g, ''))
        .refine(isAmount, 'Enter how much, like 120 or 0.5')
        .refine(
          text => !isAmount(text) || !isZero(text),
          'Enter more than nothing'
        ),
      note: z.string().trim().max(80, 'Keep the note under 80 letters'),
    })
    .superRefine(({ to, coin, amount }, context) => {
      const holding = holdings.find(each => coinKey(each) === coin);
      if (!holding) return;
      const problem = to && checkAddress(to, holding.network, networks);
      if (problem)
        context.addIssue({ code: 'custom', path: ['to'], message: problem });
      const fee = networks.find(({ id }) => id === holding.network)?.fee;
      const most = mostOf(holding, fee);
      if (isAmount(amount) && compare(amount, most) > 0)
        context.addIssue({
          code: 'custom',
          path: ['amount'],
          message: `${coins(most, holding.symbol)} is the most you can send`,
        });
    });

export interface Start {
  to?: string;
  amount?: string;
  symbol?: string;
}

/** The payment being written, and the slip that says what it will do. */
export function useSend({ to = '', amount = '', symbol }: Start = {}) {
  const { account, holdings, networks, people, wallet } = usePurse();
  const schema = useMemo(
    () => schemaFor(holdings, networks),
    [holdings, networks]
  );
  const first =
    holdings.find(each => each.symbol === symbol) ??
    holdings.find(each => each.network === networkOf(to)) ??
    holdings[0];
  const form = useForm({
    schema,
    mode: 'onTouched',
    defaultValues: { to, coin: first ? coinKey(first) : '', amount, note: '' },
  });
  const values = useWatch({ control: form.control }) as z.input<typeof schema>;
  const holding = holdings.find(each => coinKey(each) === values.coin);
  const typed = values.to.trim();

  // The address and the amount are right or wrong for a coin, so another coin
  // has them read again.
  const coinRef = useRef(values.coin);
  useEffect(() => {
    if (coinRef.current === values.coin) return;
    coinRef.current = values.coin;
    const filled = (['to', 'amount'] as const).filter(name =>
      form.getValues(name)
    );
    if (filled.length) void form.trigger(filled);
  }, [form, values.coin]);

  const parsed = schema.safeParse(values);
  const order: Order | undefined =
    parsed.success && holding
      ? {
          account: account.id,
          network: holding.network,
          symbol: holding.symbol,
          to: parsed.data.to,
          amount: parsed.data.amount,
          note: parsed.data.note,
        }
      : undefined;
  // What the slip depends on: the order, and what is there to pay it with.
  const key = order && JSON.stringify([order, holding?.amount]);
  const orderKey = order && JSON.stringify(order);

  const [worked, setWorked] = useState<{
    key?: string;
    slip?: Slip;
    problem?: string;
  }>({});
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!key) return;
    let isOld = false;
    const timer = setTimeout(async () => {
      let next: typeof worked;
      try {
        next = { key, slip: await wallet.prepare(JSON.parse(key)[0]) };
      } catch (error) {
        next = { key, problem: (error as Error).message };
      }
      if (!isOld) setWorked(next);
    }, PAUSE);
    return () => {
      isOld = true;
      clearTimeout(timer);
    };
  }, [key, tries, wallet]);

  const person = people.find(each => each.address === typed);
  const nearly = nearCopyOf(typed, people);
  const checks: Check[] = [
    ...(nearly
      ? [
          {
            ok: false,
            words: `Nearly the same as ${nearly.name}’s address, but not it.`,
          },
        ]
      : []),
    ...(worked.slip?.checks ?? []),
  ];
  return {
    form,
    holding,
    person,
    /** The saved person this address is a near copy of. */
    nearly,
    typed,
    /** The order as one text, once it is whole and there is a slip to read, or one on its way. */
    orderKey,
    /** The slip is for what the form had before. */
    isWaiting: key !== worked.key,
    slip: key ? worked.slip : undefined,
    checks,
    /** Why the slip couldn't be worked out. */
    problem: key === worked.key ? worked.problem : undefined,
    /** Works it out again. */
    retry: () => {
      setWorked({});
      setTries(count => count + 1);
    },
  };
}

export type Sending = ReturnType<typeof useSend>;

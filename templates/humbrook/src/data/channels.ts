// What a visitor's own channel is made of.
import type { TeamChannel } from '../blocks/scripted-team';
import { BOARD } from './board';

/** The icons a channel can have, and what each one shows. */
export const CHANNEL_MARKS = [
  { icon: 'tent', label: 'Tent' },
  { icon: 'bicycle', label: 'Bicycle' },
  { icon: 'store', label: 'Shop front' },
  { icon: 'box', label: 'Box' },
  { icon: 'camera', label: 'Camera' },
  { icon: 'wrench', label: 'Wrench' },
  { icon: 'leaf', label: 'Leaf' },
  { icon: 'flag', label: 'Flag' },
] as const;

export type ChannelIcon = (typeof CHANNEL_MARKS)[number]['icon'];

const same = (a: string, b: string) =>
  a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

/** Whether a channel goes by that name already. */
export const isNameTaken = (name: string, channels: readonly TeamChannel[]) =>
  channels.some(channel => same(channel.name, name));

/**
 * An address for a channel, from its name: "Autumn show" is `autumn-show`.
 * It's never one that's taken, the noticeboard's included, nor one that reads
 * as a direct message's.
 */
export function channelIdFor(name: string, channels: readonly TeamChannel[]) {
  const words = name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  // `dm` too, which a number after it would make one, and `constructor`,
  // which a plain object answers to whether or not it holds one.
  const isOurs = !words || /^dm(-|$)/.test(words) || words in {};
  const wanted = [...(isOurs ? ['channel'] : []), words]
    .filter(Boolean)
    .join('-');
  const taken = new Set([BOARD, ...channels.map(({ id }) => id)]);
  let id = wanted;
  for (let next = 2; taken.has(id); next += 1) id = `${wanted}-${next}`;
  return id;
}

/** The addresses in what was typed, each once, whatever stands between them. */
export const addressesIn = (typed: string) => [
  ...new Set(
    typed
      .toLowerCase()
      .split(/[\s,;]+/)
      .filter(Boolean)
  ),
];

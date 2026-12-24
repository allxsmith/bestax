// What each coin's own page says about it. All of it is made up: the coins,
// the places and the days. What a coin is worth together in coins.ts is its
// price times `circulating`, so a change to one means a change to the other.
import type { Coin } from './coins';

export interface Story {
  /** One line under the coin's name. */
  tagline: string;
  /** The coin's tale, a paragraph each. */
  tale: string[];
  /** The day the tale says it was listed here. */
  listed: string;
  /** What makes new coins, in the tale. */
  minted: string;
  /** The coins there are, and the most there can be, as the page writes them. */
  circulating: string;
  most: string;
}

const STORIES: Record<string, Story> = {
  BMTH: {
    tagline: 'An invented coin for keeping lamps lit.',
    tale: [
      'In the tale we made up for it, lamp keepers in a windy town pay each other in Brightmoth for a fresh wick or a charged battery. Every lamp lit by dusk mints a little more, up to 800 million.',
    ],
    listed: 'Mar 4, 2024',
    minted: 'Lamps lit at dusk',
    circulating: '528M',
    most: '800M',
  },
  FNNL: {
    tagline: 'An invented coin that grows once a year.',
    tale: [
      'In the tale we made up for it, a hillside of gardeners trades Fennelcoin for seed and an afternoon of weeding. New coins come only at harvest, so there are never many about.',
    ],
    listed: 'Jan 15, 2024',
    minted: 'One harvest a year',
    circulating: '14.5M',
    most: '21.5M',
  },
  SRRL: {
    tagline: 'An invented coin for things left at the gate.',
    tale: [
      'In the tale we made up for it, a village leaves spare eggs, jam and firewood by the road, and Sorrel goes in the jar beside them. A jar emptied each week mints the next week’s coins.',
    ],
    listed: 'Jun 10, 2024',
    minted: 'Jars emptied each week',
    circulating: '1.41B',
    most: '3B',
  },
  MPTL: {
    tagline: 'An invented coin that only moves at night.',
    tale: [
      'In the tale we made up for it, night gardeners open their gates after dark, and Moonpetal buys an hour among the flowers. A few new coins appear with each full moon.',
    ],
    listed: 'Sep 18, 2024',
    minted: 'Each full moon',
    circulating: '80.2M',
    most: '120M',
  },
  PDLS: {
    tagline: 'An invented coin for rainy days.',
    tale: [
      'In the tale we made up for it, children on a wet street skip stones for Puddlestone, and the best throw of the day keeps the lot. It takes a rainy day to make more.',
    ],
    listed: 'Feb 3, 2025',
    minted: 'Days it rains',
    circulating: '5.52B',
    most: '10B',
  },
  SLLT: {
    tagline: 'An invented coin from a shore that glows.',
    tale: [
      'In the tale we made up for it, a fishing harbor lights its boats with jars of glowing salt, and Saltlight pays for a refill. New coins wash up with the highest tide of the month.',
    ],
    listed: 'May 12, 2025',
    minted: 'The month’s highest tide',
    circulating: '1.7B',
    most: '2.5B',
  },
};

export const storyOf = ({ symbol }: Coin): Story => STORIES[symbol];

import { BUDGET, CAMPAIGNS, LEFT, OCTOBER, WEEKS } from './season';

/** A day of one of a campaign's pieces. */
export interface Entry {
  campaign: string;
  piece: number;
  day: number;
  week: number;
  spend: number;
  visits: number;
  /** Visits that went on to look at dates. */
  looked: number;
  booked: number;
}

/**
 * The same number for the same seed, from 0 to 1, so every visit sees one
 * season. Its mixing step is the one in Mulberry32, by Tommy Ettinger (2017),
 * dedicated to the public domain under
 * CC0 1.0: https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
 */
function chance(seed: number) {
  let value = (seed * 2654435761 + 0x6d2b79f5) >>> 0;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

/** Splits a total by weight into whole parts that add up to it. */
function split(total: number, weights: number[]) {
  const all = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  const exact = weights.map(weight => (weight / all) * total);
  const parts = exact.map(Math.floor);
  let rest = Math.round(total) - parts.reduce((sum, part) => sum + part, 0);
  const byRemainder = exact
    .map((value, index) => ({ index, left: value - parts[index]! }))
    .sort((a, b) => b.left - a.left);
  for (const { index } of byRemainder)
    if (rest > 0 && weights[index]! > 0) {
      parts[index]! += 1;
      rest -= 1;
    }
  return parts;
}

/** How a week's money and visits spread over its days, from Monday. */
const WEEK = [0.9, 0.85, 0.9, 1.1, 1.3, 1.05, 0.95];
/** Postcards are paid for as they're printed. */
const PRINTED = [3, 1, 0, 0, 0, 0, 0];

/**
 * The season, a row a day for each piece that ran. It's made up from how each
 * campaign answers to money: put your own numbers here, in the same shape, and
 * the pages work the rest out.
 */
function readLedger(): Entry[] {
  const entries: Entry[] = [];
  CAMPAIGNS.forEach((campaign, at) => {
    for (let week = 0; week < WEEKS; week += 1) {
      const spend = Math.round(
        campaign.spend(week) * (0.94 + 0.12 * chance(at * 101 + week))
      );
      if (!spend) continue;
      const booked = Math.round(
        campaign.most *
          campaign.pull(week) *
          (spend / (spend + campaign.half)) *
          (0.92 + 0.16 * chance(at * 57 + week + 900))
      );
      const weights = campaign.pieces.map((piece, index) =>
        week >= piece.from && week <= piece.to
          ? piece.weight * (0.85 + 0.3 * chance(at * 31 + index * 7 + week))
          : 0
      );
      const spends = split(spend, weights);
      const bookings = split(
        booked,
        weights.map(
          (weight, index) => weight * (0.7 + 0.6 * chance(at * 13 + index * 77))
        )
      );
      campaign.pieces.forEach((_, index) => {
        if (!weights[index]) return;
        const money = spends[index]!;
        const won = bookings[index]!;
        const spendDays = split(
          money,
          campaign.id === 'come-back-soon' ? PRINTED : WEEK
        );
        const bookedDays = split(
          won,
          WEEK.map(
            (weight, day) =>
              weight * (0.5 + chance(at * 7 + index * 3 + week * 17 + day * 41))
          )
        );
        const visitDays = split(
          Math.round(
            won * (17 + 8 * chance(at + index * 9 + week)) + money * 0.12
          ),
          WEEK
        );
        const lookedDays = split(
          Math.round(won * (3.4 + 1.6 * chance(at * 3 + index + week * 5))),
          WEEK
        );
        for (let day = 0; day < 7; day += 1) {
          const looked = Math.max(lookedDays[day]!, bookedDays[day]!);
          entries.push({
            campaign: campaign.id,
            piece: index,
            day: week * 7 + day,
            week,
            spend: spendDays[day]!,
            visits: Math.max(visitDays[day]!, looked),
            looked,
            booked: bookedDays[day]!,
          });
        }
      });
    }
  });

  // October's spend and what's left of it come to the budget exactly: the
  // search ads, which are billed by the click, take up the difference.
  const spent = entries
    .filter(entry => entry.day >= OCTOBER)
    .reduce((sum, entry) => sum + entry.spend, 0);
  const gap = BUDGET - LEFT - spent;
  const billed = entries.filter(
    entry => entry.campaign === 'first-frost' && entry.day >= OCTOBER
  );
  split(
    Math.abs(gap),
    billed.map(entry => entry.spend)
  ).forEach((part, index) => {
    billed[index]!.spend += Math.sign(gap) * part;
  });
  return entries;
}

export const LEDGER = readLedger();

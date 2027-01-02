// The figures on the Numbers page, each counted from the people and the dates.
import { addDays, daysFrom, shortMonth, TODAY } from './days';
import { FILLED, FORMER } from './opening';
import { hasStarted, personOf, waiting, waitOf } from './rules';
import type { Office, Source } from './types';

/** How long each of the last chairs was empty, until somebody started. */
export const fillsOf = (office: Office) =>
  FILLED.map(({ job, free, who }) => {
    const { joined } = personOf(office, who)!;
    return {
      name: `${job}, ${shortMonth(joined)}`,
      days: daysFrom(free, joined),
    };
  });
export const averageDays = (office: Office) => {
  const fills = fillsOf(office);
  return Math.round(
    fills.reduce((sum, { days }) => sum + days, 0) / fills.length
  );
};

/** The first day of each of the last twelve months, this one last. */
const MONTHS = Array.from({ length: 12 }, (_, at) => {
  const month = Number(TODAY.slice(5, 7)) - 12 + at;
  return new Date(Date.UTC(Number(TODAY.slice(0, 4)), month, 1))
    .toISOString()
    .slice(0, 10);
});

/** How many there were at the end of each month, or today. */
export function headsOf({ people }: Office) {
  const all = [
    ...people.map(({ joined }) => ({ joined, left: undefined })),
    ...FORMER,
  ];
  const ends = MONTHS.map((_, at) =>
    at === MONTHS.length - 1 ? TODAY : addDays(MONTHS[at + 1]!, -1)
  );
  return ends.map((end, at) => ({
    month: shortMonth(MONTHS[at]!),
    people: all.filter(
      ({ joined, left }) => joined <= end && (!left || left > end)
    ).length,
  }));
}
/** Who joined and who left since the first of those months began. */
export function cameAndWent(office: Office) {
  const from = MONTHS[0]!;
  const recent = addDays(TODAY, -92);
  const started = office.people.filter(hasStarted);
  return {
    joined: [...started, ...FORMER].filter(({ joined }) => joined > from)
      .length,
    left: FORMER.length,
    leftLately: FORMER.filter(({ left }) => left >= recent).length,
  };
}

export const SOURCES: Record<Source, string> = {
  site: 'Our website',
  window: 'Shop window',
  college: 'Baking college',
  known: 'Someone here knows them',
};
export function heardOf({ applicants }: Office) {
  const many = (source: Source) =>
    applicants.filter(({ from }) => from === source).length;
  return (Object.keys(SOURCES) as Source[])
    .map(source => ({ name: SOURCES[source], many: many(source) }))
    .filter(each => each.many)
    .sort((one, other) => other.many - one.many);
}

export const waitsOf = (office: Office) =>
  waiting(office).map(each => ({ id: each.id, days: waitOf(each)! }));

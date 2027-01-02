/** What the pages work out from a release and the company's checks. */
import {
  NOW,
  low,
  md,
  s,
  service,
  words,
  type ServiceId,
} from '../blocks/skelderby-world';
import type { Asked, Check, Release, Stamp, Waiver } from './store';

export const stampOf = (release: Release, check: string) =>
  release.stamps.find(stamp => stamp.check === check);

/** A check by its id, or a plain stand-in for one that's no longer asked for. */
export const checkOf = (checks: Check[], id: string): Check =>
  checks.find(check => check.id === id) ?? {
    id,
    name: id,
    short: id,
    stamp: id.toUpperCase(),
    asks: '',
  };

export const missing = (checks: Check[], release: Release) =>
  checks.filter(check => !stampOf(release, check.id));

export const failed = (release: Release) =>
  release.stamps.filter(stamp => stamp.hasFailed);

export const waived = (release: Release) =>
  release.stamps.filter(
    (stamp): stamp is Stamp & { waiver: Waiver } => !!stamp.waiver
  );

/** Who was asked to fill a box that's empty. */
export const askedFor = (release: Release, check: string): Asked | undefined =>
  release.asked.find(one => one.check === check);

export type State = 'short' | 'cleared' | 'left' | 'turned back';

/** A waived box counts as filled. One that didn't pass turns the release back. */
export function stateOf(checks: Check[], release: Release): State {
  if (release.left) return 'left';
  if (failed(release).length > 0) return 'turned back';
  return missing(checks, release).length > 0 ? 'short' : 'cleared';
}

/** The one that's on its way, or the last one there was. */
export const nextOf = (
  checks: Check[],
  releases: Release[]
): Release | undefined =>
  releases.find(one => ['short', 'cleared'].includes(stateOf(checks, one))) ??
  releases[0];

/** `Booking site 4.18`. */
export const nameOf = (one: { service: ServiceId; version: string }) =>
  `${service(one.service).name} ${one.version}`;

/** `the booking site’s`. */
function whose(id: ServiceId) {
  const name = service(id).name.toLowerCase();
  return `the ${name}${name.endsWith('s') ? '’' : '’s'}`;
}

/** `2:00 PM`. */
export function clock(time: Date) {
  const hours = time.getUTCHours();
  return `${hours % 12 || 12}:${String(time.getUTCMinutes()).padStart(2, '0')}\u00a0${hours < 12 ? 'AM' : 'PM'}`;
}

/** `Apr 12, 8:40 AM`. */
export const moment = (time: Date) =>
  `${md(time).replace(' ', '\u00a0')}, ${clock(time)}`;

/** `One stamp short of leaving`. */
export function headline(checks: Check[], release: Release) {
  const state = stateOf(checks, release);
  if (state === 'left') return `${nameOf(release)} has left`;
  if (state === 'turned back') return `${nameOf(release)} was turned back`;
  if (state === 'cleared') return 'Cleared to leave';
  const count = missing(checks, release).length;
  return `${words(count)} ${s(count, 'stamp')} short of leaving`;
}

/** The sentence under it. */
export function leadOf(checks: Check[], release: Release) {
  const all = checks.length;
  const waivers = waived(release).length;
  const travels = waivers
    ? ` ${waivers === 1 ? 'One of them was' : `${words(waivers)} of them were`} waived, and the ${s(waivers, 'reason travels', 'reasons travel')} with the release.`
    : '';
  const state = stateOf(checks, release);
  if (state === 'left')
    return `${release.sentBy} sent it ${moment(release.left!)}.${travels ? ` ${travels.trim().replace(' of them', ` of its ${low(all)} boxes`)}` : ''}`;
  if (state === 'turned back')
    return `${failed(release)
      .map(stamp => stamp.says)
      .join('. ')}. It can’t go like this.`;
  if (state === 'cleared')
    return `All ${low(all)} boxes are filled.${travels} It’s wanted ${daysTo(release.wanted, NOW) === 0 ? `at ${clock(release.wanted)}` : moment(release.wanted)}, and it goes when somebody sends it.`;
  const short = missing(checks, release).length;
  const owner = whose(release.service);
  return `${owner[0]!.toUpperCase()}${owner.slice(1)} next release has ${short === all ? 'none' : low(all - short)} of its ${low(all)} boxes filled. It can’t go until the last ${short === 1 ? 'one is' : `${low(short)} are`}.`;
}

/** `Way back waived, then done Apr 7`. */
const waiverNote = (checks: Check[], { check, waiver }: Stamp) => {
  const name = checkOf(checks, check).short;
  const after = waiver?.settled
    ? `, then done ${md(waiver.settled).replace(' ', '\u00a0')}`
    : '';
  return `${name} waived${after}`;
};

/** How a release went, in a few words. */
export function noteOf(checks: Check[], release: Release) {
  const waivers = waived(release).map(stamp => waiverNote(checks, stamp));
  const short = missing(checks, release).length;
  const first = [
    ...failed(release).map(stamp => `Turned back. ${stamp.says}`),
    ...(short ? [`${words(short)} ${s(short, 'stamp')} short`] : []),
  ];
  return [...first, ...waivers].join('. ') || `All ${low(checks.length)}`;
}

export interface OpenWaiver {
  release: Release;
  stamp: Stamp & { waiver: Waiver };
}

/** The waivers that haven't ended, anywhere, the soonest to end first. */
export const openWaivers = (releases: Release[], now: Date): OpenWaiver[] =>
  releases
    .flatMap(release => waived(release).map(stamp => ({ release, stamp })))
    .filter(
      ({ stamp: { waiver } }) =>
        !waiver.settled && daysTo(waiver.ends, now) >= 0
    )
    .sort(
      (one, other) =>
        one.stamp.waiver.ends.getTime() - other.stamp.waiver.ends.getTime()
    );

const DAY = 24 * 60 * 60 * 1000;

export const daysTo = (end: Date, now: Date) =>
  Math.floor(end.getTime() / DAY) - Math.floor(now.getTime() / DAY);

/** `today`, `tomorrow`, or `in 7 days`. */
export function until(days: number) {
  if (days <= 0) return 'today';
  return days === 1 ? 'tomorrow' : `in ${days} days`;
}

/** A cell for a spreadsheet: quoted, and never read as a formula. */
const cell = (text: string) =>
  `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""').replaceAll('\u00a0', ' ')}"`;

/** The evidence as a spreadsheet, a line for each check. */
export function toCsv(checks: Check[], release: Release) {
  const rows = checks.map((check, place) => {
    const stamp = stampOf(release, check.id);
    const waiver = stamp?.waiver;
    return [
      String(place + 1),
      check.name,
      !stamp
        ? 'No stamp yet'
        : waiver
          ? 'Waived'
          : stamp.hasFailed
            ? 'Turned back'
            : 'Stamped',
      stamp?.says ?? '',
      stamp?.by ?? '',
      stamp ? stamp.at.toISOString().slice(0, 16).replace('T', ' ') : '',
      stamp?.proof ?? '',
      waiver?.why ?? '',
      waiver?.asked ?? '',
      waiver ? waiver.ends.toISOString().slice(0, 10) : '',
    ];
  });
  return [
    [
      'Number',
      'Check',
      'State',
      'What it says',
      'By',
      'When (UTC)',
      'Proof',
      'Why it was waived',
      'Who asked',
      'Waiver ends',
    ],
    ...rows,
  ]
    .map(row => row.map(cell).join(','))
    .join('\r\n');
}

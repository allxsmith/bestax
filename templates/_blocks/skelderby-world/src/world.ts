/**
 * Skelderby Ferries, the made-up company the security dashboards share: its
 * teams, services, packages and open findings, at one fixed moment. Nothing
 * here is real, and a dashboard keeps no copy, so a finding in one of them is
 * the same finding in every other.
 *
 * A finding's id looks like F-124 on purpose, so nobody takes one for a public
 * advisory, and every host ends in `.example`. Work totals, dates and
 * sentences out from these lists, never type one in beside them.
 */

export const COMPANY = {
  name: 'Skelderby Ferries',
  short: 'Skelderby',
  host: 'skelderby.example',
  what: 'Six boats, four harbors and the apps that sell the tickets',
};

/** The moment every dashboard opens at: Monday, April 12, 2027, 09:00. */
export const NOW = new Date(Date.UTC(2027, 3, 12, 9, 0));

/** The person signed in, who is the same one in every template. */
export const ME = { name: 'Casey Miller', initials: 'CM' };

export type TeamId = 'booking' | 'payments' | 'ports' | 'platform' | 'crew';

export interface Team {
  id: TeamId;
  name: string;
  lead: string;
  /** What the whole team can give to fixes in a week, never one person's. */
  hours: number;
  about: string;
}

export const TEAMS: Team[] = [
  {
    id: 'booking',
    name: 'Booking',
    lead: 'Marguerite Vosper',
    hours: 10,
    about: 'The site people buy tickets on, and their accounts',
  },
  {
    id: 'payments',
    name: 'Payments',
    lead: 'Idrissa Fenwright',
    hours: 10,
    about: 'Fares, cards and refunds',
  },
  {
    id: 'ports',
    name: 'Ports',
    lead: 'Solveig Tarn',
    hours: 14,
    about: 'Gates, screens and where the boats are',
  },
  {
    id: 'platform',
    name: 'Platform',
    lead: 'Benedikt Rowe',
    hours: 16,
    about: 'Sign-in, builds, logs and storage',
  },
  {
    id: 'crew',
    name: 'Crew tools',
    lead: 'Anoushka Dray',
    hours: 8,
    about: 'Rotas, freight and the help desk',
  },
];

export type ServiceId =
  | 'site'
  | 'accounts'
  | 'timetable'
  | 'fares'
  | 'pay'
  | 'refunds'
  | 'gates'
  | 'screens'
  | 'boats'
  | 'signin'
  | 'builds'
  | 'logs'
  | 'store'
  | 'rota'
  | 'freight'
  | 'help';

export interface Service {
  id: ServiceId;
  name: string;
  team: TeamId;
  host: string;
  /** Who can reach it. */
  facing: 'public' | 'staff' | 'inside';
  holds: string;
}

export const SERVICES: Service[] = [
  {
    id: 'site',
    name: 'Booking site',
    team: 'booking',
    host: 'book.skelderby.example',
    facing: 'public',
    holds: 'Trips and passenger names',
  },
  {
    id: 'accounts',
    name: 'Accounts',
    team: 'booking',
    host: 'account.skelderby.example',
    facing: 'public',
    holds: 'Names, emails and past trips',
  },
  {
    id: 'timetable',
    name: 'Timetable',
    team: 'booking',
    host: 'times.skelderby.example',
    facing: 'public',
    holds: 'Sailing times',
  },
  {
    id: 'fares',
    name: 'Fares',
    team: 'payments',
    host: 'fares.skelderby.example',
    facing: 'inside',
    holds: 'Prices',
  },
  {
    id: 'pay',
    name: 'Payments',
    team: 'payments',
    host: 'pay.skelderby.example',
    facing: 'public',
    holds: 'Payment records, no card numbers',
  },
  {
    id: 'refunds',
    name: 'Refunds',
    team: 'payments',
    host: 'refunds.skelderby.example',
    facing: 'staff',
    holds: 'Refunds and reasons',
  },
  {
    id: 'gates',
    name: 'Boarding gates',
    team: 'ports',
    host: 'gates.skelderby.example',
    facing: 'inside',
    holds: 'Passes scanned today',
  },
  {
    id: 'screens',
    name: 'Port screens',
    team: 'ports',
    host: 'screens.skelderby.example',
    facing: 'staff',
    holds: 'What the screens say',
  },
  {
    id: 'boats',
    name: 'Boat tracker',
    team: 'ports',
    host: 'boats.skelderby.example',
    facing: 'public',
    holds: 'Where each boat is',
  },
  {
    id: 'signin',
    name: 'Staff sign-in',
    team: 'platform',
    host: 'staff.skelderby.example',
    facing: 'public',
    holds: 'Staff logins',
  },
  {
    id: 'builds',
    name: 'Build server',
    team: 'platform',
    host: 'builds.skelderby.example',
    facing: 'staff',
    holds: 'Code and the keys to ship it',
  },
  {
    id: 'logs',
    name: 'Log store',
    team: 'platform',
    host: 'logs.skelderby.example',
    facing: 'inside',
    holds: 'What every service did',
  },
  {
    id: 'store',
    name: 'Data store',
    team: 'platform',
    host: 'store.skelderby.example',
    facing: 'inside',
    holds: 'Bookings, accounts and backups',
  },
  {
    id: 'rota',
    name: 'Crew rota',
    team: 'crew',
    host: 'rota.skelderby.example',
    facing: 'staff',
    holds: 'Who sails when',
  },
  {
    id: 'freight',
    name: 'Freight desk',
    team: 'crew',
    host: 'freight.skelderby.example',
    facing: 'staff',
    holds: 'Cargo lists and customers',
  },
  {
    id: 'help',
    name: 'Help desk',
    team: 'crew',
    host: 'help.skelderby.example',
    facing: 'public',
    holds: 'Messages and attachments',
  },
];

export type Severity = 'Urgent' | 'High' | 'Medium' | 'Low';

export const SEVERITIES: Severity[] = ['Urgent', 'High', 'Medium', 'Low'];

/** The company's own promise, in days from found to fixed. */
export const PROMISE: Record<Severity, number> = {
  Urgent: 14,
  High: 30,
  Medium: 60,
  Low: 90,
};

/** Which kind of check turned a finding up. */
export type Source = 'package' | 'scan' | 'exposed' | 'key' | 'log';

export const SOURCE: Record<Source, string> = {
  package: 'A package',
  scan: 'A web scan',
  exposed: 'An open door',
  key: 'A key',
  log: 'A log',
};

export interface Pkg {
  name: string;
  /** The version in use. */
  has: string;
  /** The first version with the fault mended. */
  fixed: string;
}

/** Invented, and none of the names was on npm on January 1, 2027. */
export const PACKAGES: Pkg[] = [
  { name: 'kelpform', has: '4.1.2', fixed: '4.1.7' },
  { name: 'gullmark', has: '2.0.9', fixed: '3.0.1' },
  { name: 'tidewire', has: '6.3.0', fixed: '6.3.4' },
  { name: 'skiffdb', has: '1.8.5', fixed: '1.9.0' },
  { name: 'shoalcache', has: '5.0.1', fixed: '5.2.0' },
  { name: 'mastlight', has: '3.4.4', fixed: '3.4.6' },
  { name: 'ropewalk', has: '0.9.3', fixed: '1.0.0' },
  { name: 'anchorxml', has: '2.2.0', fixed: '2.2.3' },
];

export interface Finding {
  id: string;
  title: string;
  service: ServiceId;
  severity: Severity;
  source: Source;
  /** The day it was found, as `2027-04-06`. */
  found: string;
  /** The team's guess at what the fix takes. */
  hours: number;
  wrong: string;
  touches: string;
  fix: string;
  /** How anyone can tell the fix worked. */
  done: string;
  /** The package behind it, where there is one. */
  pkg?: string;
}

export const FINDINGS: Finding[] = [
  {
    id: 'F-124',
    title: 'A booking opens for the wrong person',
    service: 'accounts',
    severity: 'Urgent',
    source: 'scan',
    found: '2027-04-06',
    hours: 14,
    wrong:
      'The trip page shows a booking without checking that it belongs to the person signed in.',
    touches: 'Names, trips and phone numbers of anyone who booked',
    fix: 'Check the owner of the booking on the server, on every trip page.',
    done: 'A second account gets “not found” for a trip it doesn’t own.',
  },
  {
    id: 'F-118',
    title: 'Old kelpform can tie up the site',
    service: 'site',
    severity: 'High',
    source: 'package',
    found: '2027-03-24',
    hours: 9,
    wrong:
      'This version takes far too long over some long entries, and the page stops answering.',
    touches: 'The booking form, so ticket sales',
    fix: 'Move kelpform to 4.1.7.',
    done: 'The booking form’s tests pass on the new version.',
    pkg: 'kelpform',
  },
  {
    id: 'F-109',
    title: 'Notices can carry scripts',
    service: 'site',
    severity: 'Medium',
    source: 'package',
    found: '2027-03-02',
    hours: 7,
    wrong: 'gullmark 2 leaves scripts in the text it turns into a page.',
    touches: 'Sailing notices that staff write',
    fix: 'Move gullmark to 3.0.1 and fix the two places its output changed.',
    done: 'A notice with a script in it shows the script as words.',
    pkg: 'gullmark',
  },
  {
    id: 'F-131',
    title: 'No limit on password resets',
    service: 'accounts',
    severity: 'Medium',
    source: 'scan',
    found: '2027-03-15',
    hours: 8,
    wrong: 'Anyone can ask for a reset for the same address over and over.',
    touches: 'Customer inboxes, and the email bill',
    fix: 'Allow five an hour for each address.',
    done: 'The sixth request in an hour is turned away politely.',
  },
  {
    id: 'F-140',
    title: 'Timetable says too much about itself',
    service: 'timetable',
    severity: 'Low',
    source: 'scan',
    found: '2027-03-29',
    hours: 4,
    wrong: 'Its replies name the software behind it and the version.',
    touches: 'Nothing private. It makes looking for other faults easier',
    fix: 'Turn the two headers off.',
    done: 'Neither header is in a reply.',
  },
  {
    id: 'F-121',
    title: 'Refund key left in an old script',
    service: 'refunds',
    severity: 'Urgent',
    source: 'key',
    found: '2027-04-05',
    hours: 11,
    wrong:
      'A key that can send refunds sits in a script from 2024, where every developer can read it.',
    touches: 'Refunds, up to the daily limit',
    fix: 'Make a new key, move the two things that use this one, then turn it off.',
    done: 'The old key is off and refunds still go out.',
  },
  {
    id: 'F-127',
    title: 'tidewire follows links it shouldn’t',
    service: 'pay',
    severity: 'High',
    source: 'package',
    found: '2027-03-30',
    hours: 12,
    wrong:
      'This version follows a redirect to an inside address when it should stop.',
    touches: 'Payment notices, and what the payments service can reach',
    fix: 'Move tidewire to 6.3.4 and list the hosts it may call.',
    done: 'A redirect to an address off the list is refused.',
    pkg: 'tidewire',
  },
  {
    id: 'F-115',
    title: 'The browser can set its own fare',
    service: 'fares',
    severity: 'High',
    source: 'scan',
    found: '2027-03-22',
    hours: 15,
    wrong:
      'The fare sent by the page is used as it is, without being worked out again.',
    touches: 'What people pay',
    fix: 'Work out the fare on the server and ignore the one the page sends.',
    done: 'A changed fare is turned down before payment.',
  },
  {
    id: 'F-133',
    title: 'skiffdb logs whole records',
    service: 'fares',
    severity: 'Medium',
    source: 'package',
    found: '2027-03-16',
    hours: 8,
    wrong:
      'When a search fails, this version writes the whole record into the log.',
    touches: 'Names and fares, in logs more people can read',
    fix: 'Move skiffdb to 1.9.0 and clear the old lines.',
    done: 'A failed search logs an id and nothing else.',
    pkg: 'skiffdb',
  },
  {
    id: 'F-142',
    title: 'Refunds aren’t written down',
    service: 'refunds',
    severity: 'Medium',
    source: 'log',
    found: '2027-04-01',
    hours: 9,
    wrong: 'A refund goes out without a line in the log saying who sent it.',
    touches: 'Any later question about a refund',
    fix: 'Log who, how much and why, for each refund.',
    done: 'Yesterday’s refunds and the log agree.',
  },
  {
    id: 'F-119',
    title: 'Gate test server is open to all',
    service: 'gates',
    severity: 'High',
    source: 'exposed',
    found: '2027-03-25',
    hours: 6,
    wrong:
      'A copy of the gate software used for testing answers anyone on the internet.',
    touches: 'The gate network it shares',
    fix: 'Put it behind the staff network, or switch it off.',
    done: 'It can’t be reached from outside.',
  },
  {
    id: 'F-126',
    title: 'Port screens share one password',
    service: 'screens',
    severity: 'High',
    source: 'exposed',
    found: '2027-03-29',
    hours: 12,
    wrong:
      'All 31 screens take the same password, and it’s on a label in the harbor office.',
    touches: 'What every port screen says',
    fix: 'Give each screen its own, from the sign-in service.',
    done: 'The old password opens nothing.',
  },
  {
    id: 'F-135',
    title: 'Boat tracker’s old address still works',
    service: 'boats',
    severity: 'Medium',
    source: 'exposed',
    found: '2027-03-17',
    hours: 5,
    wrong:
      'The address it moved away from still answers, and nobody updates it.',
    touches: 'The boat tracker',
    fix: 'Point the old address at the new one.',
    done: 'The old address only redirects.',
  },
  {
    id: 'F-138',
    title: 'Passes are kept after boarding',
    service: 'gates',
    severity: 'Medium',
    source: 'package',
    found: '2027-03-20',
    hours: 10,
    wrong: 'shoalcache never clears a pass once it’s scanned.',
    touches: 'Names on old boarding passes',
    fix: 'Move shoalcache to 5.2.0 and clear passes each night.',
    done: 'Yesterday’s passes are gone by morning.',
    pkg: 'shoalcache',
  },
  {
    id: 'F-145',
    title: 'Screen editor never signs you out',
    service: 'screens',
    severity: 'Low',
    source: 'scan',
    found: '2027-04-08',
    hours: 4,
    wrong: 'It stays signed in all week on shared desks.',
    touches: 'What the screens say',
    fix: 'Sign out after an hour without use.',
    done: 'A desk left alone is signed out.',
  },
  {
    id: 'F-122',
    title: 'Sign-in accepts an expired pass',
    service: 'signin',
    severity: 'Urgent',
    source: 'package',
    found: '2027-04-07',
    hours: 12,
    wrong: 'This mastlight takes a staff sign-in that should have run out.',
    touches: 'Every staff tool',
    fix: 'Move mastlight to 3.4.6 and end every open session once.',
    done: 'An expired sign-in is sent back to the front page.',
    pkg: 'mastlight',
  },
  {
    id: 'F-116',
    title: 'Build server answers the internet',
    service: 'builds',
    severity: 'High',
    source: 'exposed',
    found: '2027-03-23',
    hours: 10,
    wrong: 'Its front page can be reached from outside the staff network.',
    touches: 'Code, and the keys that ship it',
    fix: 'Let only the staff network in.',
    done: 'It can’t be reached from outside.',
  },
  {
    id: 'F-129',
    title: 'Backup key has never been changed',
    service: 'store',
    severity: 'High',
    source: 'key',
    found: '2027-04-01',
    hours: 14,
    wrong:
      'The key that reads backups is four years old, and nine people have had it.',
    touches: 'Every backup',
    fix: 'Make a new key, move the nightly backup to it, then turn the old one off.',
    done: 'Last night’s backup opens with the new key only.',
  },
  {
    id: 'F-137',
    title: 'Builds print keys in their output',
    service: 'builds',
    severity: 'Medium',
    source: 'key',
    found: '2027-03-19',
    hours: 11,
    wrong: 'Two build steps write their settings out in full, keys included.',
    touches: 'Three keys, in output all staff can read',
    fix: 'Hide the values and change the three keys.',
    done: 'A search of new output finds none.',
  },
  {
    id: 'F-134',
    title: 'Door badge log stops without a word',
    service: 'logs',
    severity: 'Medium',
    source: 'log',
    found: '2027-03-17',
    hours: 8,
    wrong:
      'When the badge reader drops off the network, its log ends and nothing says so.',
    touches: 'Who went through the harbor office door',
    fix: 'Send an alert after 15 quiet minutes.',
    done: 'Unplugging the reader raises an alert.',
  },
  {
    id: 'F-144',
    title: 'Old ropewalk in the build tools',
    service: 'builds',
    severity: 'Low',
    source: 'package',
    found: '2027-04-06',
    hours: 6,
    wrong: 'This version unpacks files outside the folder it was given.',
    touches: 'The build server only',
    fix: 'Move ropewalk to 1.0.0.',
    done: 'Builds pass on the new version.',
    pkg: 'ropewalk',
  },
  {
    id: 'F-123',
    title: 'Freight desk has no second step',
    service: 'freight',
    severity: 'High',
    source: 'exposed',
    found: '2027-03-26',
    hours: 12,
    wrong: 'A password alone opens it, from anywhere.',
    touches: 'Cargo lists and freight customers',
    fix: 'Move it to the staff sign-in, which asks for a second step.',
    done: 'The old sign-in page is gone.',
  },
  {
    id: 'F-139',
    title: 'Attachments open for anyone with a link',
    service: 'help',
    severity: 'Medium',
    source: 'scan',
    found: '2027-03-12',
    hours: 9,
    wrong:
      'Files sent to the help desk have addresses that never stop working.',
    touches: 'Photos and letters from customers',
    fix: 'Ask for a sign-in, and let links run out after a day.',
    done: 'Yesterday’s link doesn’t open.',
  },
  {
    id: 'F-130',
    title: 'anchorxml opens files it’s pointed to',
    service: 'freight',
    severity: 'Medium',
    source: 'package',
    found: '2027-03-18',
    hours: 7,
    wrong:
      'This version reads other files on the server when a cargo list names them.',
    touches: 'Files on the freight server',
    fix: 'Move anchorxml to 2.2.3.',
    done: 'A cargo list that names a file is turned down.',
    pkg: 'anchorxml',
  },
  {
    id: 'F-143',
    title: 'Rota changes leave no trace',
    service: 'rota',
    severity: 'Low',
    source: 'log',
    found: '2027-04-02',
    hours: 4,
    wrong: 'Nobody can tell who moved a shift.',
    touches: 'Crew shifts',
    fix: 'Log who changed what.',
    done: 'A moved shift shows a name and a time.',
  },
];

/** A few words for each finding, for where its title won't fit. */
export const SHORT: Record<string, string> = {
  'F-124': 'Wrong person’s booking',
  'F-118': 'Slow kelpform',
  'F-109': 'Scripts in notices',
  'F-131': 'Endless resets',
  'F-140': 'Talkative headers',
  'F-121': 'Refund key in a script',
  'F-127': 'tidewire strays',
  'F-115': 'Browser sets the fare',
  'F-133': 'skiffdb logs too much',
  'F-142': 'Refunds not logged',
  'F-119': 'Open test server',
  'F-126': 'One screen password',
  'F-135': 'Old tracker address',
  'F-138': 'Passes kept',
  'F-145': 'Editor stays open',
  'F-122': 'Expired sign-ins',
  'F-116': 'Build server open',
  'F-129': 'Old backup key',
  'F-137': 'Keys in output',
  'F-134': 'Badge log stops',
  'F-144': 'Old ropewalk',
  'F-123': 'No second step',
  'F-139': 'Open attachments',
  'F-130': 'anchorxml reads files',
  'F-143': 'Untraced rota',
};

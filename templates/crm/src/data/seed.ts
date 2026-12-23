// Cairnway's invented team, clients, deals, contacts, tasks and calls, as the
// mock API starts with them. Every person and business is made up. Today is
// Wednesday, December 16, 2026. What a page says of a deal, its next step or
// how long it's been quiet, is worked out from these, so no two pages differ.

export const TODAY = '2026-12-16';

/** Who owns what. `me` is whoever is signed in. */
export type PersonId = 'me' | 'rafael' | 'mei' | 'sunil' | 'clara';

export type Tone =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

export const TEAM: Record<
  PersonId,
  { name: string; role: string; color: Tone }
> = {
  me: { name: 'You', role: 'Partner', color: 'primary' },
  rafael: { name: 'Rafael Lindahl', role: 'Principal', color: 'link' },
  mei: { name: 'Mei Tanaka-Ross', role: 'Senior consultant', color: 'info' },
  sunil: { name: 'Sunil Varga', role: 'Engagement manager', color: 'warning' },
  clara: { name: 'Clara Holt', role: 'Business development', color: 'success' },
};

export const STAGES = [
  'Lead',
  'Discovery',
  'Proposal',
  'Negotiating',
  'Signed',
] as const;
export type Stage = (typeof STAGES)[number];

/** Each stage's color, and how likely a deal at it is to sign. */
export const STAGE: Record<Stage, { color?: Tone; odds: number }> = {
  Lead: { odds: 0.1 },
  Discovery: { color: 'info', odds: 0.25 },
  Proposal: { color: 'link', odds: 0.5 },
  Negotiating: { color: 'warning', odds: 0.75 },
  Signed: { color: 'success', odds: 1 },
};

export const SERVICES = [
  'Strategy',
  'Operations',
  'Technology',
  'People',
] as const;
export type Service = (typeof SERVICES)[number];

/** What the firm aims to sign in a quarter. */
export const QUARTER_TARGET = 750_000;

export type Relationship = 'Client' | 'Prospect' | 'Lead';
export type Health = 'Strong' | 'Steady' | 'At risk' | 'New';
export type Kind = 'call' | 'email' | 'meeting' | 'note';

export interface Company {
  id: string;
  name: string;
  industry: string;
  city: string;
  billed: number;
  health: Health;
  owner: PersonId;
}

export interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  company: string;
  relationship: Relationship;
  owner: PersonId;
  /** What they are to the deal, "Decision maker". */
  part?: string;
  source: string;
  /** The day you last spoke, and how. Someone new has none. */
  last?: string;
  via: Kind;
}

export interface Deal {
  id: string;
  company: string;
  name: string;
  value: number;
  stage: Stage;
  lost?: boolean;
  owner: PersonId;
  service: Service;
  /** How the work came in, "Referral". */
  source?: string;
  /** When it should close, or closed. */
  close: string;
  created: string;
  /** When it came to its stage. */
  since: string;
}

export interface Task {
  id: string;
  title: string;
  kind: Kind | 'work';
  company: string;
  deal?: string;
  contact?: string;
  owner: PersonId;
  due: string;
  time?: string;
  done?: boolean;
}

export interface Activity {
  id: string;
  kind: Kind | 'move' | 'signed';
  company: string;
  deal?: string;
  contact?: string;
  who: PersonId;
  title: string;
  detail?: string;
  day: string;
  time?: string;
}

export interface Meeting {
  id: string;
  from: string;
  to: string;
  title: string;
  who: string;
  where: string;
  icon: string;
  state?: 'past' | 'next';
}

export interface Crm {
  companies: Company[];
  contacts: Contact[];
  deals: Deal[];
  tasks: Task[];
  activities: Activity[];
  meetings: Meeting[];
}

const company = (
  id: string,
  name: string,
  industry: string,
  city: string,
  billed: number,
  health: Health,
  owner: PersonId
): Company => ({ id, name, industry, city, billed, health, owner });

const COMPANIES: Company[] = [
  company(
    'quintrell',
    'Quintrell Freight',
    'Logistics',
    'Calderport',
    88_000,
    'Strong',
    'me'
  ),
  company(
    'marrowbank',
    'Marrowbank Foods',
    'Food',
    'Millrace',
    412_000,
    'Strong',
    'me'
  ),
  company(
    'wexcombe',
    'Wexcombe Water',
    'Utilities',
    'Harrowby',
    0,
    'New',
    'me'
  ),
  company(
    'hollin',
    'Hollin Medical Supply',
    'Healthcare',
    'Orrin Falls',
    64_000,
    'Steady',
    'rafael'
  ),
  company(
    'thornell',
    'Thornell Paper Co.',
    'Manufacturing',
    'Sallowmere',
    0,
    'Steady',
    'mei'
  ),
  company(
    'larchmere',
    'Larchmere Hotels',
    'Hospitality',
    'Orrin Falls',
    236_000,
    'At risk',
    'sunil'
  ),
  company(
    'halloran',
    'Halloran Dental Group',
    'Healthcare',
    'Harrowby',
    0,
    'Steady',
    'rafael'
  ),
  company(
    'hatchford',
    'Hatchford Glass',
    'Manufacturing',
    'Calderport',
    96_000,
    'Strong',
    'me'
  ),
  company(
    'sablepoint',
    'Sable Point Ferries',
    'Transport',
    'Calderport',
    0,
    'At risk',
    'clara'
  ),
  company(
    'brisk',
    'Brisk Courier Co.',
    'Logistics',
    'Millrace',
    54_000,
    'Steady',
    'sunil'
  ),
  company(
    'vantry',
    'Vantry Clinics',
    'Healthcare',
    'Sallowmere',
    0,
    'New',
    'mei'
  ),
  company(
    'cobbleway',
    'Cobbleway Retail',
    'Retail',
    'Harrowby',
    0,
    'New',
    'sunil'
  ),
  company(
    'orpheon',
    'Orpheon Theaters',
    'Hospitality',
    'Millrace',
    0,
    'New',
    'mei'
  ),
  company(
    'kestle',
    'Kestle Farms',
    'Food',
    'Sallowmere',
    28_000,
    'At risk',
    'rafael'
  ),
  company(
    'graywater',
    'Graywater Brewing',
    'Food',
    'Orrin Falls',
    0,
    'New',
    'clara'
  ),
  company(
    'ravel',
    'Ravel Optics',
    'Manufacturing',
    'Harrowby',
    132_000,
    'Strong',
    'rafael'
  ),
  company(
    'merriweather',
    'Merriweather Toys',
    'Retail',
    'Calderport',
    156_000,
    'Strong',
    'clara'
  ),
  company(
    'pellam',
    'Pellam Credit Union',
    'Finance',
    'Millrace',
    58_000,
    'Steady',
    'mei'
  ),
];

const contact = (
  id: string,
  name: string,
  email: string,
  role: string,
  company: string,
  relationship: Relationship,
  owner: PersonId,
  last: string,
  via: Kind,
  source: string,
  part?: string
) => ({
  id,
  name,
  email,
  role,
  company,
  relationship,
  owner,
  last,
  via,
  source,
  part,
});

const CONTACTS: Contact[] = [
  contact(
    'dominic-ashe',
    'Dominic Ashe',
    'dominic.ashe@quintrell.example',
    'COO',
    'quintrell',
    'Client',
    'me',
    '2026-12-16',
    'call',
    'Referral',
    'Decision maker'
  ),
  contact(
    'owen-pryce',
    'Owen Pryce',
    'owen.pryce@wexcombe.example',
    'Managing director',
    'wexcombe',
    'Prospect',
    'me',
    '2026-12-16',
    'email',
    'Conference',
    'Decision maker'
  ),
  contact(
    'greta-halsey',
    'Greta Halsey',
    'greta@cobbleway.example',
    'Operations director',
    'cobbleway',
    'Lead',
    'sunil',
    '2026-12-15',
    'email',
    'Website'
  ),
  contact(
    'priscilla-oyelaran',
    'Priscilla Oyelaran',
    'p.oyelaran@quintrell.example',
    'CFO',
    'quintrell',
    'Client',
    'me',
    '2026-12-15',
    'email',
    'Referral',
    'Signs off'
  ),
  contact(
    'margot-ellery',
    'Margot Ellery',
    'margot.ellery@marrowbank.example',
    'Head of operations',
    'marrowbank',
    'Client',
    'me',
    '2026-12-13',
    'meeting',
    'Past client',
    'Decision maker'
  ),
  contact(
    'beatriz-solano',
    'Beatriz Solano',
    'beatriz@halloran.example',
    'Practice manager',
    'halloran',
    'Prospect',
    'rafael',
    '2026-12-12',
    'call',
    'Referral',
    'Decision maker'
  ),
  contact(
    'kwame-asante',
    'Kwame Asante',
    'kwame.asante@hollin.example',
    'CEO',
    'hollin',
    'Client',
    'rafael',
    '2026-12-16',
    'call',
    'Past client',
    'Decision maker'
  ),
  contact(
    'arjun-mehta-cole',
    'Arjun Mehta-Cole',
    'arjun@vantry.example',
    'COO',
    'vantry',
    'Prospect',
    'mei',
    '2026-12-10',
    'email',
    'Conference'
  ),
  contact(
    'lena-strand',
    'Lena Strand',
    'lena.strand@thornell.example',
    'IT director',
    'thornell',
    'Prospect',
    'mei',
    '2026-12-09',
    'meeting',
    'Website',
    'Champion'
  ),
  contact(
    'tobias-renn',
    'Tobias Renn',
    'tobias.renn@quintrell.example',
    'Head of warehousing',
    'quintrell',
    'Client',
    'sunil',
    '2026-12-03',
    'meeting',
    'Referral',
    'Champion'
  ),
  contact(
    'saoirse-dunleavy',
    'Saoirse Dunleavy',
    'saoirse@larchmere.example',
    'VP of revenue',
    'larchmere',
    'Client',
    'sunil',
    '2026-11-30',
    'call',
    'Past client',
    'Decision maker'
  ),
  contact(
    'malcolm-reyes',
    'Malcolm Reyes',
    'malcolm@sablepoint.example',
    'CEO',
    'sablepoint',
    'Lead',
    'clara',
    '2026-11-25',
    'email',
    'Conference'
  ),
  contact(
    'yusuf-kaplan',
    'Yusuf Kaplan',
    'yusuf.kaplan@kestle.example',
    'Finance director',
    'kestle',
    'Client',
    'rafael',
    '2026-11-12',
    'email',
    'Past client'
  ),
  contact(
    'ines-whitcombe',
    'Ines Whitcombe',
    'ines@hatchford.example',
    'Plant director',
    'hatchford',
    'Client',
    'me',
    '2026-12-16',
    'meeting',
    'Referral',
    'Decision maker'
  ),
  contact(
    'rowan-castell',
    'Rowan Castell',
    'rowan.castell@hatchford.example',
    'Quality lead',
    'hatchford',
    'Client',
    'me',
    '2026-12-08',
    'email',
    'Referral'
  ),
  contact(
    'hugo-kline',
    'Hugo Kline',
    'hugo.kline@marrowbank.example',
    'Plant manager',
    'marrowbank',
    'Client',
    'me',
    '2026-12-07',
    'call',
    'Past client'
  ),
  contact(
    'selma-lindgaard',
    'Selma Lindgaard',
    'selma@wexcombe.example',
    'Head of customer care',
    'wexcombe',
    'Prospect',
    'me',
    '2026-12-11',
    'email',
    'Conference',
    'Champion'
  ),
  contact(
    'felix-moreau',
    'Felix Moreau',
    'felix@larchmere.example',
    'General manager',
    'larchmere',
    'Client',
    'sunil',
    '2026-11-28',
    'email',
    'Past client'
  ),
  contact(
    'gideon-barr',
    'Gideon Barr',
    'gideon.barr@thornell.example',
    'CFO',
    'thornell',
    'Prospect',
    'mei',
    '2026-12-04',
    'email',
    'Website',
    'Signs off'
  ),
  contact(
    'anneke-vos',
    'Anneke Vos',
    'anneke@brisk.example',
    'Head of pricing',
    'brisk',
    'Client',
    'sunil',
    '2026-12-14',
    'call',
    'Past client',
    'Decision maker'
  ),
  contact(
    'dashiell-ito',
    'Dashiell Ito',
    'dashiell@orpheon.example',
    'Box office director',
    'orpheon',
    'Lead',
    'mei',
    '2026-12-05',
    'email',
    'Website'
  ),
  contact(
    'petra-ostrow',
    'Petra Ostrow',
    'petra@graywater.example',
    'Founder',
    'graywater',
    'Lead',
    'clara',
    '2026-12-08',
    'meeting',
    'Conference'
  ),
  contact(
    'julian-farrow',
    'Julian Farrow',
    'julian.farrow@ravel.example',
    'Supply director',
    'ravel',
    'Client',
    'rafael',
    '2026-12-09',
    'meeting',
    'Referral',
    'Decision maker'
  ),
  contact(
    'nadia-crewe',
    'Nadia Crewe',
    'nadia@merriweather.example',
    'CEO',
    'merriweather',
    'Client',
    'clara',
    '2026-12-10',
    'call',
    'Referral',
    'Decision maker'
  ),
  contact(
    'theo-abara',
    'Theo Abara',
    'theo@merriweather.example',
    'Retail director',
    'merriweather',
    'Client',
    'clara',
    '2026-12-02',
    'email',
    'Referral'
  ),
  contact(
    'camille-ortega',
    'Camille Ortega',
    'camille@pellam.example',
    'Branch director',
    'pellam',
    'Client',
    'mei',
    '2026-12-07',
    'meeting',
    'Past client',
    'Decision maker'
  ),
].map((one, k) => ({ ...one, phone: `(555) 014-${2200 + k * 7}` }));

const deal = (
  id: string,
  company: string,
  name: string,
  value: number,
  stage: Stage,
  owner: PersonId,
  service: Service,
  close: string,
  created: string,
  since: string
): Deal => ({
  id,
  company,
  name,
  value,
  stage,
  owner,
  service,
  close,
  created,
  since,
});

const DEALS: Deal[] = [
  deal(
    'timetable-review',
    'sablepoint',
    'Timetable and fleet review',
    96_000,
    'Lead',
    'clara',
    'Strategy',
    '2027-02-26',
    '2026-11-18',
    '2026-11-18'
  ),
  deal(
    'store-audit',
    'cobbleway',
    'Store operations audit',
    72_000,
    'Lead',
    'sunil',
    'Operations',
    '2027-03-12',
    '2026-11-30',
    '2026-11-30'
  ),
  deal(
    'ticketing',
    'orpheon',
    'Ticketing system selection',
    58_000,
    'Lead',
    'mei',
    'Technology',
    '2027-03-31',
    '2026-11-20',
    '2026-11-20'
  ),
  deal(
    'cold-chain',
    'kestle',
    'Cold chain feasibility',
    44_000,
    'Lead',
    'rafael',
    'Operations',
    '2027-02-12',
    '2026-10-22',
    '2026-10-22'
  ),
  deal(
    'distribution',
    'graywater',
    'Distribution strategy',
    64_000,
    'Lead',
    'clara',
    'Strategy',
    '2027-03-05',
    '2026-11-24',
    '2026-11-24'
  ),
  deal(
    'warehouse-automation',
    'hollin',
    'Warehouse automation plan',
    148_000,
    'Discovery',
    'rafael',
    'Technology',
    '2027-01-29',
    '2026-10-30',
    '2026-11-19'
  ),
  deal(
    'customer-service',
    'wexcombe',
    'Customer service redesign',
    212_000,
    'Discovery',
    'me',
    'People',
    '2027-02-19',
    '2026-12-02',
    '2026-12-08'
  ),
  deal(
    'revenue-review',
    'larchmere',
    'Revenue management review',
    118_000,
    'Discovery',
    'sunil',
    'Strategy',
    '2027-01-22',
    '2026-10-14',
    '2026-11-05'
  ),
  deal(
    'patient-intake',
    'vantry',
    'Patient intake redesign',
    86_000,
    'Discovery',
    'mei',
    'Operations',
    '2027-02-05',
    '2026-11-12',
    '2026-12-01'
  ),
  deal(
    'cost-reduction',
    'marrowbank',
    'Cost reduction program',
    264_000,
    'Proposal',
    'me',
    'Operations',
    '2027-01-15',
    '2026-10-06',
    '2026-12-04'
  ),
  deal(
    'erp-selection',
    'thornell',
    'ERP selection',
    176_000,
    'Proposal',
    'mei',
    'Technology',
    '2027-01-26',
    '2026-10-19',
    '2026-12-16'
  ),
  deal(
    'growth-strategy',
    'halloran',
    'Growth strategy',
    92_000,
    'Proposal',
    'rafael',
    'Strategy',
    '2027-01-08',
    '2026-11-02',
    '2026-12-10'
  ),
  deal(
    'warehouse-network',
    'quintrell',
    'Warehouse network review',
    184_000,
    'Negotiating',
    'me',
    'Operations',
    '2026-12-23',
    '2026-11-05',
    '2026-12-07'
  ),
  deal(
    'last-mile',
    'brisk',
    'Last-mile pricing study',
    68_000,
    'Negotiating',
    'sunil',
    'Strategy',
    '2026-12-30',
    '2026-10-28',
    '2026-12-09'
  ),
  deal(
    'operations-playbook',
    'hatchford',
    'Operations playbook',
    96_000,
    'Signed',
    'me',
    'Operations',
    '2026-12-16',
    '2026-09-30',
    '2026-12-16'
  ),
  deal(
    'supply-risk',
    'ravel',
    'Supply risk review',
    132_000,
    'Signed',
    'rafael',
    'Strategy',
    '2026-12-09',
    '2026-09-22',
    '2026-12-09'
  ),
  deal(
    'retail-expansion',
    'merriweather',
    'Retail expansion plan',
    156_000,
    'Signed',
    'clara',
    'Strategy',
    '2026-12-02',
    '2026-09-15',
    '2026-12-02'
  ),
  deal(
    'branch-hiring',
    'pellam',
    'Branch hiring plan',
    58_000,
    'Signed',
    'mei',
    'People',
    '2026-11-20',
    '2026-09-08',
    '2026-11-20'
  ),
  deal(
    'route-planning',
    'brisk',
    'Route planning tools',
    54_000,
    'Signed',
    'sunil',
    'Technology',
    '2026-11-06',
    '2026-08-27',
    '2026-11-06'
  ),
  deal(
    'stockroom-design',
    'hollin',
    'Stockroom design',
    64_000,
    'Signed',
    'rafael',
    'Operations',
    '2026-10-23',
    '2026-08-19',
    '2026-10-23'
  ),
  deal(
    'plant-onboarding',
    'marrowbank',
    'Plant onboarding',
    52_000,
    'Signed',
    'me',
    'People',
    '2026-10-09',
    '2026-08-04',
    '2026-10-09'
  ),
];

const TASKS: Task[] = [
  {
    id: 't1',
    title: 'Call Saoirse Dunleavy about the revenue review',
    kind: 'call',
    company: 'larchmere',
    deal: 'revenue-review',
    contact: 'saoirse-dunleavy',
    owner: 'me',
    due: '2026-12-14',
  },
  {
    id: 't2',
    title: 'Talk through the SOW redlines with Dominic',
    kind: 'call',
    company: 'quintrell',
    deal: 'warehouse-network',
    contact: 'dominic-ashe',
    owner: 'me',
    due: '2026-12-16',
    time: '11:00 AM',
  },
  {
    id: 't3',
    title: 'Chase proposal v2 with Margot',
    kind: 'email',
    company: 'marrowbank',
    deal: 'cost-reduction',
    contact: 'margot-ellery',
    owner: 'me',
    due: '2026-12-16',
    time: '12:00 PM',
  },
  {
    id: 't4',
    title: 'Draft the stakeholder list for the kickoff',
    kind: 'work',
    company: 'wexcombe',
    deal: 'customer-service',
    contact: 'owen-pryce',
    owner: 'me',
    due: '2026-12-16',
    time: '1:30 PM',
  },
  {
    id: 't5',
    title: 'Review Mei’s ERP shortlist',
    kind: 'work',
    company: 'thornell',
    deal: 'erp-selection',
    owner: 'me',
    due: '2026-12-16',
    time: '10:00 AM',
    done: true,
  },
  {
    id: 't6',
    title: 'Send our case studies to Greta',
    kind: 'email',
    company: 'cobbleway',
    deal: 'store-audit',
    contact: 'greta-halsey',
    owner: 'sunil',
    due: '2026-12-16',
    time: '3:00 PM',
  },
  {
    id: 't7',
    title: 'Walk Beatriz through the proposal',
    kind: 'meeting',
    company: 'halloran',
    deal: 'growth-strategy',
    contact: 'beatriz-solano',
    owner: 'rafael',
    due: '2026-12-16',
    time: '4:30 PM',
  },
  {
    id: 't8',
    title: 'Run the discovery workshop',
    kind: 'meeting',
    company: 'hollin',
    deal: 'warehouse-automation',
    contact: 'kwame-asante',
    owner: 'rafael',
    due: '2026-12-17',
    time: '10:00 AM',
  },
  {
    id: 't9',
    title: 'Pricing call with Anneke',
    kind: 'call',
    company: 'brisk',
    deal: 'last-mile',
    contact: 'anneke-vos',
    owner: 'sunil',
    due: '2026-12-17',
    time: '2:00 PM',
  },
  {
    id: 't10',
    title: 'Send the redlined SOW back to legal',
    kind: 'email',
    company: 'quintrell',
    deal: 'warehouse-network',
    contact: 'dominic-ashe',
    owner: 'me',
    due: '2026-12-18',
  },
  {
    id: 't11',
    title: 'Intro call with Malcolm Reyes',
    kind: 'call',
    company: 'sablepoint',
    deal: 'timetable-review',
    contact: 'malcolm-reyes',
    owner: 'clara',
    due: '2026-12-18',
    time: '9:30 AM',
  },
  {
    id: 't12',
    title: 'Review call on the ERP shortlist',
    kind: 'meeting',
    company: 'thornell',
    deal: 'erp-selection',
    contact: 'lena-strand',
    owner: 'mei',
    due: '2026-12-21',
    time: '11:00 AM',
  },
  {
    id: 't13',
    title: 'Book the second site visit, Calderport depot',
    kind: 'work',
    company: 'quintrell',
    deal: 'warehouse-network',
    contact: 'tobias-renn',
    owner: 'me',
    due: '2027-01-06',
  },
  {
    id: 't14',
    title: 'Plan the playbook’s first week with Ines',
    kind: 'meeting',
    company: 'hatchford',
    deal: 'operations-playbook',
    contact: 'ines-whitcombe',
    owner: 'me',
    due: '2026-12-22',
  },
];

const ACTIVITIES: Activity[] = [
  {
    id: 'a1',
    kind: 'signed',
    company: 'hatchford',
    deal: 'operations-playbook',
    who: 'me',
    title: 'Signed the operations playbook',
    day: '2026-12-16',
    time: '10:20 AM',
  },
  {
    id: 'a2',
    kind: 'move',
    company: 'thornell',
    deal: 'erp-selection',
    who: 'mei',
    title: 'Moved ERP selection to Proposal',
    day: '2026-12-16',
    time: '10:05 AM',
  },
  {
    id: 'a3',
    kind: 'call',
    company: 'quintrell',
    deal: 'warehouse-network',
    contact: 'dominic-ashe',
    who: 'me',
    title: 'Called Dominic Ashe, 24 min',
    detail:
      'Legal wants a cap on change requests. Agreed 10% of fees, written into section 4. He wants the redlines back by Friday.',
    day: '2026-12-16',
    time: '9:40 AM',
  },
  {
    id: 'a4',
    kind: 'call',
    company: 'hollin',
    deal: 'warehouse-automation',
    contact: 'kwame-asante',
    who: 'rafael',
    title: 'Called Kwame Asante, 15 min',
    detail: 'Wants the workshop to include their night shift leads.',
    day: '2026-12-16',
    time: '9:10 AM',
  },
  {
    id: 'a5',
    kind: 'email',
    company: 'quintrell',
    deal: 'warehouse-network',
    contact: 'dominic-ashe',
    who: 'me',
    title: 'Dominic replied about proposal v2',
    detail:
      '“Priscilla has the numbers. Can we talk Wednesday about the change-request language?”',
    day: '2026-12-15',
    time: '8:05 AM',
  },
  {
    id: 'a6',
    kind: 'email',
    company: 'quintrell',
    deal: 'warehouse-network',
    contact: 'priscilla-oyelaran',
    who: 'me',
    title: 'Emailed proposal v2 and the draft SOW',
    detail: 'To Dominic Ashe and Priscilla Oyelaran, with 2 files.',
    day: '2026-12-14',
    time: '4:12 PM',
  },
  {
    id: 'a7',
    kind: 'meeting',
    company: 'marrowbank',
    deal: 'cost-reduction',
    contact: 'margot-ellery',
    who: 'me',
    title: 'Video call with Margot Ellery, 40 min',
    detail:
      'Keeping the plants open matters more to her than the last 2% of savings.',
    day: '2026-12-13',
  },
  {
    id: 'a8',
    kind: 'move',
    company: 'quintrell',
    deal: 'warehouse-network',
    who: 'me',
    title: 'Moved Warehouse network review to Negotiating',
    day: '2026-12-07',
  },
  {
    id: 'a9',
    kind: 'meeting',
    company: 'quintrell',
    deal: 'warehouse-network',
    contact: 'dominic-ashe',
    who: 'me',
    title: 'Site visit at the Calderport depot',
    detail: 'With Dominic Ashe, Tobias Renn and Sunil.',
    day: '2026-12-03',
  },
  {
    id: 'a10',
    kind: 'note',
    company: 'quintrell',
    deal: 'warehouse-network',
    contact: 'dominic-ashe',
    who: 'sunil',
    title: 'Left a note',
    detail:
      'Prefers a call before any email with numbers in it. Budget is approved for a first-quarter start.',
    day: '2026-11-28',
  },
  {
    id: 'a11',
    kind: 'call',
    company: 'larchmere',
    deal: 'revenue-review',
    contact: 'saoirse-dunleavy',
    who: 'sunil',
    title: 'Called Saoirse Dunleavy, 10 min',
    detail: 'Waiting on their year-end numbers before the next step.',
    day: '2026-11-30',
  },
];

const MEETINGS: Meeting[] = [
  {
    id: 'm1',
    from: '9:00 AM',
    to: '9:30 AM',
    title: 'Pipeline stand-up',
    who: 'The team',
    where: 'Office',
    icon: 'users',
    state: 'past',
  },
  {
    id: 'm2',
    from: '11:00 AM',
    to: '11:30 AM',
    title: 'Quintrell Freight: SOW redlines',
    who: 'Dominic Ashe, Priscilla Oyelaran',
    where: 'Video call',
    icon: 'video',
    state: 'next',
  },
  {
    id: 'm3',
    from: '2:00 PM',
    to: '3:00 PM',
    title: 'Wexcombe Water: kickoff planning',
    who: 'Owen Pryce',
    where: 'Harrowby office',
    icon: 'location-dot',
  },
  {
    id: 'm4',
    from: '4:30 PM',
    to: '5:00 PM',
    title: 'Halloran Dental: the proposal',
    who: 'Beatriz Solano, with Rafael',
    where: 'Video call',
    icon: 'video',
  },
];

export const makeCrm = (): Crm =>
  structuredClone({
    companies: COMPANIES,
    contacts: CONTACTS,
    // Each deal came in the way its company's first contact did.
    deals: DEALS.map(d => ({
      ...d,
      source: CONTACTS.find(c => c.company === d.company)?.source,
    })),
    tasks: TASKS,
    activities: ACTIVITIES,
    meetings: MEETINGS,
  });

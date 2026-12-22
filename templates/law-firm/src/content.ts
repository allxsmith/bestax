// Everything the site says. Whitcombe & Arden is an invented law firm in the
// invented city of Corran Bay: its attorneys, offices, fees, articles and
// every figure are made up for this template, and nothing here is legal
// advice.

export const FIRM = {
  name: 'Whitcombe & Arden',
  phone: '(555) 014-7720',
  phoneHref: 'tel:+15550147720',
  email: 'intake@walaw.example',
  city: 'Corran Bay',
  hours: 'Weekdays 8:30 AM to 5:30 PM, Thursdays until 7:00 PM',
};

export const NAV = [
  { label: 'Practice areas', to: '/practice-areas' },
  { label: 'Attorneys', to: '/attorneys' },
  { label: 'Insights', to: '/insights' },
  { label: 'Contact', to: '/contact' },
];

/** One way the firm charges for an area's work. */
export interface Fee {
  name: string;
  icon: string;
  price: string;
  unit: string;
  blurb: string;
  features: string[];
  /** The one most people choose, on the firm's navy. */
  isFeatured?: boolean;
}

export type AreaSlug =
  | 'estate-planning'
  | 'family'
  | 'real-estate'
  | 'employment'
  | 'business'
  | 'disputes';

export interface Area {
  slug: AreaSlug;
  icon: string;
  title: string;
  /** Its name where there's little room: a tag, a footer link. */
  short: string;
  text: string;
  group: 'people' | 'business';
  /** The line under its page's heading. */
  lead: string;
  overview: string[];
  helpsWith: string[];
  feesNote: string;
  fees: Fee[];
  related: AreaSlug[];
  /** Weeks from the first meeting to each stage, where the area has a usual run. */
  timing?: { stage: string; weeks: number }[];
}

export const AREAS: Area[] = [
  {
    slug: 'estate-planning',
    icon: 'file-signature',
    title: 'Estate planning and probate',
    short: 'Estate planning',
    text: 'Wills, trusts and powers of attorney, and a steady hand through probate when someone dies.',
    group: 'people',
    lead: 'Making sure the people you love are looked after, and helping them through the paperwork when the time comes.',
    overview: [
      'Our estate planning team has helped families across Corran Bay put their wishes in writing. We start with a conversation about who and what matters to you, then draft documents in plain words and walk you through every page before you sign.',
      'When someone dies, we guide their family through probate step by step, so nobody has to guess what comes next.',
    ],
    helpsWith: [
      'Wills',
      'Living trusts',
      'Powers of attorney',
      'Health care directives',
      'Probate and estate administration',
      'Guardians for children',
    ],
    feesNote:
      'Flat fees for planning, agreed before we start. Probate is billed by the hour against a written estimate.',
    fees: [
      {
        name: 'Will package',
        icon: 'file-signature',
        price: '$950',
        unit: 'flat fee, for one person',
        blurb: 'For most people starting out.',
        features: [
          'A will',
          'Financial power of attorney',
          'Health care directive',
          'One review meeting',
        ],
      },
      {
        name: 'Will and trust',
        icon: 'vault',
        price: '$2,400',
        unit: 'flat fee, for a couple',
        blurb: 'For families with a home or children.',
        features: [
          'Two wills and a living trust',
          'Powers of attorney for both',
          'Guardians named for children',
          'Help moving assets into the trust',
        ],
        isFeatured: true,
      },
      {
        name: 'Probate',
        icon: 'scroll',
        price: '$280',
        unit: 'an hour, estimate in writing',
        blurb: 'When someone has died.',
        features: [
          'A first meeting at no cost',
          'A written estimate',
          'Monthly statements',
          'A single attorney throughout',
        ],
      },
    ],
    related: ['family', 'real-estate'],
    timing: [
      { stage: 'First draft', weeks: 1 },
      { stage: 'Your changes', weeks: 2 },
      { stage: 'Will signed', weeks: 3 },
      { stage: 'Trust signed', weeks: 5 },
    ],
  },
  {
    slug: 'family',
    icon: 'people-roof',
    title: 'Family law',
    short: 'Family law',
    text: 'Separation, divorce, parenting plans and support, handled with care and without needless conflict.',
    group: 'people',
    lead: 'A calm voice in a hard season, for parents, partners and the people around them.',
    overview: [
      'Most families who come to us want the same thing: to settle matters fairly and get on with life. We begin by listening, then set out the choices in plain words, with what each is likely to cost.',
      'We talk before we write letters, and we write letters before we go to court. When a hearing can’t be avoided, the attorney you met on the first day is the one beside you.',
    ],
    helpsWith: [
      'Separation agreements',
      'Divorce',
      'Parenting plans',
      'Child and spousal support',
      'Adoption',
      'Agreements before marriage',
    ],
    feesNote:
      'Agreements have a flat fee. Everything else is billed by the hour, with an estimate for each stage before it begins.',
    fees: [
      {
        name: 'Agreement',
        icon: 'file-contract',
        price: '$1,200',
        unit: 'flat fee, for one person',
        blurb: 'When you mostly agree already.',
        features: [
          'Two planning meetings',
          'A drafted agreement',
          'One round of changes',
          'Signing at our office',
        ],
      },
      {
        name: 'Guided settlement',
        icon: 'handshake',
        price: '$260',
        unit: 'an hour, estimate by stage',
        blurb: 'When there is more to work out.',
        features: [
          'An estimate for each stage',
          'Meetings in person or by video',
          'Letters and negotiation',
          'A monthly summary',
        ],
        isFeatured: true,
      },
      {
        name: 'Hearing',
        icon: 'scale-balanced',
        price: '$310',
        unit: 'an hour, estimate in writing',
        blurb: 'When a judge has to decide.',
        features: [
          'Preparation with you',
          'Your own attorney in court',
          'A written summary after',
          'Fees reviewed before each date',
        ],
      },
    ],
    related: ['estate-planning', 'real-estate'],
  },
  {
    slug: 'real-estate',
    icon: 'house-chimney',
    title: 'Real estate',
    short: 'Real estate',
    text: 'Buying, selling and leasing homes and commercial property, from the offer to the keys.',
    group: 'people',
    lead: 'From the offer to the keys, with someone who reads every page.',
    overview: [
      'A home is the largest thing most people ever sign for. We read the contract with you, explain what each part asks of you, and keep the dates so you don’t have to.',
      'We do the same for shops, offices and landlords, from a first lease to a building with several tenants.',
    ],
    helpsWith: [
      'Buying a home',
      'Selling a home',
      'Commercial leases',
      'Title questions',
      'Boundaries and easements',
      'Landlord paperwork',
    ],
    feesNote:
      'A home sale or purchase has a flat fee. Commercial work is quoted once we have seen the papers.',
    fees: [
      {
        name: 'Contract review',
        icon: 'magnifying-glass',
        price: '$450',
        unit: 'flat fee',
        blurb: 'Before you sign anything.',
        features: [
          'A full read of the contract',
          'A one-hour call',
          'Notes in plain words',
        ],
      },
      {
        name: 'Home closing',
        icon: 'key',
        price: '$1,350',
        unit: 'flat fee, one property',
        blurb: 'Offer to keys, buying or selling.',
        features: [
          'Contract and title review',
          'Every date kept for you',
          'An attorney at closing',
          'Copies of it all afterward',
        ],
        isFeatured: true,
      },
      {
        name: 'Commercial',
        icon: 'store',
        price: '$290',
        unit: 'an hour, estimate in writing',
        blurb: 'Leases, shops and offices.',
        features: [
          'A written estimate',
          'Lease drafting and review',
          'Talks with the other side',
        ],
      },
    ],
    related: ['business', 'estate-planning'],
  },
  {
    slug: 'employment',
    icon: 'briefcase',
    title: 'Employment',
    short: 'Employment',
    text: 'Contracts, workplace disputes and leaving a job well, for employees and for employers.',
    group: 'people',
    lead: 'For the person with a contract to sign, and for the person who wrote it.',
    overview: [
      'Work goes wrong in ordinary ways: a contract nobody read closely, a meeting that went badly, a last day that came sooner than planned. We help you see where you stand and what you would like to happen.',
      'We act for employees and for employers, never both in one matter. That is one of the checks we make before we ask you for details.',
    ],
    helpsWith: [
      'Employment contracts',
      'Severance offers',
      'Workplace complaints',
      'Staff handbooks',
      'Unpaid wages',
      'Leaving on good terms',
    ],
    feesNote:
      'Reviews have a flat fee. Longer matters are billed by the hour against a written estimate.',
    fees: [
      {
        name: 'Contract review',
        icon: 'file-lines',
        price: '$380',
        unit: 'flat fee',
        blurb: 'Before you start a job.',
        features: [
          'A full read of the contract',
          'A 45-minute call',
          'Suggested changes',
        ],
      },
      {
        name: 'Severance review',
        icon: 'door-open',
        price: '$620',
        unit: 'flat fee',
        blurb: 'Before you sign on the way out.',
        features: [
          'A read of the offer',
          'A one-hour meeting',
          'A letter to your employer',
          'One round of replies',
        ],
        isFeatured: true,
      },
      {
        name: 'Ongoing matter',
        icon: 'comments',
        price: '$280',
        unit: 'an hour, estimate in writing',
        blurb: 'When it takes longer.',
        features: [
          'A written estimate',
          'Monthly statements',
          'A single attorney throughout',
        ],
      },
    ],
    related: ['business', 'disputes'],
  },
  {
    slug: 'business',
    icon: 'building',
    title: 'Business and contracts',
    short: 'Business',
    text: 'Forming a company, writing the contracts it runs on, and buying or selling one.',
    group: 'business',
    lead: 'The papers a business runs on, written so the people running it can read them.',
    overview: [
      'We work with shops, studios, clinics and family firms around the bay. Many first came to us to form a company, and still call when a contract lands on the desk.',
      'We like short documents. If a contract can be two pages, it will be, and you will know what each clause is there for.',
    ],
    helpsWith: [
      'Forming a company',
      'Customer contracts',
      'Supplier agreements',
      'Partner agreements',
      'Buying a business',
      'Selling a business',
    ],
    feesNote:
      'Forming a company has a flat fee. For regular questions, a monthly plan costs less than calling by the hour.',
    fees: [
      {
        name: 'New company',
        icon: 'seedling',
        price: '$1,100',
        unit: 'flat fee',
        blurb: 'From an idea to a registered name.',
        features: [
          'Forming the company',
          'An agreement between owners',
          'A first customer contract',
        ],
      },
      {
        name: 'On call',
        icon: 'phone-volume',
        price: '$540',
        unit: 'a month, stop any time',
        blurb: 'For businesses with questions.',
        features: [
          'Two contracts reviewed a month',
          'Calls whenever you need one',
          'Replies within a working day',
          'A yearly check of your papers',
        ],
        isFeatured: true,
      },
      {
        name: 'Buying or selling',
        icon: 'handshake',
        price: '$320',
        unit: 'an hour, estimate in writing',
        blurb: 'When the business changes hands.',
        features: [
          'A written estimate',
          'A review of the books and papers',
          'The sale agreement',
        ],
      },
    ],
    related: ['employment', 'real-estate'],
  },
  {
    slug: 'disputes',
    icon: 'scale-balanced',
    title: 'Disputes and litigation',
    short: 'Disputes',
    text: 'Settling disagreements early where we can, and standing up for you in court where we must.',
    group: 'business',
    lead: 'Most disagreements end in a room with a table. We get you ready for that one, and for the other kind.',
    overview: [
      'We start by asking what a good ending looks like. Sometimes it is a payment, sometimes an apology, and sometimes only being left alone. That answer shapes everything after it.',
      'If talking works, we stop there. If it doesn’t, we tell you what court would take, in months and in money, before you decide.',
    ],
    helpsWith: [
      'Unpaid invoices',
      'Contract disagreements',
      'Mediation',
      'Neighbor disputes',
      'Court hearings',
      'Appeals',
    ],
    feesNote:
      'A first opinion has a flat fee. Everything after it is billed by the hour, with an estimate for each stage.',
    fees: [
      {
        name: 'First opinion',
        icon: 'lightbulb',
        price: '$520',
        unit: 'flat fee',
        blurb: 'Where you stand, in two pages.',
        features: [
          'A read of your papers',
          'A one-hour meeting',
          'A written opinion',
        ],
      },
      {
        name: 'Settle it',
        icon: 'handshake',
        price: '$300',
        unit: 'an hour, estimate by stage',
        blurb: 'Letters, talks and mediation.',
        features: [
          'An estimate for each stage',
          'Letters and negotiation',
          'A day of mediation',
          'The settlement in writing',
        ],
        isFeatured: true,
      },
      {
        name: 'Go to court',
        icon: 'landmark',
        price: '$340',
        unit: 'an hour, estimate by stage',
        blurb: 'When talking hasn’t worked.',
        features: [
          'Months and costs up front',
          'Preparation with you',
          'Two attorneys on your matter',
        ],
      },
    ],
    related: ['business', 'employment'],
  },
];

export const areaOf = (slug: AreaSlug) =>
  AREAS.find(area => area.slug === slug)!;

export type Office = 'Downtown' | 'Westvale' | 'Northgate';

export const OFFICES: { name: Office; street: string; city: string }[] = [
  {
    name: 'Downtown',
    street: '200 Harbor Street, Suite 900',
    city: 'Corran Bay',
  },
  { name: 'Westvale', street: '48 Linden Row', city: 'Westvale' },
  { name: 'Northgate', street: '7 Mill Lane, Floor 2', city: 'Northgate' },
];

export interface Attorney {
  slug: string;
  name: string;
  title: string;
  /** The areas they work in, their main one first. */
  areas: AreaSlug[];
  office: Office;
  /** The last four digits of their direct line, after (555) 014. */
  line: string;
  languages: string[];
  bio: string[];
  education: string;
  admitted: string;
  memberships: string;
}

export const ATTORNEYS: Attorney[] = [
  {
    slug: 'margaret-arden',
    name: 'Margaret Arden',
    title: 'Managing partner',
    areas: ['disputes', 'business'],
    office: 'Downtown',
    line: '7730',
    languages: ['English'],
    bio: [
      'Margaret runs the firm and leads its disputes team. She has spent most of her working life in rooms where two people disagree, and she is proudest of the matters that never reached a judge.',
      'She joined in 1998, became managing partner in 2015, and still answers the front desk phone on the first Monday of the month.',
    ],
    education: 'Corran Bay University School of Law, J.D., 1998',
    admitted: 'State courts, 1998; federal district court, 2001',
    memberships: 'Corran Bay Bar Association (president, 2018)',
  },
  {
    slug: 'daniel-whitcombe',
    name: 'Daniel Whitcombe',
    title: 'Partner',
    areas: ['estate-planning'],
    office: 'Downtown',
    line: '7731',
    languages: ['English', 'Norwegian'],
    bio: [
      'Daniel leads the firm’s estate planning team. He helps families write wills and trusts that say what they mean, and guides executors through probate with patience and a clear timetable.',
      'He joined Whitcombe & Arden in 2006, became a partner in 2014, and is the grandson of the firm’s co-founder, which he says means he’s been hearing about the firm since before he could read.',
    ],
    education: 'Corran Bay University School of Law, J.D., 2005',
    admitted: 'State courts, 2005; federal district court, 2007',
    memberships:
      'Corran Bay Bar Association, estates section (chair, 2022 to 2024)',
  },
  {
    slug: 'rosa-delgado-hart',
    name: 'Rosa Delgado-Hart',
    title: 'Partner',
    areas: ['family'],
    office: 'Westvale',
    line: '7732',
    languages: ['English', 'Spanish'],
    bio: [
      'Rosa leads the family law team from the Westvale office. Parents come to her when they want to agree, and need someone to help them get there.',
      'She trained as a mediator before she trained as a lawyer, and keeps a box of crayons in her meeting room.',
    ],
    education: 'Harrow Point College of Law, J.D., 2007',
    admitted: 'State courts, 2007',
    memberships: 'Bay Area Family Mediators; Corran Bay Bar Association',
  },
  {
    slug: 'kwame-asante',
    name: 'Kwame Asante',
    title: 'Partner',
    areas: ['employment'],
    office: 'Downtown',
    line: '7733',
    languages: ['English', 'Twi'],
    bio: [
      'Kwame leads the employment team. Half his week is spent with people reading a contract for the first time, and the other half with the businesses that write them.',
      'He joined the firm in 2011 after five years running a small company of his own, which is where he learned to keep documents short.',
    ],
    education: 'Corran Bay University School of Law, J.D., 2011',
    admitted: 'State courts, 2011; federal district court, 2013',
    memberships: 'Corran Bay Bar Association, employment section',
  },
  {
    slug: 'ingrid-solheim',
    name: 'Ingrid Solheim',
    title: 'Partner',
    areas: ['real-estate', 'business'],
    office: 'Northgate',
    line: '7734',
    languages: ['English', 'Norwegian'],
    bio: [
      'Ingrid leads the real estate team at Northgate. She has sat across the closing table from first-time buyers, farmers and a lighthouse keeper.',
      'She is known for her wall calendar, which has never missed a date.',
    ],
    education: 'Harrow Point College of Law, J.D., 2003',
    admitted: 'State courts, 2003',
    memberships: 'Northgate Property Council; Corran Bay Bar Association',
  },
  {
    slug: 'nathaniel-park',
    name: 'Nathaniel Park',
    title: 'Senior counsel',
    areas: ['business'],
    office: 'Downtown',
    line: '7735',
    languages: ['English'],
    bio: [
      'Nathaniel leads the business team. He has helped bakeries, boatyards and a brass band become companies, and he reads every lease as if he had to live in the building.',
      'Before joining the firm he was the only lawyer at a shipping business for nine years.',
    ],
    education: 'Corran Bay University School of Law, J.D., 2001',
    admitted: 'State courts, 2001',
    memberships: 'Bay Small Business Forum',
  },
  {
    slug: 'leah-okonkwo',
    name: 'Leah Okonkwo',
    title: 'Associate',
    areas: ['estate-planning'],
    office: 'Westvale',
    line: '7736',
    languages: ['English'],
    bio: [
      'Leah works with families on wills, trusts and the questions around them. Clients tell us she makes the first meeting feel like a chat at a kitchen table.',
      'She writes the checklists we send before every estate planning meeting.',
    ],
    education: 'Corran Bay University School of Law, J.D., 2019',
    admitted: 'State courts, 2019',
    memberships: 'Corran Bay Bar Association, estates section',
  },
  {
    slug: 'tobias-grant',
    name: 'Tobias Grant',
    title: 'Associate',
    areas: ['disputes', 'employment'],
    office: 'Downtown',
    line: '7737',
    languages: ['English'],
    bio: [
      'Tobias works on disputes of every size, most of them between people who used to get along. He is good at finding the letter that settles it.',
      'He joined the firm in 2020 from the city’s small claims help desk.',
    ],
    education: 'Harrow Point College of Law, J.D., 2018',
    admitted: 'State courts, 2018',
    memberships: 'Corran Bay Bar Association, disputes section',
  },
  {
    slug: 'amara-bello',
    name: 'Amara Bello',
    title: 'Associate',
    areas: ['family'],
    office: 'Westvale',
    line: '7738',
    languages: ['English', 'Spanish'],
    bio: [
      'Amara works with parents on separation agreements and parenting plans, and looks after most of the firm’s adoptions.',
      'She keeps a framed drawing from every family whose adoption she has worked on, which is now most of a wall.',
    ],
    education: 'Corran Bay University School of Law, J.D., 2020',
    admitted: 'State courts, 2020',
    memberships: 'Bay Area Family Mediators',
  },
  {
    slug: 'sofia-marchetti',
    name: 'Sofia Marchetti',
    title: 'Associate',
    areas: ['employment', 'business'],
    office: 'Northgate',
    line: '7739',
    languages: ['English'],
    bio: [
      'Sofia helps employers write handbooks people will read, and helps employees make sense of the ones they were given.',
      'She came to the law from nursing, and still thinks in shifts.',
    ],
    education: 'Harrow Point College of Law, J.D., 2021',
    admitted: 'State courts, 2021',
    memberships: 'Corran Bay Bar Association, employment section',
  },
  {
    slug: 'owen-calloway',
    name: 'Owen Calloway',
    title: 'Associate',
    areas: ['real-estate'],
    office: 'Northgate',
    line: '7740',
    languages: ['English'],
    bio: [
      'Owen looks after home sales and purchases, from the first read of a contract to the day the keys change hands.',
      'He grew up in his family’s hardware shop and has opinions about roofs.',
    ],
    education: 'Corran Bay University School of Law, J.D., 2022',
    admitted: 'State courts, 2022',
    memberships: 'Northgate Property Council',
  },
  {
    slug: 'priya-shah',
    name: 'Priya Shah',
    title: 'Of counsel',
    areas: ['estate-planning', 'family'],
    office: 'Downtown',
    line: '7741',
    languages: ['English'],
    bio: [
      'Priya advises on estates that cross borders or generations, and on the family questions that come with them.',
      'She was a partner here for sixteen years, and now works three days a week and teaches on the other two.',
    ],
    education: 'Corran Bay University School of Law, J.D., 1996',
    admitted: 'State courts, 1996',
    memberships: 'Corran Bay University School of Law (visiting lecturer)',
  },
];

export const emailOf = ({ name }: Attorney) => {
  const [first, ...rest] = name.toLowerCase().split(' ');
  return `${first[0]}${rest.join('').replace(/[^a-z]/g, '')}@walaw.example`;
};

export const attorneysIn = (slug: AreaSlug) =>
  ATTORNEYS.filter(person => person.areas.includes(slug));

/** The languages the firm's attorneys speak, English first. */
export const LANGUAGES = [
  ...new Set(ATTORNEYS.flatMap(person => person.languages)),
];

/** First meetings the firm held in 2025, by practice area, most first (invented). */
export const MEETINGS: { area: string; meetings: number }[] = [
  { area: 'Estate planning', meetings: 312 },
  { area: 'Real estate', meetings: 264 },
  { area: 'Family law', meetings: 231 },
  { area: 'Business', meetings: 148 },
  { area: 'Employment', meetings: 126 },
  { area: 'Disputes', meetings: 94 },
];

export interface ArticleSection {
  id: string;
  heading: string;
  text: string[];
  list?: string[];
  quote?: string;
}

export interface Insight {
  slug: string;
  area: AreaSlug;
  title: string;
  excerpt: string;
  /** The writer's slug. */
  author: string;
  date: string;
  minutes: number;
  sections: ArticleSection[];
}

export const INSIGHTS: Insight[] = [
  {
    slug: 'before-you-meet-about-a-will',
    area: 'estate-planning',
    title: 'Seven things to gather before you meet about a will',
    excerpt:
      'A short list of papers and decisions that make a first meeting shorter, calmer and cheaper.',
    author: 'leah-okonkwo',
    date: 'December 9, 2026',
    minutes: 4,
    sections: [
      {
        id: 'why-prepare',
        heading: 'Why it helps to prepare',
        text: [
          'Most people arrive at their first meeting about a will with a head full of questions and none of the papers. That’s fine, but a little preparation turns an hour of fact-finding into an hour of planning.',
        ],
      },
      {
        id: 'papers',
        heading: 'The papers to bring',
        text: ['Four of the seven are things you can put in a folder tonight.'],
        list: [
          'A rough list of what you own and what you owe',
          'Any will or trust you’ve signed before',
          'Names and contact details for the people you’d like to provide for',
          'Your questions, written down so none get lost',
        ],
      },
      {
        id: 'decisions',
        heading: 'The decisions to think about',
        text: [
          'The other three are people: who you’d trust to handle things, who you’d want to look after any children, and who should know where the papers are. You don’t need answers yet, only a sense of them. We’ll talk through the rest together.',
        ],
        quote:
          'The best first meetings start with a list on the back of an envelope.',
      },
      {
        id: 'the-meeting',
        heading: 'What we’ll do at the meeting',
        text: [
          'We’ll go through your list, answer your questions and tell you what we’d suggest and what it costs. Nobody signs anything at a first meeting, and you take the notes home with you.',
        ],
      },
    ],
  },
  {
    slug: 'before-your-first-office-lease',
    area: 'business',
    title: 'What to ask before you sign your first office lease',
    excerpt:
      'The questions our clients most wish they had asked, from repairs to the length of the term.',
    author: 'nathaniel-park',
    date: 'December 2, 2026',
    minutes: 6,
    sections: [
      {
        id: 'the-space',
        heading: 'Ask about the space',
        text: [
          'Visit twice, once on a weekday morning and once after dark. Then write down what you saw and ask about each thing that worried you.',
        ],
        list: [
          'Who fixes the heating, and how quickly?',
          'What can you change, and must you change it back?',
          'Who else has a key?',
        ],
      },
      {
        id: 'the-term',
        heading: 'Ask about the term',
        text: [
          'Think about where the business might be on the last day of the lease rather than the first. Ask what happens if you grow, if you shrink, and if you want to leave.',
        ],
        quote: 'A lease is a guess about the future. Make it a short guess.',
      },
      {
        id: 'bring-it-in',
        heading: 'Then bring it in',
        text: [
          'Bring your list along with the draft. A review goes faster when we know what matters to you, and which parts you’d walk away over.',
        ],
      },
    ],
  },
  {
    slug: 'talking-to-children-about-a-separation',
    area: 'family',
    title: 'Talking to children about a separation: a checklist for parents',
    excerpt:
      'Practical notes our family team shares with every parent, written with a child counselor.',
    author: 'rosa-delgado-hart',
    date: 'November 25, 2026',
    minutes: 5,
    sections: [
      {
        id: 'before',
        heading: 'Before you talk',
        text: [
          'Agree on the words first, just the two of you. It helps to write down three sentences you can both say and mean.',
        ],
        list: [
          'Pick a quiet day with nothing planned after',
          'Tell all the children together if you can',
          'Decide what you can answer now, and what you can’t yet',
        ],
      },
      {
        id: 'during',
        heading: 'While you talk',
        text: [
          'Keep it short. Say what will change, and spend longer on what won’t: school, friends, the dog. Leave room for silence.',
        ],
        quote: 'Children ask small questions about big things. Answer both.',
      },
      {
        id: 'after',
        heading: 'In the weeks after',
        text: [
          'Expect the same question more than once. Give the same answer, and tell the other parent what was asked.',
        ],
      },
    ],
  },
  {
    slug: 'leaving-a-job-well',
    area: 'employment',
    title: 'Leaving a job well: notice, references and what to keep',
    excerpt:
      'How to plan a clean exit, and the records worth keeping before your last day.',
    author: 'kwame-asante',
    date: 'November 18, 2026',
    minutes: 5,
    sections: [
      {
        id: 'plan',
        heading: 'Plan the conversation',
        text: [
          'Tell your manager before you tell your friends at work. Have a date in mind, and a short list of what you’ll finish before it.',
        ],
      },
      {
        id: 'keep',
        heading: 'What to keep',
        text: [
          'Keep your own papers, and leave the company’s where they are. If you aren’t sure which is which, ask.',
        ],
        list: [
          'Your contract and anything that changed it',
          'Pay slips and benefit letters',
          'The names of two people who’d give you a reference',
        ],
      },
      {
        id: 'last-day',
        heading: 'Your last day',
        text: [
          'Hand things over in writing, say thank you, and give someone an address where you can be reached. People remember the last week longer than the first.',
        ],
        quote: 'Leave the way you’d want someone to leave you.',
      },
    ],
  },
  {
    slug: 'the-week-before-closing',
    area: 'real-estate',
    title: 'A calm guide to the week before closing on a home',
    excerpt:
      'What happens each day, who to call, and how to avoid the last-minute scramble.',
    author: 'ingrid-solheim',
    date: 'November 11, 2026',
    minutes: 3,
    sections: [
      {
        id: 'early-week',
        heading: 'Monday to Wednesday',
        text: [
          'We’ll send you the final papers to read, with a note on each. Ring us with questions while there’s still time to ask them slowly.',
        ],
        list: [
          'Read the papers, and mark anything unclear',
          'Book your last walk through the house',
          'Set up the water, power and internet',
        ],
      },
      {
        id: 'late-week',
        heading: 'Thursday and Friday',
        text: [
          'Walk through the house with a phone and a notebook. On the day itself, bring your identification and a pen you like. The pen is optional.',
        ],
        quote: 'If it’s on the calendar, you can stop thinking about it.',
      },
    ],
  },
  {
    slug: 'keeping-a-paper-trail',
    area: 'disputes',
    title: 'Before a dispute starts: keeping the paper trail you’ll need',
    excerpt:
      'Simple habits for emails, invoices and notes that make any disagreement easier to settle.',
    author: 'tobias-grant',
    date: 'November 4, 2026',
    minutes: 4,
    sections: [
      {
        id: 'write-it-down',
        heading: 'Write it down the same day',
        text: [
          'After a call that mattered, send a two-line email saying what you both agreed. Most disagreements we see are about what somebody remembers.',
        ],
        list: [
          'One folder for each customer or job',
          'Invoices numbered in order',
          'Changes agreed in writing, even small ones',
        ],
      },
      {
        id: 'if-it-goes-wrong',
        heading: 'If it goes wrong anyway',
        text: [
          'Put the folder in date order and write one page about what happened. Bring both to a first meeting and we can usually tell you where you stand that day.',
        ],
        quote: 'The best file is the one you never have to open.',
      },
    ],
  },
  {
    slug: 'choosing-an-executor',
    area: 'estate-planning',
    title: 'Choosing an executor: the conversation to have first',
    excerpt:
      'Why the person you pick should hear it from you, and what to tell them.',
    author: 'daniel-whitcombe',
    date: 'October 28, 2026',
    minutes: 4,
    sections: [
      {
        id: 'who',
        heading: 'Who to think of',
        text: [
          'Look for someone patient and organized who gets on with the family. They don’t need to know the law. They need to know when to ask.',
        ],
      },
      {
        id: 'the-talk',
        heading: 'What to tell them',
        text: [
          'Ask first, and mean it when you say they can refuse. Then tell them the handful of things they’d otherwise have to hunt for.',
        ],
        list: [
          'Where the papers are kept',
          'Who your attorney is',
          'What you’d want done first',
        ],
        quote: 'It should never be news.',
      },
      {
        id: 'afterward',
        heading: 'Afterward',
        text: [
          'Write down that you had the talk, and have it again every few years. People move, and so do papers.',
        ],
      },
    ],
  },
];

export const attorneyOf = (slug: string) =>
  ATTORNEYS.find(person => person.slug === slug);

export const QUESTIONS = [
  {
    question: 'What should I bring to the first meeting?',
    answer:
      'Any papers you already have, the names of the people involved, and your questions. We’ll send a short checklist when we book the meeting.',
  },
  {
    question: 'How long until I hear from you?',
    answer:
      'One working day. We first check that we don’t already act for someone on the other side, then an attorney calls.',
  },
  {
    question: 'Can we meet by video?',
    answer:
      'Yes, for almost everything. Some papers have to be signed in person, at one of our offices or at your home.',
  },
  {
    question: 'What does the fee include?',
    answer:
      'A flat fee covers everything listed with it, and we agree it before we start. An hourly fee always starts from a written estimate.',
  },
];

/** What the consultation form asks, step by step. */
export interface Consultation {
  /** An area's slug, or `other`. */
  area: AreaSlug | 'other' | '';
  matter: string;
  soon: string;
  name: string;
  email: string;
  phone: string;
  time: string;
  reach: string;
  others: string;
}

export const EMPTY_REQUEST: Consultation = {
  area: '',
  matter: '',
  soon: 'This month',
  name: '',
  email: '',
  phone: '',
  time: 'Weekday mornings',
  reach: 'Phone',
  others: '',
};

/** What the page after the form shows a visitor who opens it directly. */
export const SAMPLE_REQUEST: Consultation = {
  area: 'estate-planning',
  matter: 'Updating a parent’s will and setting up powers of attorney',
  soon: 'This month',
  name: 'Jordan Ellery',
  email: 'jordan.ellery@mail.example',
  phone: '(555) 014-2290',
  time: 'Weekday mornings',
  reach: 'Phone',
  others: 'Ruth Ellery (mother)',
};

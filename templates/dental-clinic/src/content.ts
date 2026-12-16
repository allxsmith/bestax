/**
 * Everything the site says, in one place: the practice, its services, its
 * team and its hours. Copperleaf Dental and everyone here are invented, and
 * the phone numbers sit in the 555-01xx range kept for fiction.
 */
import type { Feature } from './blocks/feature-grid';
import type { Figure } from './blocks/stats-band';
import type { Quote } from './blocks/testimonials';
import type { Question } from './blocks/faq';
import type { SiteLink } from './blocks/site-navbar';
import type { Provider, Reason } from './blocks/booking-form';

export const PRACTICE = {
  name: 'Copperleaf Dental',
  tagline: 'Family dentistry in Millbrook',
  phone: '(555) 014-2290',
  phoneHref: 'tel:+15550142290',
  email: 'hello@copperleafdental.example',
  street: '48 Linden Street',
  town: 'Millbrook',
  address: '48 Linden Street, Millbrook',
};

export const NAV: SiteLink[] = [
  { label: 'Services', to: '/services' },
  { label: 'Our team', to: '/#team' },
  { label: 'Visit us', to: '/#visit' },
  { label: 'FAQ', to: '/#faq' },
];

export interface Service {
  icon: string;
  title: string;
  text: string;
  price: string;
}

export const SERVICES: Service[] = [
  {
    icon: 'tooth',
    title: 'Checkups and cleanings',
    text: 'A gentle clean, a careful look and X-rays when you need them, twice a year.',
    price: 'From $120',
  },
  {
    icon: 'shield-heart',
    title: 'Fillings and crowns',
    text: 'Tooth-colored fillings, and crowns made in one visit in our own lab.',
    price: 'From $160',
  },
  {
    icon: 'wand-magic-sparkles',
    title: 'Teeth whitening',
    text: 'In-chair whitening in an hour, or trays to take home and use at your pace.',
    price: 'From $290',
  },
  {
    icon: 'face-smile',
    title: 'Clear aligners',
    text: 'Straighter teeth without metal braces, with a free first consultation.',
    price: 'Free consult',
  },
  {
    icon: 'screwdriver-wrench',
    title: 'Implants',
    text: 'A lasting replacement for a missing tooth, planned with a 3D scan.',
    price: 'From $2,400',
  },
  {
    icon: 'truck-medical',
    title: 'Emergency care',
    text: 'Pain, a chip or a lost filling? Call before noon and we see you today.',
    price: 'Same day',
  },
];

export const FIGURES: Figure[] = [
  { icon: 'calendar', value: '25 years', label: 'caring for Millbrook' },
  { icon: 'users', value: '12,000', label: 'patients on our books' },
  { icon: 'truck-medical', value: 'Same day', label: 'emergency visits' },
  { icon: 'star', value: '4.9 of 5', label: 'from 1,240 reviews' },
];

export interface Dentist {
  name: string;
  letters: string;
  focus: string;
  text: string;
}

export const TEAM: Dentist[] = [
  {
    name: 'Dr. Ana Moreno',
    letters: 'DDS',
    focus: 'Family dentistry',
    text: 'Has looked after Millbrook families for 18 years, and is very good with nervous patients.',
  },
  {
    name: 'Dr. Samuel Okafor',
    letters: 'DMD',
    focus: 'Implants and surgery',
    text: 'Plans every implant with a 3D scan, and explains each step before it happens.',
  },
  {
    name: 'Dr. Lise Bergstrom',
    letters: 'DDS, MS',
    focus: 'Aligners and braces',
    text: 'Has straightened over 2,000 smiles, from first braces to adult aligners.',
  },
];

export const QUOTES: Quote[] = [
  {
    quote:
      'I have dreaded the dentist since I was a kid. Dr. Moreno talked me through everything and I barely felt a thing.',
    name: 'Hannah Lowe',
    role: 'Patient since 2023',
  },
  {
    quote:
      'Booked online at 9, seen at 11 for a cracked tooth, and it was fixed before lunch. I could not believe it.',
    name: 'Tomás Reyes',
    role: 'Patient since 2019',
  },
  {
    quote:
      'Our three kids actually ask when they can go back. The treasure box at the front desk helps.',
    name: 'Grace Whitfield',
    role: 'Patient since 2016',
  },
];

export const QUESTIONS: Question[] = [
  {
    question: 'Do you take my insurance?',
    answer:
      'We accept most PPO plans and file the claim for you. Call or book online and we check your cover before your visit.',
  },
  {
    question: 'What happens at a first visit?',
    answer:
      'A full checkup, a cleaning and any X-rays you need, then a chat about what we found. Plan on about an hour.',
  },
  {
    question: 'Do you see children?',
    answer:
      'Yes, from their first tooth. We keep after-school times for kids and a play corner in the waiting room.',
  },
  {
    question: "I'm nervous about the dentist. Can you help?",
    answer:
      'Tell us when you book. We go slowly, explain before we start, and can offer calming options.',
  },
  {
    question: 'What if I have a dental emergency?',
    answer:
      'Call us before noon on a weekday and we see you the same day. Out of hours, the message gives an on-call number.',
  },
];

/** Opening hours by weekday, Sunday first as `Date.getDay()` counts. */
export const HOURS: [day: string, open: string | null, close: string | null][] =
  [
    ['Sunday', null, null],
    ['Monday', '08:00', '18:00'],
    ['Tuesday', '08:00', '18:00'],
    ['Wednesday', '08:00', '19:30'],
    ['Thursday', '08:00', '18:00'],
    ['Friday', '08:00', '16:00'],
    ['Saturday', '09:00', '13:00'],
  ];

export const CATALOG: {
  icon: string;
  label: string;
  /** The booking form's reason a "Book this" from this tab starts with. */
  reason: string;
  services: [title: string, text: string, time: string, price: string][];
}[] = [
  {
    icon: 'tooth',
    label: 'General care',
    reason: 'checkup',
    services: [
      [
        'Checkup and cleaning',
        'A full exam, a gentle clean and polish, and advice for home.',
        '60 min',
        'From $120',
      ],
      [
        "Children's checkup",
        'A friendly first look for little teeth, with a sticker at the end.',
        '45 min',
        'From $80',
      ],
      [
        'Fillings',
        'Tooth-colored fillings that match, done in one visit.',
        '45 min',
        'From $160',
      ],
      [
        'Crowns',
        'Made in our own lab while you wait, so there is no second visit.',
        '2 hours',
        'From $1,100',
      ],
    ],
  },
  {
    icon: 'wand-magic-sparkles',
    label: 'Cosmetic',
    reason: 'whitening',
    services: [
      [
        'In-chair whitening',
        'Several shades brighter in one relaxed hour.',
        '60 min',
        'From $390',
      ],
      [
        'Take-home whitening',
        'Trays made for your teeth, and gel to use at your pace.',
        '30 min',
        'From $290',
      ],
      [
        'Bonding',
        'Fixes a chip or a gap with tooth-colored resin, with no drilling.',
        '45 min',
        'From $250',
      ],
      [
        'Veneers',
        "Thin porcelain shells that change a smile's shape and color.",
        '2 visits',
        'From $1,200',
      ],
    ],
  },
  {
    icon: 'face-smile',
    label: 'Straightening',
    reason: 'aligners',
    services: [
      [
        'Aligner consultation',
        'A 3D scan and a preview of your new smile, free.',
        '45 min',
        'Free',
      ],
      [
        'Clear aligners',
        'A series of clear trays, with a check-in every eight weeks.',
        '6 to 18 months',
        'From $3,200',
      ],
      [
        'Retainers',
        'Keeps teeth where the aligners put them.',
        '30 min',
        'From $240',
      ],
    ],
  },
  {
    icon: 'truck-medical',
    label: 'Urgent care',
    reason: 'pain',
    services: [
      [
        'Emergency visit',
        'Pain, swelling or a broken tooth, seen the same day.',
        '30 min',
        'From $95',
      ],
      [
        'Root canal',
        'Saves a tooth that hurts, under a gentle local anesthetic.',
        '90 min',
        'From $900',
      ],
      [
        'Extraction',
        'A careful removal, with a plan for what comes next.',
        '45 min',
        'From $210',
      ],
    ],
  },
];

export const PAYMENT: {
  icon: string;
  title: string;
  text: string;
  points: string[];
}[] = [
  {
    icon: 'shield-heart',
    title: 'Insurance',
    text: 'We accept most PPO plans and file every claim for you, and check your cover before you come in.',
    points: ['Most PPO plans', 'Claims filed for you', 'Cover checked first'],
  },
  {
    icon: 'id-card',
    title: 'Membership plan',
    text: 'No insurance? $29 a month covers two cleanings, two exams and X-rays, and 15% off everything else.',
    points: ['Two cleanings a year', 'Exams and X-rays', '15% off treatment'],
  },
  {
    icon: 'credit-card',
    title: 'Payment plans',
    text: 'Spread the cost of bigger treatment over 6 or 12 months, with no interest and no credit check.',
    points: ['6 or 12 months', 'No interest', 'No credit check'],
  },
];

export const REASONS: Reason[] = [
  {
    value: 'checkup',
    title: 'Checkup and cleaning',
    minutes: 60,
    icon: 'tooth',
  },
  {
    value: 'pain',
    title: 'Tooth pain or an emergency',
    minutes: 30,
    icon: 'truck-medical',
  },
  {
    value: 'whitening',
    title: 'Whitening consultation',
    minutes: 30,
    icon: 'wand-magic-sparkles',
  },
  {
    value: 'aligners',
    title: 'Aligner consultation',
    minutes: 45,
    icon: 'face-smile',
  },
  { value: 'child', title: "A child's checkup", minutes: 45, icon: 'child' },
  {
    value: 'other',
    title: 'Something else',
    minutes: 30,
    icon: 'clipboard-question',
  },
];

/** A dentist's value in the booking form, from their name: `moreno`. */
export const providerValue = (name: string) =>
  name.split(' ').at(-1)!.toLowerCase();

export const PROVIDERS: Provider[] = TEAM.map(dentist => ({
  value: providerValue(dentist.name),
  name: dentist.name,
  focus: dentist.focus,
}));

export const PAYMENT_OPTIONS = [
  'Dental insurance (PPO)',
  'Copperleaf membership plan',
  "I'll pay myself",
];

/** The services as the home page's feature grid shows them. */
export const SERVICE_FEATURES = (
  link: (service: Service) => Feature['footer']
): Feature[] =>
  SERVICES.map(service => ({
    icon: service.icon,
    title: service.title,
    text: service.text,
    footer: link(service),
  }));

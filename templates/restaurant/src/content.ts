/**
 * Everything the site says. Emberwick, its people, its dishes, its address
 * and the publications that wrote it up are invented.
 */
import type { Question } from './blocks/faq';
import type { Wordmark } from './blocks/logo-row';
import type { DietMark, MenuSection } from './blocks/menu';
import type { Plan } from './blocks/pricing';
import type { DietNeed, Seat } from './blocks/reservation-form';
import type { SiteLink } from './blocks/site-navbar';
import type { Figure } from './blocks/stats-band';
import type { Quote } from './blocks/testimonials';

export const PLACE = {
  name: 'Emberwick',
  line: 'Wood-fired kitchen and wine bar',
  street: '27 Quayside Row',
  address: '27 Quayside Row, Port Ellery',
  phone: '(555) 016-3381',
  phoneHref: 'tel:+15550163381',
  email: 'tables@emberwick.example',
  events: 'events@emberwick.example',
};

export const NAV: SiteLink[] = [
  { label: 'Menu', to: '/menu' },
  { label: 'Private dining', to: '/private-dining' },
  { label: 'Visit us', to: '/visit' },
];

/** The marks a dish can carry. */
export const MARKS: DietMark[] = [
  { key: 'v', label: 'Vegetarian', short: 'V', icon: 'leaf', color: 'success' },
  {
    key: 'vg',
    label: 'Vegan',
    short: 'VG',
    icon: 'seedling',
    color: 'success',
  },
  {
    key: 'gf',
    label: 'Gluten-free',
    short: 'GF',
    icon: 'wheat-awn-circle-exclamation',
  },
  {
    key: 'n',
    label: 'Contains nuts',
    short: 'N',
    icon: 'circle-exclamation',
    color: 'warning',
  },
];

/** The dishes people come back for, on the home page. */
export const SIGNATURES = [
  {
    icon: 'fire-flame-curved',
    title: 'Ember-roasted half chicken',
    text: 'Brined for a day, roasted over oak, with charred lemon and a green salsa verde.',
    price: '$32',
    marks: ['gf'],
  },
  {
    icon: 'fish',
    title: 'Wood-fired octopus',
    text: 'Tender from a slow braise, crisped on the grill, over smoked paprika potatoes.',
    price: '$19',
    marks: ['gf'],
  },
  {
    icon: 'bread-slice',
    title: 'Hearth bread and cultured butter',
    text: 'Our sourdough, baked each afternoon in the oven the fire heats, with sea salt butter.',
    price: '$8',
    marks: ['v'],
  },
  {
    icon: 'carrot',
    title: 'Fire-blistered carrots',
    text: 'Harissa honey, thick yogurt and toasted seeds, from Hollow Creek Farm.',
    price: '$12',
    marks: ['v', 'gf'],
  },
  {
    icon: 'drumstick-bite',
    title: 'Dry-aged ribeye for two',
    text: 'Thirty-two ounces, cooked over coals and rested, with bone marrow butter.',
    price: '$96',
    marks: ['gf'],
  },
  {
    icon: 'cheese',
    title: 'Burnt honey cheesecake',
    text: 'A deeply caramelized Basque cheesecake, with a spoon of honey from the harbor hives.',
    price: '$12',
    marks: ['v'],
  },
];

export const DINNER: MenuSection[] = [
  {
    title: 'To start',
    note: 'Good for sharing',
    icon: 'bread-slice',
    dishes: [
      {
        name: 'Hearth bread and cultured butter',
        text: 'Sourdough from the fire oven, sea salt butter.',
        price: '$8',
        marks: ['v'],
      },
      {
        name: 'Coal-roasted beets',
        text: 'Whipped feta, pistachio dukkah, blood orange.',
        price: '$14',
        marks: ['v', 'gf', 'n'],
      },
      {
        name: 'Wood-fired octopus',
        text: 'Smoked paprika potatoes, preserved lemon aioli.',
        price: '$19',
        marks: ['gf'],
      },
      {
        name: 'Harbor oysters, half dozen',
        text: 'Mignonette, grilled lemon, hot sauce from the kitchen.',
        price: '$21',
        marks: ['gf'],
      },
    ],
  },
  {
    title: 'From the hearth',
    note: 'Cooked over oak and apple wood',
    icon: 'fire-flame-curved',
    dishes: [
      {
        name: 'Ember-roasted half chicken',
        text: 'Charred lemon, salsa verde, pan juices.',
        price: '$32',
        marks: ['gf'],
      },
      {
        name: 'Line-caught halibut',
        text: 'Clams, leeks, cider butter sauce.',
        price: '$36',
        marks: ['gf'],
      },
      {
        name: 'Hand-cut tagliatelle',
        text: 'Wild mushrooms, brown butter, aged pecorino.',
        price: '$26',
        marks: ['v'],
      },
      {
        name: 'Smoked squash and farro',
        text: 'Chili crisp, toasted seeds, herb oil.',
        price: '$24',
        marks: ['vg', 'v'],
      },
    ],
  },
  {
    title: 'For the table',
    note: 'For two or more, about 40 minutes',
    icon: 'people-group',
    dishes: [
      {
        name: 'Dry-aged ribeye for two',
        text: '32 oz, bone marrow butter, two sides.',
        price: '$96',
        marks: ['gf'],
      },
      {
        name: 'Whole grilled sea bream',
        text: 'Fennel, capers, grilled bread.',
        price: '$58',
      },
    ],
  },
  {
    title: 'Sides',
    note: 'Each one feeds two',
    icon: 'carrot',
    dishes: [
      {
        name: 'Fire-blistered carrots',
        text: 'Harissa honey, yogurt, seeds.',
        price: '$12',
        marks: ['v', 'gf'],
      },
      {
        name: 'Charred broccolini',
        text: 'Chili, garlic, toasted crumbs.',
        price: '$11',
        marks: ['vg', 'v'],
      },
      {
        name: 'Crushed potatoes',
        text: 'Rosemary, beef fat, flaky salt.',
        price: '$10',
        marks: ['gf'],
      },
    ],
  },
];

export const BRUNCH: MenuSection[] = [
  {
    title: 'From the oven',
    note: 'Saturday and Sunday mornings',
    icon: 'egg',
    dishes: [
      {
        name: 'Shakshuka in cast iron',
        text: 'Two eggs, peppers, feta, hearth bread.',
        price: '$16',
        marks: ['v'],
      },
      {
        name: 'Smoked salmon toast',
        text: 'Cream cheese, pickled shallot, dill.',
        price: '$17',
      },
      {
        name: 'Ricotta pancakes',
        text: 'Roasted plums, whipped butter, maple.',
        price: '$15',
        marks: ['v'],
      },
      {
        name: 'The brunch burger',
        text: 'Fried egg, aged cheddar, fries.',
        price: '$19',
      },
    ],
  },
];

export const DRINKS: MenuSection[] = [
  {
    title: 'Cocktails',
    note: "Made at the bar with the kitchen's syrups",
    icon: 'martini-glass-citrus',
    dishes: [
      {
        name: 'Smoke and citrus',
        text: 'Mezcal, blood orange, rosemary smoke.',
        price: '$15',
      },
      {
        name: 'Harbor spritz',
        text: 'Bitter aperitivo, sparkling wine, grapefruit.',
        price: '$13',
      },
      {
        name: 'Hearth old fashioned',
        text: 'Rye, burnt maple, orange oil.',
        price: '$16',
      },
    ],
  },
  {
    title: 'Zero proof',
    note: 'Everything the bar makes, none of the alcohol',
    icon: 'lemon',
    dishes: [
      {
        name: 'Garden tonic',
        text: 'Cucumber, basil, house tonic.',
        price: '$8',
      },
      {
        name: 'Smoked cherry soda',
        text: 'Our cherries, a little smoke, lime.',
        price: '$7',
      },
    ],
  },
];

/** The wines by the glass and the bottle: kind, name, glass, bottle. */
export const WINES: [string, string, string, string][] = [
  ['Sparkling', 'Pet-nat rosé, Ellery Valley', '$13', '$58'],
  ['White', 'Dry riesling, Cold Spring Hills', '$12', '$52'],
  ['White', 'Chenin blanc, Larch Bend', '$14', '$62'],
  ['Orange', 'Skin-contact pinot gris, Marrow Creek', '$15', '$66'],
  ['Red', 'Gamay, Fernside Cellars', '$13', '$56'],
  ['Red', 'Syrah, Old Quarry Vineyard', '$16', '$72'],
];

export const DESSERT: MenuSection[] = [
  {
    title: 'Sweet things',
    note: 'From Junie, our pastry chef',
    icon: 'ice-cream',
    dishes: [
      {
        name: 'Burnt honey cheesecake',
        text: 'Basque-style, harbor honey.',
        price: '$12',
        marks: ['v'],
      },
      {
        name: 'Dark chocolate pot',
        text: 'Smoked sea salt, crème fraîche.',
        price: '$11',
        marks: ['v', 'gf'],
      },
      {
        name: 'Ember-roasted pear',
        text: 'Oat crumble, vanilla ice cream.',
        price: '$11',
        marks: ['v'],
      },
      {
        name: 'Sorbet, three scoops',
        text: 'Whatever the fruit is doing this week.',
        price: '$9',
        marks: ['vg', 'v', 'gf'],
      },
    ],
  },
];

export const STATS: Figure[] = [
  { icon: 'calendar', value: 'Since 2015', label: 'on Quayside Row' },
  {
    icon: 'temperature-high',
    value: '900°F',
    label: 'at the heart of the hearth',
  },
  { icon: 'tractor', value: '14 farms', label: 'within forty miles' },
  { icon: 'star', value: '4.8 of 5', label: 'from 2,310 guests' },
];

export const QUOTES: Quote[] = [
  {
    quote:
      'We came for an anniversary and sat at the counter. Maren talked us through every course while the fire roared two feet away.',
    name: 'Nadia Pereira',
    role: 'Dined in November',
  },
  {
    quote:
      'The ribeye for two is the best thing I have eaten this year, and the burnt honey cheesecake is a close second.',
    name: 'Owen Hartley',
    role: 'A regular since 2019',
  },
  {
    quote:
      'They made my gluten-free sister feel completely looked after, from the bread to the dessert. We will be back.',
    name: 'Grace Mbeki',
    role: 'Dined in October',
  },
];

export const PRESS: Wordmark[] = [
  { icon: 'newspaper', name: 'The Ledger' },
  { icon: 'utensils', name: 'Coastline' },
  { icon: 'book-open', name: 'The Weekly' },
  { icon: 'bookmark', name: 'Supper' },
  { icon: 'pen-nib', name: 'Salt Review' },
  { icon: 'award', name: 'Fork & Field' },
];

export const TEAM = [
  {
    name: 'Maren Castillo',
    role: 'Chef and co-owner',
    text: 'Cooked in harbor kitchens for fifteen years before lighting the hearth here in 2015.',
  },
  {
    name: 'Theo Lindqvist',
    role: 'Co-owner, wine and events',
    text: 'Runs the room and the cellar, and plans every private dinner himself.',
  },
  {
    name: 'Junie Park',
    role: 'Pastry chef',
    text: 'Bakes the bread each afternoon, and the cheesecake everyone asks about.',
  },
];

/**
 * The week, Sunday first as Date's getDay counts it: the day, dinner's open
 * and close as `HH:MM`, null when shut, and brunch's hours where it's served.
 */
export const HOURS: [string, string | null, string | null, string?][] = [
  ['Sunday', '17:00', '21:30', '10:00 AM to 2:30 PM'],
  ['Monday', null, null],
  ['Tuesday', '17:00', '22:00'],
  ['Wednesday', '17:00', '22:00'],
  ['Thursday', '17:00', '22:00'],
  ['Friday', '17:00', '23:00'],
  ['Saturday', '17:00', '23:00', '10:00 AM to 2:30 PM'],
];

export const FAQ: Question[] = [
  {
    question: 'Do you take walk-ins?',
    answer:
      'Yes, at the bar and the counter, which we keep for walk-ins every night. The full menu is served there.',
  },
  {
    question: 'Is there a dress code?',
    answer:
      'No. Come as you are, whether that is straight off a boat or on your way to the theater.',
  },
  {
    question: 'Can you cook for allergies and diets?',
    answer:
      'Most dishes can be adapted, and the menu marks vegetarian, vegan, gluten-free and nut dishes. Tell us when you book.',
  },
  {
    question: 'Are children welcome?',
    answer:
      'Always. We have high chairs, a short kids menu and crayons, and early tables suit little ones best.',
  },
  {
    question: 'Can I bring my own wine?',
    answer:
      'Yes, for a $25 corkage fee a bottle, up to two bottles a table. We waive it if you also buy a bottle from our list.',
  },
  {
    question: 'Do you sell gift cards?',
    answer:
      'Yes, in any amount, at the host stand or by phone. They never expire.',
  },
];

export const SPACES = [
  {
    icon: 'wine-bottle',
    title: 'The Cellar Room',
    text: 'Our wine cellar under the dining room, lit by candles, with one long table.',
    capacity: 24,
    seated: 'Up to 24 seated',
    standing: '30 standing',
    from: '$1,200',
  },
  {
    icon: 'fire-burner',
    title: "The Chef's Counter",
    text: 'Twelve seats along the open kitchen, with a menu Maren cooks in front of you.',
    capacity: 12,
    seated: 'Up to 12 seated',
    standing: 'Counter only',
    from: '$900',
  },
  {
    icon: 'store',
    title: 'The whole restaurant',
    text: 'The dining room, bar and cellar, for weddings, launches and big birthdays.',
    capacity: 60,
    seated: 'Up to 60 seated',
    standing: '90 standing',
    from: '$6,500',
  },
];

/** The set menus, priced a guest. */
export const SET_MENUS: Plan[] = [
  {
    name: 'Hearth supper',
    icon: 'bowl-food',
    price: 75,
    blurb: 'Three courses, shared down the table.',
    features: [
      'Hearth bread and starters to share',
      'A choice of three mains',
      'Two sides for every four guests',
      'One dessert each',
    ],
  },
  {
    name: 'Harbor feast',
    icon: 'fire-flame-curved',
    price: 95,
    blurb: 'Our most booked: five courses, family style.',
    popular: true,
    features: [
      'Everything in the hearth supper',
      'Oysters and octopus to start',
      'Ribeye for the table',
      'Cheese course before dessert',
    ],
  },
  {
    name: "Chef's table",
    icon: 'kitchen-set',
    price: 140,
    blurb: 'Seven courses Maren plans with you.',
    note: 'Wine pairing $55 a guest',
    features: [
      'A menu written for your party',
      'Each course served by the chef',
      'A signed menu to take home',
    ],
  },
];

export const SEATS: Seat[] = [
  {
    value: 'room',
    title: 'Dining room',
    text: 'By the hearth, our main room',
    icon: 'fire-flame-curved',
  },
  {
    value: 'counter',
    title: "Chef's counter",
    text: 'Watch the kitchen, up to 4 guests',
    icon: 'kitchen-set',
    maxParty: 4,
  },
  {
    value: 'bar',
    title: 'The bar',
    text: 'The full menu, on high stools',
    icon: 'martini-glass-citrus',
  },
  {
    value: 'patio',
    title: 'Heated patio',
    text: 'Open again on April 1',
    icon: 'umbrella',
    closed: 'Closed for winter',
  },
];

export const OCCASIONS = [
  'Just dinner',
  'Birthday',
  'Anniversary',
  'Date night',
  'Business dinner',
  'Something else',
];

export const DIETS: DietNeed[] = [
  { label: 'Vegetarian', icon: 'leaf' },
  { label: 'Vegan', icon: 'seedling' },
  { label: 'Gluten-free', icon: 'wheat-awn-circle-exclamation' },
  { label: 'Nut allergy', icon: 'circle-exclamation' },
  { label: 'Shellfish allergy', icon: 'shrimp' },
  { label: 'Dairy-free', icon: 'cow' },
];

import { Content } from '@allxsmith/bestax-bulma';
import type { Store } from './blocks/app-download';
import type { Release } from './blocks/changelog';
import type { CompareGroup, Plan } from './blocks/pricing';
import type { SiteLink } from './blocks/site-navbar';
import type {
  Detail,
  HelpAnswer,
  PolicySection,
  Tool,
  TopicKey,
} from './types';

// Everything the site says. Rainpip, its people, its reviews and its numbers
// are invented.

export const APP = {
  name: 'Rainpip',
  hello: 'hello@rainpip.example',
  press: 'press@rainpip.example',
  privacy: 'privacy@rainpip.example',
  rating: 4.8,
};

export const NAV: SiteLink[] = [
  { label: 'Features', to: '/features' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'What’s new', to: '/whats-new' },
  { label: 'Help', to: '/help' },
];

/**
 * Where the app is sold. Rainpip is invented and has no store pages, so its
 * buttons say so. Give each store your app's `href` and they open it.
 */
export const STORES: Store[] = [
  { name: 'App Store', phone: 'iPhone' },
  { name: 'Google Play', phone: 'Android' },
];

export const FIGURES = [
  { value: '180,000', label: 'plants checked on every morning' },
  { value: '4.8', label: 'average rating on both stores' },
  { value: '4,100', label: 'species in the plant library' },
  { value: '38 million', label: 'reminders sent, on the right day' },
];

export const TOOLS: Tool[] = [
  {
    key: 'reminders',
    icon: 'bell',
    name: 'Reminders',
    short: 'Reminders',
    title: 'Reminders that know the weather',
    text: 'Each plant gets its own rhythm from the library, then Rainpip nudges it with the season and the forecast. Rain on the way? The balcony waits.',
    points: [
      'One list for the day, ticked off in a tap',
      'Quiet hours, so it never buzzes at dinner',
      'Snooze a plant for a day when the soil is still damp',
    ],
    screen:
      'Rainpip’s list for today: four plants with what each one needs, one of them done',
    tone: 'info',
  },
  {
    key: 'log',
    icon: 'book-open',
    name: 'Care log',
    short: 'Log',
    title: 'A care log for every plant',
    text: 'Watering, feeding, repotting and new leaves, kept per plant, so you can see what it liked last spring.',
    points: [
      'Soil moisture from your own notes',
      'Photos of each new leaf',
      'Export the log as a spreadsheet',
    ],
    screen:
      'Rainpip’s page for a fig named Olive, with its next watering and its care log',
    tone: 'warning',
  },
  {
    key: 'light',
    icon: 'lightbulb',
    name: 'Light meter',
    short: 'Light',
    title: 'A light meter in your pocket',
    text: 'Hold your phone where a plant will sit and Rainpip reads the light, then names the plants that will be happy there.',
    points: [
      'Works on any phone with a camera',
      'Saves each spot by room and window',
      'Warns you when a season dims a window',
    ],
    screen:
      'Rainpip’s light meter reading 1,850 lux, with the plants that suit the spot',
    tone: 'success',
  },
  {
    key: 'calendar',
    icon: 'calendar',
    name: 'Calendar',
    short: 'Calendar',
    title: 'The month at a glance',
    text: 'Every watering and feed on one calendar, with a streak to keep you honest.',
    points: [
      'Plan around a trip with away mode',
      'Share the calendar with your household',
      'Add it to the calendar app you use',
    ],
    screen:
      'Rainpip’s calendar for March, with the days to water and to feed marked',
    tone: 'link',
  },
];

export const DETAILS: Detail[] = [
  {
    icon: 'cloud-sun-rain',
    title: 'Weather-aware',
    text: 'Skips outdoor pots when rain is on the way, and waters more in a heat wave.',
  },
  {
    icon: 'suitcase-rolling',
    title: 'Away mode',
    text: 'Going away? It writes a care sheet for whoever is watering.',
  },
  {
    icon: 'people-roof',
    title: 'Shared plants',
    text: 'Split the watering with your household, and see who did what.',
  },
  {
    icon: 'table-cells-large',
    title: 'Home screen widgets',
    text: 'Today’s list on your home screen, ticked off without opening the app.',
  },
];

export const MORE_DETAILS: Detail[] = [
  {
    icon: 'camera',
    title: 'Leaf photos',
    text: 'A photo per new leaf, so you can watch a plant grow over a year.',
  },
  {
    icon: 'magnifying-glass',
    title: 'Plant library',
    text: '4,100 species with light, water and pet notes written by growers.',
  },
  {
    icon: 'moon',
    title: 'Quiet hours',
    text: 'Reminders hold until morning, and never buzz during dinner.',
  },
  {
    icon: 'file-export',
    title: 'Your data, yours',
    text: 'Export every plant and every log entry as a spreadsheet.',
  },
];

/** Midday light on one shelf, 3 feet back from an east window, in lux. */
export const WINDOW_LIGHT = [
  { month: 'Jan', lux: 700 },
  { month: 'Feb', lux: 1200 },
  { month: 'Mar', lux: 1850 },
  { month: 'Apr', lux: 2300 },
  { month: 'May', lux: 2650 },
  { month: 'Jun', lux: 2800 },
  { month: 'Jul', lux: 2700 },
  { month: 'Aug', lux: 2400 },
  { month: 'Sep', lux: 1950 },
  { month: 'Oct', lux: 1350 },
  { month: 'Nov', lux: 850 },
  { month: 'Dec', lux: 600 },
];

/** The least light the site's monstera grows in, on the same scale. */
export const MONSTERA_LUX = 1000;

export const SETUP: Detail[] = [
  {
    icon: 'magnifying-glass',
    title: 'Add your plants',
    text: 'Search 4,100 species, or pick the closest look.',
  },
  {
    icon: 'house',
    title: 'Say where they sit',
    text: 'Pick the room and the window, and the light meter does the rest.',
  },
  {
    icon: 'circle-check',
    title: 'Tick off the day',
    text: 'One tap when it’s done. Rainpip adjusts as the seasons turn.',
  },
];

/** How many gave each number of stars, five first. */
export const RATINGS = [18414, 2141, 428, 214, 215];

export const REVIEWS = [
  {
    title: 'Finally, a fern that lives',
    text: 'I have killed three ferns. The fourth is thriving, because Rainpip mists it with me every other morning.',
    who: 'Hana K.',
    where: 'iPhone, 2 weeks ago',
  },
  {
    title: 'It knew it would rain',
    text: 'Got a ping to skip the balcony tomatoes because of the afternoon rain. That is the moment I paid for Plus.',
    who: 'Tomasz W.',
    where: 'Android, 1 month ago',
  },
  {
    title: 'Our whole apartment uses it',
    text: 'Three of us share the plants and nobody double-waters anymore. The care sheet for when we travel is genius.',
    who: 'Amara O.',
    where: 'iPhone, 3 weeks ago',
  },
];

export const PLANS: Plan[] = [
  {
    name: 'Free',
    icon: 'seedling',
    price: 0,
    unit: 'forever',
    note: 'No card, no trial to end',
    blurb: 'For a few plants on one sill.',
    features: [
      'Up to 10 plants',
      'Reminders and the care log',
      'The full plant library',
    ],
  },
  {
    name: 'Plus',
    icon: 'leaf',
    price: 3.99,
    yearly: 29.99,
    note: 'Your first 7 days are free',
    blurb: 'For a home full of green.',
    features: [
      'Unlimited plants',
      'Light meter and weather',
      'Widgets and away mode',
      'Leaf photos and export',
    ],
    popular: true,
  },
  {
    name: 'Family',
    icon: 'people-roof',
    price: 5.99,
    yearly: 44.99,
    note: 'Your first 7 days are free',
    blurb: 'For a household that shares.',
    features: [
      'Everything in Plus',
      'Up to 6 people',
      'Shared plants and calendar',
      'Who watered what, and when',
    ],
  },
];

export const YEARLY_NOTE = 'Yearly saves 37%';

export const COMPARE: CompareGroup[] = [
  {
    icon: 'seedling',
    title: 'Plants',
    rows: [
      { label: 'Plants', values: ['10', 'Unlimited', 'Unlimited'] },
      { label: 'Reminders and care log', values: [true, true, true] },
      { label: 'Plant library', values: [true, true, true] },
    ],
  },
  {
    icon: 'cloud-sun-rain',
    title: 'Light and weather',
    rows: [
      { label: 'Light meter', values: [false, true, true] },
      { label: 'Weather-aware reminders', values: [false, true, true] },
      { label: 'Home screen widgets', values: [false, true, true] },
      { label: 'Away mode care sheet', values: [false, true, true] },
    ],
  },
  {
    icon: 'people-roof',
    title: 'Sharing',
    rows: [
      { label: 'People', values: ['1', '1', 'Up to 6'] },
      { label: 'Shared calendar', values: [false, false, true] },
    ],
  },
];

export const BILLING = [
  {
    question: 'How do I cancel?',
    answer:
      'In your phone’s subscription settings, under Rainpip. You keep Plus until the end of the period you paid for.',
  },
  {
    question: 'What happens to my plants if I go back to Free?',
    answer:
      'Nothing is deleted. Your first ten plants keep their reminders, and the rest wait, logs and all, until you upgrade again.',
  },
  {
    question: 'Can my family share one Plus plan?',
    answer:
      'That is what Family is for: up to six people, each with their own account, sharing plants and a calendar.',
  },
  {
    question: 'Do you offer refunds?',
    answer:
      'Refunds go through the store that billed you. We’ll back any request you make there.',
  },
];

export const RELEASES: Release[] = [
  {
    version: '3.2',
    date: '2026-03-03',
    title: 'The light meter',
    text: 'Hold your phone where a plant will sit, and Rainpip reads the light and names the plants that will be happy there.',
    changes: [
      {
        kind: 'new',
        text: 'Light meter, for Plus and Family, on any phone with a camera.',
      },
      {
        kind: 'new',
        text: 'Saved spots, by room and window, that the plant library checks against.',
      },
      {
        kind: 'improved',
        text: 'Reminders now move by a day when the soil was still damp last time.',
      },
      {
        kind: 'fixed',
        text: 'Widgets on Android no longer show yesterday’s list after midnight.',
      },
    ],
  },
  {
    version: '3.1',
    date: '2026-01-20',
    title: 'Away mode',
    text: 'Going away? Rainpip writes a care sheet for whoever is watering, and holds your reminders until you are home.',
    changes: [
      {
        kind: 'new',
        text: 'Away mode, with a care sheet to share as a link or a PDF.',
      },
      {
        kind: 'improved',
        text: 'The plant library has 600 more species, with pet notes for each.',
      },
      {
        kind: 'fixed',
        text: 'A streak no longer resets when a reminder is snoozed.',
      },
    ],
  },
  {
    version: '3.0',
    date: '2025-11-11',
    title: 'Weather-aware reminders',
    text: 'Rainpip now reads the forecast for outdoor pots, and waters more in a heat wave.',
    changes: [
      { kind: 'new', text: 'Weather for outdoor and balcony plants.' },
      { kind: 'new', text: 'Home screen widgets on iPhone and Android.' },
      {
        kind: 'improved',
        text: 'A new Today list, sorted by the room you are in.',
      },
    ],
  },
];

export const TOPICS: (Detail & { key: TopicKey })[] = [
  {
    key: 'start',
    icon: 'rocket',
    title: 'Getting started',
    text: 'Add plants, set rooms and your first reminders.',
  },
  {
    key: 'reminders',
    icon: 'bell',
    title: 'Reminders',
    text: 'Quiet hours, snoozing and the weather.',
  },
  {
    key: 'plants',
    icon: 'leaf',
    title: 'Plants and care',
    text: 'The library, the care log and the light meter.',
  },
  {
    key: 'billing',
    icon: 'credit-card',
    title: 'Plans and billing',
    text: 'Upgrading, canceling and refunds.',
  },
  {
    key: 'sharing',
    icon: 'people-roof',
    title: 'Sharing',
    text: 'Family plans and shared plants.',
  },
  {
    key: 'fixes',
    icon: 'screwdriver-wrench',
    title: 'Troubleshooting',
    text: 'Widgets, sync and notifications.',
  },
];

/** What people search the help center for most. */
export const SEARCHES = ['Quiet hours', 'Light meter', 'Cancel', 'Widgets'];

export const ANSWERS: HelpAnswer[] = [
  {
    topic: 'fixes',
    question: 'Why didn’t a reminder arrive?',
    answer:
      'Check that notifications are on for Rainpip in your phone’s settings, and that quiet hours aren’t covering the time. Low power mode can hold them too.',
    isPopular: true,
  },
  {
    topic: 'plants',
    question: 'How does the light meter work?',
    answer:
      'It reads the light through your camera, the way a photographer’s meter does. Hold the phone flat where the plant will sit, screen up.',
    isPopular: true,
  },
  {
    topic: 'start',
    question: 'Can I move my plants to a new phone?',
    answer:
      'Yes. Sign in on the new phone and everything comes across: plants, logs, photos and streaks.',
    isPopular: true,
  },
  {
    topic: 'reminders',
    question: 'Does Rainpip need my location?',
    answer:
      'Only roughly, for the weather, and only if you have outdoor plants. You can type a town instead.',
    isPopular: true,
  },
  {
    topic: 'sharing',
    question: 'How do I add someone to my plants?',
    answer:
      'On Family, open a plant, tap Share and pick a person. They see its reminders and log from then on.',
    isPopular: true,
  },
  {
    topic: 'start',
    question: 'What if I don’t know a plant’s name?',
    answer:
      'Pick the closest look in the library. Rainpip starts with that plant’s rhythm, and you can change the name later without losing the log.',
  },
  {
    topic: 'start',
    question: 'How do I set up rooms?',
    answer:
      'Tap Plants, then Rooms, and name one for each place a plant sits. Give each its windows, so Rainpip knows which way they face.',
  },
  {
    topic: 'reminders',
    question: 'How do quiet hours work?',
    answer:
      'Set a start and an end under Settings, Reminders. Anything due in between waits, and arrives as one list when quiet hours end.',
  },
  {
    topic: 'reminders',
    question: 'What happens when I snooze a plant?',
    answer:
      'It moves to tomorrow’s list, and the rest of its schedule moves with it. Snooze it often and Rainpip waters it less.',
  },
  {
    topic: 'plants',
    question: 'Why does a plant’s schedule change?',
    answer:
      'Plants drink less in winter and more in a warm spell, so the days between waterings stretch and shrink with the season.',
  },
  {
    topic: 'billing',
    question: 'How do I cancel Plus or Family?',
    answer:
      'In your phone’s subscription settings, under Rainpip. You keep your plan until the end of the period you paid for.',
  },
  {
    topic: 'billing',
    question: 'How do I switch from monthly to yearly?',
    answer:
      'In the app, open Settings, then Plan, and pick Yearly. The store takes what’s left of your month off the bill.',
  },
  {
    topic: 'sharing',
    question: 'Can someone help without a plan?',
    answer:
      'Yes. Away mode writes a care sheet as a link or a PDF, which anyone can open without an account.',
  },
  {
    topic: 'fixes',
    question: 'My widgets show an old list. What now?',
    answer:
      'Open the app once and the widgets catch up. If they fall behind again, take them off your home screen and add them back.',
  },
  {
    topic: 'fixes',
    question: 'Why is a plant missing on my other phone?',
    answer:
      'Pull down on the Plants list to sync. A plant added while a phone was offline shows up once that phone is back online.',
  },
];

export const NEEDS = [
  { icon: 'mobile-screen-button', label: 'iPhone', value: 'iOS 17 or later' },
  { icon: 'mobile', label: 'Android', value: '10 or later' },
  { icon: 'weight-hanging', label: 'Size', value: '38 MB' },
  { icon: 'language', label: 'Languages', value: '11' },
];

export const POLICY: PolicySection[] = [
  {
    id: 'collect',
    title: 'What we keep',
    body: 'Your plants, where they sit, your care log and the photos you take of them. Your email, so you can sign in on a new phone. That is the list.',
  },
  {
    id: 'not',
    title: 'What we never keep',
    body: (
      <Content mb="0">
        <ul>
          <li>Your contacts, and anything else on your phone.</li>
          <li>Where you are, beyond the town the weather needs.</li>
          <li>Anything for advertising. Rainpip shows no ads.</li>
        </ul>
      </Content>
    ),
  },
  {
    id: 'photos',
    title: 'Photos',
    body: 'Leaf photos stay on your phone unless you turn on backup. Backed-up photos are stored encrypted, and deleted with your account.',
  },
  {
    id: 'location',
    title: 'Location and weather',
    body: 'For outdoor plants we ask for an approximate location, rounded to about 6 miles, and send only that to our weather provider.',
  },
  {
    id: 'sharing',
    title: 'Sharing with people you choose',
    body: 'A shared plant is visible to the people you share it with, and nobody else. Remove someone and they lose it at once.',
  },
  {
    id: 'choices',
    title: 'Your choices',
    body: 'Export everything as a spreadsheet, or delete your account from Settings. Deleting removes your data within 30 days, backups included.',
  },
  {
    id: 'contact',
    title: 'Contact',
    body: (
      <>
        Questions about privacy go to{' '}
        <a href={`mailto:${APP.privacy}`}>{APP.privacy}</a>, and a person
        answers.
      </>
    ),
  },
];

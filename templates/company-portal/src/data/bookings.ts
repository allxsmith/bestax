import { ME } from './people';

/** What the meeting rooms are booked for today. Hours since midnight. */
export interface Booking {
  id: string;
  /** A room's id, or nothing for something that needs no room. */
  room: string;
  from: number;
  to: number;
  title: string;
  /** Who's in it, of the people the directory names. */
  who: string[];
  isMine?: boolean;
}

export const BOOKINGS: Booking[] = [
  {
    id: 'b1',
    room: 'studio/celadon',
    from: 11.5,
    to: 12.5,
    title: 'Glaze tests',
    who: ['ottoline-grieve', 'yusuf-kader'],
  },
  {
    id: 'b2',
    room: 'studio/celadon',
    from: 14,
    to: 15,
    title: 'Sales',
    who: ['noor-hadley', 'nadia-ferris', 'tomas-wray'],
  },
  {
    id: 'b3',
    room: 'studio/cobalt',
    from: 9.5,
    to: 11,
    title: 'Budget',
    who: ['pavel-hruska', 'delphine-achter'],
  },
  {
    id: 'b4',
    room: 'studio/cobalt',
    from: 13,
    to: 14,
    title: 'Interview',
    who: ['sinead-kilbourn'],
  },
  {
    id: 'b5',
    room: 'studio/oxblood',
    from: 10.5,
    to: 12,
    title: 'Design review',
    who: [ME, 'ramona-ejiofor', 'dashiell-pook'],
  },
  {
    id: 'b6',
    room: 'studio/oxblood',
    from: 15,
    to: 16.5,
    title: 'Kiln hall',
    who: ['dashiell-pook', 'halina-crowther', 'marnie-stroud'],
  },
  {
    id: 'b7',
    room: 'works/press',
    from: 13,
    to: 14,
    title: 'Firing plan',
    who: ['marnie-stroud', 'bram-ollerton'],
  },
  {
    id: 'b8',
    room: 'office/copper',
    from: 9,
    to: 11.5,
    title: 'Price list',
    who: ['arlo-pinnock'],
  },
  {
    id: 'b9',
    room: 'office/copper',
    from: 14,
    to: 16,
    title: 'Visitors',
    who: ['greta-holm', 'noor-hadley'],
  },
  {
    id: 'b10',
    room: 'office/ivory',
    from: 12,
    to: 13,
    title: 'Pensions',
    who: ['kofi-larbey'],
  },
  {
    id: 'b11',
    room: '',
    from: 12.5,
    to: 13,
    title: 'the lunch walk',
    who: [ME, 'esme-quarrie'],
  },
];

/** The day the rooms can be booked in, and the half hours of it. */
export const OPENS = 9;
export const SHUTS = 17;
export const HALVES = Array.from(
  { length: (SHUTS - OPENS) * 2 + 1 },
  (_, index) => OPENS + index / 2
);

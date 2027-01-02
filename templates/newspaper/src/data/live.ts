import type { ArtName } from '../composites/Art';

export interface Update {
  /** When it was written, such as `12:16`, which also names its place on the page. */
  time: string;
  title?: string;
  text: string;
  /** The same in a line, for the front page. */
  short: string;
  by: string;
  art?: ArtName;
  /** One of the day's turns, for a reader who wants only those. */
  isKey?: boolean;
}

/** Bridge day, the newest first. */
export const UPDATES: Update[] = [
  {
    time: '17:46',
    title: 'The bridge opens to boats at seven',
    text: 'The five boats that waited below it this afternoon go first. Ned Quillfoot has promised them a wave.',
    short: 'Boats get the bridge at seven. The five that waited go first.',
    by: 'Nerys Ablewhite',
    isKey: true,
  },
  {
    time: '17:43',
    text: 'The first car over was the vet’s. There was a goat in the back, and it was late for something.',
    short: 'The first car over was the vet’s, with a goat in it.',
    by: 'Tobin Marchwood',
  },
  {
    time: '17:31',
    title: 'Walt is on the bus',
    text: 'Walt Brannigan, who ran the ferry for the two years without a bridge, is riding back over on the 24. He has the front seat. The driver won’t take his fare.',
    short: 'Walt Brannigan is riding the bus. He has the front seat.',
    by: 'Tobin Marchwood',
    isKey: true,
  },
  {
    time: '17:22',
    title: 'The 24 is across',
    text: 'Three minutes after the span locked, the bus went over at walking pace. Every horn in the harbor is going.',
    short: 'The 24 is across. Every horn in the harbor is going.',
    by: 'Nerys Ablewhite',
    isKey: true,
  },
  {
    time: '17:04',
    text: 'The span is moving again, slowly. Ned Quillfoot has the lever.',
    short: 'The span is moving again, slowly.',
    by: 'Nerys Ablewhite',
  },
  {
    time: '16:15',
    text: 'Still on for five o’clock. The folding chairs are coming back.',
    short: 'Still on for five. The chairs are coming back.',
    by: 'Nerys Ablewhite',
  },
  {
    time: '15:20',
    text: 'Ned Quillfoot has been back to look at the jam jar. He’s asked if he can have the spoon when they’re finished with it.',
    short: 'The keeper has asked for the spoon back.',
    by: 'Nerys Ablewhite',
  },
  {
    time: '14:41',
    title: 'It was a teaspoon',
    text: 'Ruta Vennick came up the ladder with it in a jam jar. It had caught between the drive wheel and the rack.',
    short: 'It was a teaspoon. Engineers have it in a jar.',
    by: 'Nerys Ablewhite',
    art: 'bridge-gears',
    isKey: true,
  },
  {
    time: '13:30',
    text: 'A correction: we said six boats were waiting. There are five. The sixth is a mooring buoy with a hat on.',
    short: 'A correction: five boats are waiting, not six.',
    by: 'Nerys Ablewhite',
  },
  {
    time: '13:10',
    text: 'The divers are out. They say the round pier is sound and the trouble is above the water.',
    short: 'Divers are out of the water. The pier is sound.',
    by: 'Tobin Marchwood',
  },
  {
    time: '12:48',
    text: 'The ferry is running again, and it’s full. Walt Brannigan says he had only just sat down.',
    short: 'The ferry is running again, and it’s full.',
    by: 'Tobin Marchwood',
  },
  {
    time: '12:16',
    title: 'The bridge has stopped halfway',
    text: 'It turned for 50 seconds, groaned and stopped. Nobody is hurt. Boats are waiting below it.',
    short: 'The bridge has stopped halfway.',
    by: 'Nerys Ablewhite',
    art: 'swing-bridge:stuck',
    isKey: true,
  },
  {
    time: '12:15',
    text: 'It’s turning!',
    short: 'It’s turning!',
    by: 'Nerys Ablewhite',
  },
  {
    time: '10:50',
    text: 'The raffle’s winners are lining up at the bus stop. One of them has brought a flask, and one has brought a flag.',
    short: 'Raffle winners are lining up at the bus stop.',
    by: 'Nerys Ablewhite',
  },
  {
    time: '09:30',
    text: 'In other news, the library will open on Sundays. The council voted 7 to 2 and then left rather quickly.',
    short: 'Library vote passes, 7 to 2.',
    by: 'Farah Lindqvist',
  },
  {
    time: '08:05',
    text: 'The first folding chairs are out on the quay. There is already some feeling about the third one from the left.',
    short: 'The first folding chairs are out on the quay.',
    by: 'Tobin Marchwood',
  },
  {
    time: '06:00',
    title: 'Good morning. It’s bridge day',
    text: 'The swing bridge turns at noon, all being well. We’ll be here from the kettle to the cake.',
    short: 'Good morning. It’s bridge day.',
    by: 'Nerys Ablewhite',
    art: 'swing-bridge:open',
    isKey: true,
  },
];

/** The updates that came in after the page was opened, in this demo's day. */
export const HELD = 2;

/** Where an update is on the live page. */
export const updateId = (update: Update) =>
  `at-${update.time.replace(':', '')}`;

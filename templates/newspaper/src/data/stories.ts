import type { ArtName } from '../composites/Art';
import { TODAY } from './paper';

export interface Story {
  slug: string;
  section: string;
  title: string;
  /** The line under the headline. */
  dek: string;
  by: string;
  /** When it ran, such as `2027-05-06T17:22`. */
  posted: string;
  art: ArtName;
  body: string[];
  /** A page of its own, in place of a story's. */
  path?: string;
}

const today = (time: string) => `${TODAY}T${time}`;

/** The story of the day, which was written again each time the day turned. */
export const BRIDGE = 'swing-bridge-reopens';
export const CHARTS_PATH = '/charts/two-years-without-a-bridge';

export interface Version {
  /** 1 for the first. */
  number: number;
  name: string;
  /** The hour it ran, such as `12:16`. */
  time: string;
  title: string;
  dek: string;
  art: ArtName;
  caption: string;
  /** What changed, for the list of versions. */
  change: string;
}

export const VERSIONS: Version[] = [
  {
    number: 1,
    name: 'First version',
    time: '06:00',
    title: 'The swing bridge comes back at noon. Here is what changes',
    dek: 'Buses, boats and the school run all go back to their old ways today, two years and 11 days after the bridge last turned.',
    art: 'swing-bridge:open',
    caption:
      'The bridge as it has stood since 2025, turned out of the way of the boats.',
    change: 'First version',
  },
  {
    number: 2,
    name: 'Second version',
    time: '09:18',
    title: 'Two and a half hours to go: crowds gather for the swing bridge',
    dek: 'The quay is filling up. The first bus over is the 24, and its seats went in a raffle.',
    art: 'swing-bridge:open',
    caption: 'The quay at nine this morning, with the best spots gone.',
    change: 'The crowd, and the raffle',
  },
  {
    number: 3,
    name: 'Third version',
    time: '12:16',
    title: 'The bridge sticks halfway, with the whole town watching',
    dek: 'It turned for 50 seconds, groaned and stopped. Nobody is hurt, and six boats are waiting below.',
    art: 'swing-bridge:stuck',
    caption: 'The bridge at 12:16 pm, a third of the way round.',
    change: 'The bridge stops; new headline',
  },
  {
    number: 4,
    name: 'Fourth version',
    time: '14:41',
    title: 'It was a teaspoon',
    dek: 'Engineers found it in the turning gear. The bridge keeper says it looks a lot like his.',
    art: 'bridge-gears',
    caption:
      'Where the teaspoon was found, between the drive wheel and the rack.',
    change: 'The cause is found',
  },
  {
    number: 5,
    name: 'Fifth version',
    time: '17:22',
    title: 'Second try: the bridge swings shut and the 24 bus is first across',
    dek: 'Five hours late and one teaspoon lighter, Wrenmouth has its bridge back. The ferry made its last trip at five.',
    art: 'swing-bridge:across',
    caption:
      'The 24 crosses at 5:22 pm. The seats went in a raffle that raised $3,140 for the lifeboat.',
    change: 'The bridge closes and the bus crosses',
  },
];

export const LATEST = VERSIONS.length;
/** The version the reader had open at 2:45 pm, which the demo starts from. */
export const LAST_READ = { version: 4, time: '14:45' };
export const CORRECTION = {
  time: '13:30',
  text: 'An earlier version said six boats were waiting. There were five.',
};

/** A paragraph, heading or picture, and the versions that had it. */
export interface Passage {
  kind?: 'heading' | 'picture';
  text: string;
  art?: ArtName;
  /** The first version with it. */
  from: number;
  /** The last, where a later one dropped it. */
  to?: number;
}

export const PASSAGES: Passage[] = [
  {
    from: 5,
    text: 'The old swing bridge closed across Wrenmouth harbor at 5:19 this evening, and three minutes later the number 24 bus drove over it with 31 people aboard and every horn in the harbor going.',
  },
  {
    from: 5,
    text: 'It was the second try. At noon, with what looked like the whole town on the quay, the bridge turned for 50 seconds, groaned and stopped halfway.',
  },
  {
    from: 4,
    to: 4,
    text: 'The thing that stopped Wrenmouth’s swing bridge, in front of most of Wrenmouth, was four and a half inches long and had been used to stir tea.',
  },
  {
    from: 3,
    to: 3,
    text: 'The swing bridge started its first turn in two years at 12:15 this afternoon. Fifty seconds later it groaned, shook its flag and stopped.',
  },
  {
    from: 3,
    to: 3,
    text: 'Nobody is hurt. The keeper, Ned Quillfoot, climbed down from his cabin by the ladder. Six boats are waiting below, and the number 24 is parked at the barrier with its engine off.',
  },
  {
    from: 2,
    to: 2,
    text: 'By nine this morning the front row of the quay was folding chairs, and the second row was people asking if anyone was sitting there.',
  },
  {
    from: 1,
    to: 2,
    text: 'At noon today the swing bridge turns for the first time since April 25, 2025, when a crack in its turning gear shut it and the town bought a ferry.',
  },
  {
    from: 1,
    to: 2,
    text: 'The first bus over will be the 24. Its 31 seats went in a raffle for the lifeboat, at two dollars a ticket.',
  },
  {
    from: 4,
    text: 'Engineers spent two hours underneath it. What they came up with fit in a shirt pocket.',
  },
  {
    from: 5,
    kind: 'picture',
    art: 'bridge-gears',
    text: 'Where the teaspoon was found, between the drive wheel and the rack.',
  },
  {
    from: 4,
    text: '“I won’t say whose it is,” said Ruta Vennick, who led the repair. Ned Quillfoot, the bridge keeper for 22 years, said it for her. “It’s the good one,” he said. “I’d wondered.”',
  },
  {
    from: 4,
    to: 4,
    text: 'A second try is set for five o’clock. Until then the ferry is running, and there is a line for it.',
  },
  {
    from: 5,
    text: 'Mr. Quillfoot was given the lever for the second try. He had his tea first, and stirred it with a pencil.',
  },
  { from: 1, kind: 'heading', text: 'What changes tomorrow' },
  {
    from: 1,
    text: 'The 24 and the 31 go back to their old routes from the first bus on Friday. Boats can ask for the bridge on the hour, except between 8 and 9 in the morning.',
  },
  {
    from: 5,
    text: 'The ferry made its last crossing at five. The town has not said what will happen to the boat.',
  },
];

export const passagesOf = (version: number) =>
  PASSAGES.filter(({ from, to = LATEST }) => from <= version && version <= to);

const newest = VERSIONS[LATEST - 1]!;

const ALL: Story[] = [
  {
    slug: BRIDGE,
    section: 'harbor',
    title: newest.title,
    dek: newest.dek,
    by: 'Nerys Ablewhite',
    posted: today(newest.time),
    art: newest.art,
    body: passagesOf(LATEST)
      .filter(passage => !passage.kind)
      .map(passage => passage.text),
  },
  {
    slug: 'the-ferryman-ties-up',
    section: 'harbor',
    title: 'After 41,000 crossings, the ferryman ties up',
    dek: 'Walt Brannigan carried the town over the water for two years. Tonight he goes home by bus.',
    by: 'Tobin Marchwood',
    posted: today('17:10'),
    art: 'ferry-crossing',
    body: [
      'Walt Brannigan tied up at the north steps at four minutes past five, looped the rope twice, and looked at it for a while. Then he looped it a third time.',
      'He took the job for one summer, in the week the swing bridge shut. He had retired from the fishing boats that spring and his wife had already bought the paint for the kitchen. The kitchen is still the old color.',
      'Two years on, he knows who gets seasick in a flat calm, whose dog needs the middle, and which of the school run has homework to finish. “You learn a town nine minutes at a time,” he said.',
      'He has been asked what he’ll do with his mornings. He says he’ll see who’s on the bus.',
    ],
  },
  {
    slug: 'nobody-should-lose-a-job-over-a-spoon',
    section: 'opinion',
    title: 'Nobody should lose a job over a spoon',
    dek: 'He kept that bridge greased for two years while nothing turned. Give him back his tea.',
    by: 'Jonah Pettibone',
    posted: today('15:30'),
    art: 'bridge-gears',
    body: [
      'For two years Ned Quillfoot climbed a ladder every morning to oil a bridge that did not move. Nobody asked him to. Nobody, as far as I can find in the accounts, thanked him either.',
      'You can’t spend that long in a small cabin with a kettle and keep every spoon. I have lost three this year, and I work at a desk.',
      'The council should write him a letter. It should say thank you, and it should come with a mug that has a lid.',
    ],
  },
  {
    slug: 'a-noon-opening-was-brave',
    section: 'opinion',
    title: 'A noon opening was brave. Ask for a rehearsal',
    dek: 'The council wanted a party. Next time, it should try the key in the lock the night before.',
    by: 'The Bell',
    posted: today('13:45'),
    art: 'swing-bridge:stuck',
    body: [
      'We were on the quay too, and we had cake. It was a good party right up to the moment it was a better story.',
      'Nobody was hurt and nothing broke that can’t be mended by teatime. But a bridge that has stood still for two years deserves one quiet turn at six in the morning, with nobody watching but the gulls.',
      'The library’s new Sunday hours start in June. We’d like somebody to check the key.',
    ],
  },
  {
    slug: 'who-won-the-seats',
    section: 'harbor',
    title: 'Who won the seats on the first bus over',
    dek: 'Thirty-one names came out of a fish box. One of them is four years old, and one is the man who sold the tickets.',
    by: 'Nerys Ablewhite',
    posted: today('10:55'),
    art: 'swing-bridge:open',
    body: [
      'The draw was done on Ferry Row last night with a clean fish box and a dirty one, and the clean one was for the names.',
      'The youngest winner is four and has asked to sit over the engine. The oldest is 91 and rode the first 24 to cross the bridge after its last repair, in 1963. She says it was late then as well.',
      'Ticket number 200 belongs to the man who sold it. He has offered it back twice, and been told twice not to be silly.',
      'The raffle raised $3,140 for the lifeboat.',
    ],
  },
  {
    slug: 'library-sundays',
    section: 'town',
    title: 'The library will open on Sundays from June',
    dek: 'The town council said yes this morning, and found the money for two more librarians.',
    by: 'Farah Lindqvist',
    posted: today('09:30'),
    art: 'council-chamber',
    body: [
      'Wrenmouth’s library will open from noon to five on Sundays, starting June 6, after the town council voted 7 to 2 this morning to pay for it.',
      'The money covers two more librarians and the heating. It comes out of what was put by for running the ferry next year, which the town no longer expects to need.',
      'The two who voted no said they were for the library and against the sums. Everyone else said they were for both. The vote was at 9:30, and the chamber was empty by 9:40, since there was somewhere else to be.',
      'Children under ten can still borrow as many books as they can carry to the desk in one go.',
    ],
  },
  {
    slug: 'keep-the-ferry',
    section: 'opinion',
    title: 'Keep the ferry. Yes, even now',
    dek: 'We learned to talk to each other on that boat. Bridges are quicker, and quieter.',
    by: 'Petra Sandoval',
    posted: today('05:45'),
    art: 'ferry-crossing',
    body: [
      'We learned to talk to each other on that boat. You can’t sit for nine minutes beside a man holding a cod and not find something to say.',
      'I am glad about the bridge. I have a sister on the other side and a car that needs the exercise. But I know the names of eleven people I would only have waved at, and I’d like to know the twelfth.',
      'So run it on weekends. Charge what it costs. Let it be slow on purpose, for the people who want to go that way and the people who want to be asked how their mother is.',
    ],
  },
  {
    slug: 'new-bus-times',
    section: 'town',
    title: 'Your bus, your stop: the new times from Friday',
    dek: 'The 24 and the 31 go back over the water, and eleven stops move with them.',
    by: 'Farah Lindqvist',
    posted: '2027-05-05T16:00',
    art: 'town-map',
    body: [
      'From the first bus on Friday the 24 crosses the bridge every 12 minutes until seven, and every 20 after that. The 31 follows it over and turns left for the clinic.',
      'Eleven stops move back to where they were in 2025. Ferry Row keeps its new shelter, because people like it, and because nobody could say whose it was.',
      'The trip from Bell Hill to the fish market takes about 11 minutes at its busiest. Around by Mill Road it has been taking 44.',
    ],
  },
  {
    slug: 'ropewalk-lane-limes',
    section: 'town',
    title: 'Forty new homes for Ropewalk Lane, and a fight over the trees',
    dek: 'Neighbors want the limes kept. The builder says half can stay.',
    by: 'Farah Lindqvist',
    posted: '2027-05-05T11:20',
    art: 'home-street',
    body: [
      'The plan for the old rope yard is 40 homes, a path to the creek and a row of ten lime trees, or a row of five. It depends who is holding the drawing.',
      'The limes went in when the yard did, more than a hundred years ago. The builder says five of them stand where the drains have to go. The neighbors say drains can turn corners.',
      'Nobody at Tuesday’s meeting spoke against the homes. Fourteen people spoke for the trees, and one of them brought a leaf.',
      'The council decides on May 20.',
    ],
  },
  {
    slug: 'seedlings-from-room-6',
    section: 'schools',
    title: 'Seedlings from Room 6 sell out by lunch',
    dek: 'Saltgate School raised enough for a greenhouse, and has a waiting list for tomatoes.',
    by: 'Clementine Osgood',
    posted: '2027-05-05T14:10',
    art: 'school-story:garden',
    body: [
      'Room 6 at Saltgate School put 240 seedlings on a table by the gate on Wednesday morning. By lunch there was a table.',
      'The class grew them under a borrowed lamp through the winter and wrote the labels themselves, which is why half the town is now growing “tomatos, be nice to them”.',
      'The $610 they made goes toward a greenhouse. The waiting list goes up on the gate on Monday.',
    ],
  },
  {
    slug: 'needle-cove-path',
    section: 'outdoors',
    title: 'The cliff path to Needle Cove is open again',
    dek: 'A new flight of steps, a rope rail, and the best view in the county for anyone with the knees for it.',
    by: 'Tobin Marchwood',
    posted: '2027-05-05T09:00',
    art: 'wild-places:sea-stacks',
    body: [
      'The path to Needle Cove shut in January when a piece of it left for the beach. It opened again on Wednesday, eleven feet further from the edge and 62 steps longer.',
      'Go at low tide and the stacks stand clear of the water. Go at high tide and bring a friend, since the last turn is narrow and somebody has to go first.',
      'The bench at the top was saved. It faces the wrong way, as it always has.',
    ],
  },
  {
    slug: 'nine-hours-of-library-talk',
    section: 'opinion',
    title: 'I sat through nine hours of library talk and came out cheerful',
    dek: 'Three meetings, two flasks of coffee, and one very good question about the returns box.',
    by: 'Farah Lindqvist',
    posted: '2027-05-05T07:30',
    art: 'reading-room',
    body: [
      'I have now heard every argument there is about opening a library on a Sunday, and I’m here to report that most of them were made kindly.',
      'People came with figures. People came with their grandchildren. One man came to ask why the returns box squeaks, was told, and stayed for the rest of it.',
      'A council meeting is a slow way to do anything. It’s also the only room in town where everyone has to let the other person finish.',
    ],
  },
  {
    slug: 'mill-creek-alders',
    section: 'outdoors',
    title: 'Three hundred alders for Mill Creek, planted by hand',
    dek: 'The roots will hold the bank. The planters would like a word about the mud.',
    by: 'Tobin Marchwood',
    posted: '2027-05-04T12:00',
    art: 'creek-grove',
    body: [
      'Forty people and one wheelbarrow put 300 alders along Mill Creek on Sunday, from the footbridge to the bend where the bank keeps falling in.',
      'Alders like wet feet and hold on tight, so in ten years the creek should stay where it is. In two, there should be enough shade for the trout.',
      'The barrow is still out there. If you find it, it belongs to the allotments.',
    ],
  },
  {
    slug: 'fair-parking',
    section: 'opinion',
    title: 'The fair should charge a dollar for the good parking',
    dek: 'It would pay for the second day, and for a sign that says which field is the bog.',
    by: 'Clementine Osgood',
    posted: '2027-05-04T08:00',
    art: 'fair-tent',
    body: [
      'Everyone knows there are two fields at the spring fair. One is flat and by the gate. The other one had a tractor in it until Tuesday.',
      'A dollar to park in the first would raise enough for the second day’s lights, and nobody who has lost a shoe in the other would call it dear.',
    ],
  },
  {
    slug: 'cafe-at-four',
    section: 'business',
    title: 'The café that opened at four for the bridge crew',
    dek: 'Ten weeks of bacon rolls before dawn. It is staying open early.',
    by: 'Clementine Osgood',
    posted: '2027-05-03T10:30',
    art: 'cafe-counter',
    body: [
      'The crew on the bridge started at half past four, so for ten weeks the café on Ferry Row started at four.',
      'It began with one urn and a promise to be quick. By the third week the fishing boats had found out, and then the night shift from the bakery, and then a man who just likes the quiet.',
      'The bridge crew has gone home. The café has done its sums and is keeping the hours, from Monday to Saturday, with a later start on Sundays “for everyone’s sake”.',
    ],
  },
  {
    slug: 'rowers-in-the-rail-shed',
    section: 'sport',
    title: 'Rowers swap the river for the rail shed, and win anyway',
    dek: 'With the harbor full of bridge, the crew trained indoors all winter. It didn’t seem to hurt.',
    by: 'Jonah Pettibone',
    posted: '2027-05-02T18:00',
    art: 'training-floor',
    body: [
      'Wrenmouth’s eight won Sunday’s spring regatta by a length and a half, having spent most of the winter going nowhere in a rail shed.',
      'The harbor was full of barges for the bridge, so the crew moved indoors with the machines and a borrowed heater. They rowed the distance to the next county and back, twice, and nobody got wet.',
      'They go back on the water this week. The coach would like it known that they’ll need to remember how to steer.',
    ],
  },
  {
    slug: 'a-letter-about-the-weathervane',
    section: 'culture',
    title: 'A letter to whoever keeps moving the weathervane on Bell Hill',
    dek: 'On Monday it pointed at the bakery. Now it points at the moon. We aren’t angry, we’d just like to meet you.',
    by: 'Petra Sandoval',
    posted: '2027-05-01T09:00',
    art: 'weathervane',
    body: [
      'Dear whoever you are: on Monday it pointed at the bakery. By Wednesday it was pointing at the vet, and on Friday night, I have to say, the moon was perfect.',
      'It’s bolted to a rock and it weighs as much as a piano. There must be two of you at least. I picture a married couple, out with a torch and a spanner, having a lovely time.',
      'The parks office has asked me to ask you to stop, since the sailing club has been getting lost. I have asked. Could it do the harbor next?',
    ],
  },
  {
    slug: 'how-a-swing-bridge-turns',
    section: 'harbor',
    title: 'How a swing bridge turns, drawn from below',
    dek: 'One motor, two cog wheels and a ring of 64 rollers, and why it takes two minutes and 40 seconds.',
    by: 'Jonah Pettibone',
    posted: '2027-05-01T08:00',
    art: 'bridge-gears',
    body: [
      'The bridge sits on a round stone pier in the middle of the harbor, like a plate on a stick. Both ends weigh the same, so it balances, and a motor no bigger than a car’s can turn it.',
      'The motor drives a small cog wheel. The small one walks round a big one, bolted to the pier, and takes the bridge with it. Underneath, 64 steel rollers carry the weight.',
      'A quarter turn takes two minutes and 40 seconds. It could go faster, but 198 feet of steel is easier to start than to stop.',
    ],
  },
  {
    slug: 'two-years-without-a-bridge',
    section: 'harbor',
    title: 'Two years without a bridge, in four charts',
    dek: 'A town split by 198 feet of water learned to plan around a boat. Here is what that cost, in minutes and in money.',
    by: 'Jonah Pettibone',
    posted: '2027-05-04T07:00',
    art: 'ferry-crossing',
    path: CHARTS_PATH,
    body: [
      'The ferry carried more people each summer, driving around took more than three times as long, and the line for the boat was longest on a Friday at five.',
    ],
  },
  {
    slug: 'the-ferry-was-for-one-summer',
    section: 'harbor',
    title: 'The ferry was meant to last one summer',
    dek: 'It had seats for 24, a borrowed horn, and a contract that ran out in September 2025.',
    by: 'Nerys Ablewhite',
    posted: '2027-04-29T12:00',
    art: 'ferry-crossing',
    body: [
      'The town bought the boat in a hurry, from a lake. It had 24 seats, a roof with a hole for a chimney it never had, and a horn borrowed from the lifeboat.',
      'The contract said one summer. It was renewed in September 2025, and again at New Year, and after that nobody can find the paper.',
      'In August 2026 it carried 39,700 people in a month, which is the whole town, four times.',
    ],
  },
  {
    slug: 'the-round-pier-is-sound',
    section: 'harbor',
    title: 'The round pier is sound, say the divers who sat on it for a week',
    dek: 'The stone under the swing bridge has moved less than the width of a pencil since 1911.',
    by: 'Nerys Ablewhite',
    posted: '2027-04-22T15:00',
    art: 'swing-bridge:open',
    body: [
      'Two divers spent a week at the foot of the bridge’s round pier with a tape measure and a very good lamp, and came up with good news.',
      'The stone has moved less than the width of a pencil since it was laid in 1911. There is weed on it, and a lobster, who has been left where he was.',
      'It was the last thing to check before the turning gear went back in.',
    ],
  },
  {
    slug: 'the-crane-is-up',
    section: 'town',
    title: 'The crane is up, and the new clinic is a month early',
    dek: 'A dry April put the walls ahead of the plan. The doors should open in October.',
    by: 'Farah Lindqvist',
    posted: '2027-05-03T15:45',
    art: 'building-site',
    body: [
      'The crane went up over the new clinic on Monday, a month before it was due, and a small crowd came out to watch it look at the view.',
      'April was the driest in nine years, so the walls are done and the roof can start. The clinic has six rooms for doctors, one for the nurse who does the knees, and a place to leave a pram.',
      'It should open in October. The 31 will stop at the door.',
    ],
  },
  {
    slug: 'spring-fair-second-day',
    section: 'culture',
    title: 'The spring fair adds a second day after last year’s lines',
    dek: 'Saturday for the animals, Sunday for the jam, and the band on both.',
    by: 'Clementine Osgood',
    posted: '2027-04-30T09:30',
    art: 'fair-tent',
    body: [
      'Last year the line for the big tent went out of the gate, over the road and round the church, and several people joined it thinking it was for something else.',
      'So this year there are two days, May 22 and 23. The animals are on Saturday and the jam is on Sunday, by request of the jam.',
      'The brass band plays both. They have been told there is only the one encore.',
    ],
  },
  {
    slug: 'saltgate-spring-concert',
    section: 'schools',
    title: 'Forty recorders, one triangle: Saltgate’s concert fills the hall',
    dek: 'The triangle came in exactly when it should have. There was a cheer.',
    by: 'Clementine Osgood',
    posted: '2027-04-28T19:30',
    art: 'school-story:concert',
    body: [
      'There were more people than chairs at Saltgate School’s spring concert, and more recorders than anyone had planned for.',
      'The second half belonged to the triangle, which is played by a boy in Room 3 who had counted 88 bars of rest on his fingers. He hit it once, on time, and got the biggest cheer of the night.',
      'The concert is on again on Friday for anyone who was stuck on the wrong side of the water.',
    ],
  },
  {
    slug: 'the-inn-is-not-closing',
    section: 'business',
    title: 'The inn on Ferry Row is not closing. It is moving the desk',
    dek: 'A sign in the window got out of hand. The inn has put up a second sign.',
    by: 'Clementine Osgood',
    posted: '2027-04-27T11:00',
    art: 'front-desk',
    body: [
      'The sign said “Everything must go”. It was meant to have “to the back room, while we paint” under it, and the tape gave out.',
      'By noon the inn had sold two armchairs, a coat stand and the brass bell off the desk. By one, it had been brought three cakes.',
      'The inn has been on Ferry Row for 70 years and would like everyone to know it’s staying. The bell’s new owner has offered to come in and ring it.',
    ],
  },
  {
    slug: 'kites-on-the-third-try',
    section: 'sport',
    title: 'The kite final is flown at last, on the third Saturday',
    dek: 'Rain stopped it once and a dead calm stopped it twice. Then the wind got up at ten past four.',
    by: 'Jonah Pettibone',
    posted: '2027-04-25T17:00',
    art: 'school-story:kites',
    body: [
      'It began on April 10 in the rain and ended on April 24 in a good stiff westerly, with a whole Saturday in between when nothing would leave the ground.',
      'Four kites were left in by then. They flew for 51 minutes without one coming down, and the judges, who had a train to catch, gave it to all four.',
      'There is one cup. It spends three months a year at each house, and the first of them has already polished it.',
    ],
  },
];

/** Every story on the site, the newest first. */
export const STORIES = [...ALL].sort((a, b) =>
  b.posted.localeCompare(a.posted)
);

const BY_SLUG = new Map(STORIES.map(story => [story.slug, story]));

export const storyOf = (slug: string | undefined) =>
  slug === undefined ? undefined : BY_SLUG.get(slug);

/** The stories with these slugs, in this order. */
export const storiesOf = (slugs: readonly string[]) =>
  slugs.flatMap(slug => BY_SLUG.get(slug) ?? []);

export const pathOf = (story: Pick<Story, 'slug' | 'path'>) =>
  story.path ?? `/stories/${story.slug}`;

export const inSection = (id: string) =>
  STORIES.filter(story => story.section === id);

/** What else to read after a story: its section's, then the newest. */
export const moreAfter = (story: Story, count: number) =>
  [
    ...inSection(story.section),
    ...STORIES.filter(other => other.section !== story.section),
  ]
    .filter(other => other.slug !== story.slug)
    .slice(0, count);

/** The stories with every word of a search in them. */
export function search(query: string): Story[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return STORIES.filter(story => {
    const text = [story.title, story.dek, story.by, ...story.body]
      .join(' ')
      .toLowerCase();
    return words.every(word => text.includes(word));
  });
}

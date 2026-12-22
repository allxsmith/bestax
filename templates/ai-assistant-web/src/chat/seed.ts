// What Skimstone's demo starts with: the models it offers, one person's
// projects, the starting points of a new chat, and the chats already in the
// list, each with its history and the thinking behind every reply. Every
// name, figure and file is made up.
import type { DemoPrompt, DemoReply, DemoTurn } from '../blocks/chat-demo';
import type { ProjectColor } from '../blocks/chat-sidebar';
import { chart, document, type Thought } from './parts.ts';

/** A reply with the thinking that led to it, and the model that wrote it. */
export interface SkimReply extends DemoReply {
  thinking?: Thought;
}

export interface SkimPrompt extends DemoPrompt {
  reply: SkimReply;
}

export type SkimTurn =
  | Extract<DemoTurn, { role: 'user' }>
  | (Extract<DemoTurn, { role: 'assistant' }> & { reply: SkimReply });

// ---- Models --------------------------------------------------------------

/** A model the picker offers: invented, each answering from the same script. */
export interface Model {
  id: string;
  name: string;
  icon: string;
  line: string;
  tag?: string;
  /** The plan it starts on, where it isn't on every plan. */
  plan?: string;
  /** Messages a Plus plan sends with it in each five-hour window. */
  cap: number;
  /** How quick and how deep it is, out of five, for the public pages. */
  speed: number;
  depth: number;
}

export const MODELS: Model[] = [
  {
    id: 'ripple',
    name: 'Ripple',
    icon: 'wind',
    line: 'Quick answers and short drafts',
    tag: 'Fastest',
    cap: 300,
    speed: 5,
    depth: 2,
  },
  {
    id: 'current',
    name: 'Current',
    icon: 'water',
    line: 'Everyday writing, research and numbers',
    cap: 150,
    speed: 4,
    depth: 4,
  },
  {
    id: 'headwater',
    name: 'Headwater',
    icon: 'mountain-sun',
    line: 'Thinks longest, for hard problems',
    tag: 'Deepest',
    plan: 'Plus',
    cap: 40,
    speed: 2,
    depth: 5,
  },
];

export const DEFAULT_MODEL = 'current';

export const modelById = (id: string) =>
  MODELS.find(model => model.id === id) ?? MODELS[1];

/**
 * When the window's caps refill, as the notices say it: about two hours
 * after the visit began, to the next ten minutes.
 */
export const REFILLS_AT = new Date(
  Math.ceil((Date.now() + 7_200_000) / 600_000) * 600_000
).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

/** What each model had sent in this window when the visit began. */
export const USED: Record<string, number> = {
  ripple: 12,
  current: 34,
  headwater: 40,
};

// ---- The person and their projects ----------------------------------------

export const PERSON = {
  name: 'Avery Okonjo',
  first: 'Avery',
  initials: 'AO',
  plan: 'Plus',
  team: 'Halyard Studio',
};

export type ProjectId = 'garden' | 'report' | 'spanish';

export interface Project {
  id: ProjectId;
  name: string;
  icon: string;
  color: ProjectColor;
  /** What every chat in it starts from. */
  instructions: string;
  files: { name: string; size: number }[];
}

export const PROJECTS: Project[] = [
  {
    id: 'garden',
    name: 'Garden plans',
    icon: 'seedling',
    color: 'success',
    instructions:
      'Answer for a small north-facing garden in a cool, wet climate. Suggest plants that are safe for cats, and say when to sow.',
    files: [
      { name: 'garden-plan.jpg', size: 1_200_000 },
      { name: 'seed-catalogue.pdf', size: 4_800_000 },
    ],
  },
  {
    id: 'report',
    name: 'Q4 report',
    icon: 'chart-column',
    color: 'primary',
    instructions:
      'Write for the studio’s partners: short sentences, figures in thousands, and what changed since Q3 first.',
    files: [
      { name: 'q4-brief.docx', size: 86_000 },
      { name: 'figures-q4.xlsx', size: 240_000 },
      { name: 'q3-deck.pdf', size: 3_100_000 },
    ],
  },
  {
    id: 'spanish',
    name: 'Spanish practice',
    icon: 'language',
    color: 'warning',
    instructions:
      'I’m around B1. Drill me in Spanish, correct me in English, and put the answers at the end.',
    files: [{ name: 'verbs-to-learn.txt', size: 2_400 }],
  },
];

// ---- Replies ---------------------------------------------------------------

const by = (model: string) => ({ model });

const SOURDOUGH: SkimReply = {
  metadata: by('Current'),
  thinking: {
    seconds: 11,
    text: [
      'They say the loaf spreads flat in the oven and the top tears open in big holes. That pattern fits over-proofing more than a weak starter, since a weak starter gives a dense, tight crumb instead.',
      'The kitchen matters: at 26 °C a dough can be ready two hours sooner than the recipe says. I’ll ask about the room, but give the likely causes first so they can try one tonight.',
      'Order: over-proofing, then shaping tension, then flour that drinks less water. Keep it short, with one test they can do: the poke test.',
    ],
  },
  text: `**Most likely, the dough rose for too long before it went in the oven.** Over-proofed dough has used up its strength, so it slumps and the gas escapes in big holes.

### Try these, one at a time

1. **Shape an hour sooner.** If your kitchen is warm, the overnight rise may be twice what the recipe means.
2. **Do the poke test.** Press a floured finger in: it should spring back slowly and leave a small dent.
3. **Build more tension when you shape**, so the skin holds the loaf up while it bakes.

How warm is your kitchen overnight? That tells us how much sooner to shape.`,
};

const KITCHEN: SkimReply = {
  metadata: by('Current'),
  thinking: {
    seconds: 4,
    text: [
      '25 °C is warm for an overnight rise. Most recipes assume about 21 °C, and fermentation runs roughly a third faster for every few degrees above that.',
      'So two fixes: shape sooner, or cool the dough. Give both, and a number for each.',
    ],
  },
  text: 'Then shape about **two hours sooner** than the recipe says, or put the dough somewhere cooler, near 20 °C, for the night. The fridge works too: shape in the evening, chill it overnight and bake it straight from cold.',
};

const SPENDING: SkimReply = {
  metadata: by('Current'),
  thinking: {
    seconds: 14,
    text: [
      'The export has a row per payment with a date, a category and an amount. I need the totals for October and November by category, then the difference.',
      'The receipt is from November 28: $86.40 at a grocer, and $38 of it is party food. That explains part of the rise in groceries, so say so.',
      'A grouped bar chart reads best for two months across five categories. Give the table first, then the chart, and keep the summary to two sentences.',
    ],
  },
  parts: [
    {
      text: `November came to **$929**, **$49 less** than October. Eating out fell the most; groceries went up, and the receipt explains part of it: $38 of it was the party on the 28th.

| Category | October | November | Change |
| --- | ---: | ---: | ---: |
| Groceries | $412 | $468 | +$56 |
| Eating out | $186 | $121 | −$65 |
| Transport | $132 | $140 | +$8 |
| Utilities | $98 | $104 | +$6 |
| Fun | $150 | $96 | −$54 |`,
    },
    chart({
      name: 'spending-oct-nov',
      title: 'Spending by category, October and November',
      note: 'Dollars, from spending-2026.csv',
      series: ['October', 'November'],
      rows: [
        { label: 'Groceries', values: [412, 468] },
        { label: 'Eating out', values: [186, 121] },
        { label: 'Transport', values: [132, 140] },
        { label: 'Utilities', values: [98, 104] },
        { label: 'Fun', values: [150, 96] },
      ],
    }),
  ],
  sources: [{ title: 'spending-2026.csv' }, { title: 'receipt-nov-28.jpg' }],
};

const FORMULA: SkimReply = {
  metadata: by('Ripple'),
  thinking: {
    seconds: 2,
    text: [
      'They want the Change column as a formula. November minus October, shown with a sign and a dollar. TEXT with a two-part format does that in every common sheet.',
    ],
  },
  text: `With October in \`B2\` and November in \`C2\`, put this in \`D2\` and fill it down:

\`\`\`excel
=TEXT(C2-B2, "+$#,##0;−$#,##0")
\`\`\``,
};

const LETTER_V1 = `Dear Mr Haldane,

I'm writing about the boiler at 14 Marsh Row, which has not worked
since December 11. We have had no heating or hot water for nine days.

I reported it by phone on December 11 and again on December 15.
Please confirm by Tuesday, December 22, when an engineer will come.

Yours sincerely,
Avery Okonjo
`;

const LETTER_V2 = `Dear Mr Haldane,

I'm writing about the boiler at 14 Marsh Row, which has not worked
since December 11. We have had no heating or hot water for nine days.

I reported it by phone on December 11 and again on December 15.
Please confirm by Tuesday, December 22, when an engineer will come.

If I haven't heard by then, I will arrange the repair myself and
send you the invoice, as the tenancy agreement allows in clause 9.

Yours sincerely,
Avery Okonjo
`;

const LETTER: SkimReply = {
  metadata: by('Current'),
  thinking: {
    seconds: 5,
    text: [
      'Nine days without heating in December is serious, so the letter should state the facts and the dates, then ask for one thing with a deadline.',
      'Firm but polite: no threats in the first draft, a clear date, and a line they can add if they want it stronger.',
    ],
  },
  parts: [
    { text: 'Here’s a draft you can send as it is or trim:' },
    document({
      path: 'letters/boiler-to-landlord.md',
      language: 'markdown',
      versions: [LETTER_V1],
      isNew: true,
    }),
    {
      text: 'It names both dates you rang, asks for one thing, and gives a deadline. Say the word and I’ll add what happens if the deadline passes.',
    },
  ],
};

const LETTER_FIRMER: SkimReply = {
  metadata: by('Current'),
  thinking: {
    seconds: 3,
    text: [
      'They want the stronger version. Add one paragraph: what they will do after the deadline, and the clause that lets them. Keep the tone level.',
    ],
  },
  parts: [
    { text: 'Added one paragraph, after the deadline:' },
    document({
      path: 'letters/boiler-to-landlord.md',
      language: 'markdown',
      versions: [LETTER_V1, LETTER_V2],
      isNew: true,
    }),
    {
      text: 'Check clause 9 says what I’ve assumed before you send it: I haven’t seen your agreement.',
    },
  ],
};

const PACKING: SkimReply = {
  metadata: by('Ripple'),
  thinking: {
    seconds: 3,
    text: [
      'Two nights, the coast, December. Cold wind and wet sand more than cold air. One bag each is plenty.',
      'Group it: wear, pack, and the three things people forget.',
    ],
  },
  text: `For two nights you need less than you think. One bag each:

- **Wear:** walking shoes, a waterproof, a warm layer under it.
- **Pack:** two tops, one spare pair of trousers, socks for three days, something for the evening.
- **Don’t forget:** a hat that stays on in wind, a torch for the path back, and a bag for wet things.

Want it as a checklist you can tick off?`,
};

const CHECKLIST: SkimReply = {
  metadata: by('Ripple'),
  thinking: {
    seconds: 2,
    text: ['Same list as tick boxes, shortest first so it fits a phone.'],
  },
  text: `- [ ] Waterproof
- [ ] Walking shoes
- [ ] Warm layer
- [ ] Two tops
- [ ] Spare trousers
- [ ] Socks, three pairs
- [ ] Hat for wind
- [ ] Torch
- [ ] Bag for wet things`,
};

const TOMATOES: SkimReply = {
  metadata: by('Current'),
  thinking: {
    seconds: 7,
    text: [
      'The project says north-facing, cool and wet, and the bed gets about four hours of sun. Big tomatoes won’t ripen there, but small cherry kinds can.',
      'The cat rule applies: tomato leaves are a problem for cats, so say so and suggest where to put the plants.',
    ],
  },
  text: `In four hours of sun, try the small cherry kinds: they ripen on less light than the big ones.

- **Start indoors** in late February, and plant out once nights stay above 10 °C.
- **Give them the warmest wall** you have, and a cover in a wet week.
- **Keep them out of the cat’s reach:** the leaves and stems can make a cat ill, so grow them up a frame rather than along the ground.

Expect a smaller crop than the packet shows. It’s still worth it.`,
  sources: [{ title: 'seed-catalogue.pdf', page: 14 }],
};

const COVER: SkimReply = {
  metadata: by('Current'),
  thinking: {
    seconds: 6,
    text: [
      'The opening line is specific and good. The second sentence repeats the job advert back at them, which every letter does.',
      'Suggest cutting it and moving the project with numbers up to second place.',
    ],
  },
  text: 'I’d keep the opening line and cut the second: it says what their advert already says. Move the rebrand you led, with its numbers, up into that place, and the letter starts with you instead of with them.',
};

const VERBS: SkimReply = {
  metadata: by('Ripple'),
  thinking: {
    seconds: 2,
    text: [
      'B1, drills in Spanish, corrections in English, answers at the end. Regular -er verbs in the preterite first, then two irregular ones.',
    ],
  },
  text: `Ayer comí, tú comiste, ella comió. Ahora tú:

1. Ayer yo ______ (beber) dos cafés.
2. ¿Tú ______ (aprender) algo nuevo?
3. Ella ______ (ir) al mercado.
4. Nosotros ______ (hacer) la cena.

*Answers: bebí, aprendiste, fue, hicimos.*`,
};

const SLIDES: SkimReply = {
  metadata: by('Headwater'),
  thinking: {
    seconds: 31,
    text: [
      'The brief asks for the year in one number, what changed since Q3, the three bets for next year and what we need from the partners. Twelve slides is the limit.',
      'Open on the number so the room knows where it stands. Then the change, with the cause beside each figure. Leave the asks for the end, one per slide.',
      'Check the figures file for the margin: the brief wants it beside revenue, and the Q3 deck left it out.',
    ],
  },
  text: `Twelve slides: open on the year in one number, then what changed.

1. The year in one number
2. What changed since Q3
3. Revenue, with margin beside it
4. Where the growth came from
5. What we stopped doing
6. Three bets for next year (three slides)
9. Risks, and who owns each
10. What we need from the partners (two slides)
12. One page to take away`,
  sources: [{ title: 'q4-brief.docx' }, { title: 'figures-q4.xlsx' }],
};

const SLIDES_CHECK: SkimReply = {
  metadata: by('Headwater'),
  thinking: {
    seconds: 38,
    text: [
      'Go through the brief line by line against the twelve slides. It asks for margin beside revenue, and an owner for every risk.',
      'Slide 4 has revenue alone. Slide 9 lists risks with no names. Everything else the brief asks for is there.',
    ],
  },
  text: `Two slides miss something the brief asks for:

- **Slide 4** has the revenue but not the margin the brief wants beside it.
- **Slide 9** names the risks but gives no owner for each one.`,
  sources: [{ title: 'q4-brief.docx' }],
};

const QUIZ: SkimReply = {
  metadata: by('Ripple'),
  thinking: {
    seconds: 3,
    text: [
      'A pub quiz wants questions most tables can argue about. Mix easy and hard, and keep each answer to a word or two.',
    ],
  },
  text: `1. Which river runs through the most capital cities? *The Danube.*
2. Which is longer, the Nile or the Amazon? *It depends who measures: both claims are made.*
3. Which river has a waterfall named after a queen? *The Zambezi.*
4. Which European river flows through a city of canals and into a lagoon? *None: that city stands in the lagoon itself.*
5. What do you call the place a river starts? *Its source, or headwaters.*`,
};

const QUIZ_MORE: SkimReply = {
  metadata: by('Ripple'),
  thinking: {
    seconds: 3,
    text: ['Ten more, harder ones mixed in, and no repeats of the first five.'],
  },
  text: `6. Which river crosses the equator twice? *The Congo.*
7. What is a river’s mouth called where it fans out into the sea? *A delta.*
8. Which river carved the largest canyon in North America? *The Colorado.*
9. What is the word for a stream that feeds a bigger river? *A tributary.*
10. Which river is sacred to more than a billion people? *The Ganges.*
11. Which sea does the Volga run into? *The Caspian.*
12. What is a bend in a river called? *A meander.*
13. Which river did armies famously cross in 49 BC? *The Rubicon.*
14. Which is the longest river in Europe? *The Volga.*
15. What do you call land a river floods? *A floodplain.*`,
};

/** What Skimstone says to anything the script doesn't know. */
export const FALLBACK: SkimReply = {
  thinking: {
    seconds: 3,
    text: [
      'This is the scripted demo, and the message isn’t one of the questions it has an answer for. Say so plainly, and point at what it can show.',
    ],
  },
  text: `This is a **scripted demo**, so I can only answer the questions it was written with. Nothing you type leaves your browser.

Try one of the starting points on a new chat, or open a chat from the list: each has a follow-up ready under its last reply.`,
};

/** What it says to a message with files, naming them. */
export const FILES_REPLY = (names: string[]): SkimReply => ({
  thinking: {
    seconds: 2,
    text: [
      `The message came with ${names.length === 1 ? 'a file' : `${names.length} files`}. In the demo nothing is uploaded, so say what a real reply would do with them.`,
    ],
  },
  text: `I can see **${names.join('**, **')}**, and in this demo ${names.length === 1 ? 'it stays' : 'they stay'} in your browser: nothing is uploaded and nothing is read.

With a real model behind it, Skimstone would read ${names.length === 1 ? 'the file' : 'each file'}, answer from what it says, and show which one each answer came from.`,
});

// ---- A new chat's starting points -------------------------------------------

export interface Starter {
  icon: string;
  verb: string;
  rest: string;
  prompt: SkimPrompt;
}

export const STARTERS: Starter[] = [
  {
    icon: 'suitcase-rolling',
    verb: 'Plan',
    rest: 'two nights by the coast',
    prompt: {
      icon: 'suitcase-rolling',
      prompt: 'What should I pack for two nights by the coast in December?',
      reply: PACKING,
    },
  },
  {
    icon: 'table',
    verb: 'Explain',
    rest: 'a spreadsheet formula',
    prompt: {
      icon: 'table',
      prompt:
        'I have October in column B and November in column C. Give me a sheet formula for the change, with a sign.',
      reply: FORMULA,
    },
  },
  {
    icon: 'envelope-open-text',
    verb: 'Draft',
    rest: 'a firm, polite letter',
    prompt: {
      icon: 'envelope-open-text',
      prompt:
        'The boiler’s been broken for nine days. Can you help me write to the landlord? Firm but polite.',
      reply: LETTER,
    },
  },
  {
    icon: 'lightbulb',
    verb: 'Work out',
    rest: 'why my sourdough is flat',
    prompt: {
      icon: 'lightbulb',
      prompt:
        'My sourdough rises well overnight but spreads flat in the oven and the top tears in big holes. What am I doing wrong?',
      reply: SOURDOUGH,
    },
  },
];

/** Follow-ups every chat can answer, beside its own. */
export const COMMON: SkimPrompt[] = [
  {
    icon: 'temperature-half',
    prompt: 'Our kitchen is about 25 °C overnight.',
    reply: KITCHEN,
  },
  {
    icon: 'list-check',
    prompt: 'Yes, as a checklist please.',
    reply: CHECKLIST,
  },
  {
    icon: 'gavel',
    prompt: 'Add what happens if the deadline passes.',
    reply: LETTER_FIRMER,
  },
  {
    icon: 'forward',
    prompt: 'Carry on from where you stopped.',
    reply: LETTER,
  },
];

// ---- The chats in the list ---------------------------------------------------

export interface SeedChat {
  id: string;
  title: string;
  projectId?: ProjectId;
  pinned?: boolean;
  /** The model it was last switched to. */
  modelId?: string;
  turns: SkimTurn[];
  /** What it answers to next, offered under its last reply. */
  prompts?: SkimPrompt[];
  /** A message held back by the rate limit, sent once the wait is over. */
  queued?: string;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The demo's chats, timed back from now so the list's days stay true. */
export function seedChats(now = Date.now()): SeedChat[] {
  const ago = (ms: number) => now - ms;
  return [
    {
      id: 'sourdough',
      title: 'Why my sourdough comes out flat',
      turns: [
        {
          role: 'user',
          text: STARTERS[3].prompt.prompt,
          at: ago(22 * MINUTE),
        },
        { role: 'assistant', reply: SOURDOUGH, at: ago(21 * MINUTE) },
      ],
      prompts: [COMMON[0]],
    },
    {
      id: 'spending',
      title: 'Spending, October vs November',
      pinned: true,
      turns: [
        {
          role: 'user',
          text: 'Here’s our spending export and yesterday’s grocery receipt. How did November compare with October? A chart would help.',
          files: [
            { name: 'spending-2026.csv', size: 18_000 },
            { name: 'receipt-nov-28.jpg', size: 412_000 },
          ],
          at: ago(3 * HOUR + 24 * MINUTE),
        },
        { role: 'assistant', reply: SPENDING, at: ago(3 * HOUR + 23 * MINUTE) },
        {
          role: 'user',
          text: 'Can you give me a sheet formula for the Change column?',
          at: ago(3 * HOUR + 22 * MINUTE),
        },
        { role: 'assistant', reply: FORMULA, at: ago(3 * HOUR + 22 * MINUTE) },
      ],
    },
    {
      id: 'landlord',
      title: 'Reply to the landlord about the boiler',
      turns: [
        {
          role: 'user',
          text: STARTERS[2].prompt.prompt,
          at: ago(5 * HOUR + 38 * MINUTE),
        },
        {
          role: 'assistant',
          reply: {
            metadata: by('Current'),
            thinking: LETTER.thinking,
            text: `Here’s a draft you can send as it is or trim:

> Dear Mr Haldane,
>
> I’m writing about the boiler at 14 Marsh Row, which has not worked since December 11. We have had no heating or hot water for nine days`,
          },
          error: {
            message: 'The connection dropped.',
            code: 'stream_interrupted',
          },
          at: ago(5 * HOUR + 37 * MINUTE),
        },
      ],
      prompts: [STARTERS[2].prompt, COMMON[3], COMMON[2]],
    },
    {
      id: 'trip',
      title: 'Two nights by the coast, packing',
      turns: [
        {
          role: 'user',
          text: STARTERS[0].prompt.prompt,
          at: ago(DAY + 2 * HOUR),
        },
        { role: 'assistant', reply: PACKING, at: ago(DAY + 2 * HOUR) },
      ],
      prompts: [COMMON[1]],
    },
    {
      id: 'tomatoes',
      title: 'Tomatoes for a shady bed',
      projectId: 'garden',
      turns: [
        {
          role: 'user',
          text: 'Which tomatoes could I grow in the bed by the back wall? It gets about four hours of sun.',
          at: ago(DAY + 4 * HOUR),
        },
        { role: 'assistant', reply: TOMATOES, at: ago(DAY + 4 * HOUR) },
      ],
    },
    {
      id: 'slides',
      title: 'Outline for the Q4 deck',
      projectId: 'report',
      pinned: true,
      modelId: 'headwater',
      turns: [
        {
          role: 'user',
          text: 'Outline the Q4 deck from the brief: twelve slides at most.',
          at: ago(2 * DAY + 3 * HOUR),
        },
        { role: 'assistant', reply: SLIDES, at: ago(2 * DAY + 3 * HOUR) },
        {
          role: 'user',
          text: 'Now check each slide against the brief and list anything that’s missing.',
          at: ago(2 * DAY + 2 * HOUR),
        },
        { role: 'assistant', reply: SLIDES_CHECK, at: ago(2 * DAY + 2 * HOUR) },
      ],
    },
    {
      id: 'cover',
      title: 'Cover letter for the studio job',
      turns: [
        {
          role: 'user',
          text: 'Here’s my cover letter. What would you change in the first paragraph?',
          files: [{ name: 'cover-letter.docx', size: 24_000 }],
          at: ago(4 * DAY),
        },
        { role: 'assistant', reply: COVER, at: ago(4 * DAY) },
      ],
    },
    {
      id: 'verbs',
      title: 'Past tense drills',
      projectId: 'spanish',
      turns: [
        {
          role: 'user',
          text: 'Drill me on the past tense: regular -er verbs, then two irregular ones.',
          at: ago(5 * DAY),
        },
        { role: 'assistant', reply: VERBS, at: ago(5 * DAY) },
      ],
    },
    {
      id: 'quiz',
      title: 'Pub quiz questions on rivers',
      turns: [
        {
          role: 'user',
          text: 'Write five pub quiz questions about rivers, with answers.',
          at: ago(6 * DAY),
        },
        { role: 'assistant', reply: QUIZ, at: ago(6 * DAY) },
      ],
      prompts: [
        {
          icon: 'plus',
          prompt: 'Give me ten more quiz questions about rivers.',
          reply: QUIZ_MORE,
        },
      ],
      queued: 'Give me ten more quiz questions about rivers.',
    },
  ];
}

/**
 * What the live demo says: Farbeam set up for Bramblecross Bikes, an
 * invented bike shop, with its handbook, returns policy, spring sale plan and
 * March bookings. The chat demo block plays it in the browser with no server,
 * so a starter prompt gets its scripted answer and anything else the
 * fallback.
 */
import type { DemoAction, DemoScript } from './blocks/chat-demo';

/** The members email the sale plan offers to send, which waits for a yes. */
const MEMBERS_EMAIL: DemoAction = {
  tool: 'send_email',
  title: 'Send an email',
  icon: 'paper-plane',
  fields: [
    { label: 'To', value: 'Members list, 1,240 people' },
    { label: 'Subject', value: 'Spring tune-ups, 20% off from 4 April' },
  ],
  body: 'Spring tune-ups are 20% off at Bramblecross Bikes, 4 to 12 April. Book a slot online or drop in, and we will have your bike back the same day.',
  confirm: 'Send it',
  doneNote: 'Sent to 1,240 people. In this demo, nothing was sent.',
  refusedNote: 'Not sent. You said no, so nothing went out.',
  done: "Sent. I've ticked the email off the plan, and I'll tell you how many members booked by Friday.",
  refused:
    "No problem, nothing went out. Ask again when you'd like to send it, or tell me what to change.",
};

export const SCRIPT: DemoScript = {
  name: 'Farbeam',
  icon: 'compass',
  workspace: 'Bramblecross Bikes · 4 docs',
  docs: [
    { title: 'Staff handbook.pdf', size: 2_400_000 },
    { title: 'Returns policy.pdf', size: 310_000 },
    { title: 'Spring sale plan.docx', size: 31_000 },
    { title: 'Bookings - March.csv', size: 84_000 },
  ],
  greeting:
    "Hi, I'm Farbeam. Here I'm set up for **Bramblecross Bikes**, a made-up bike shop, with its staff handbook, returns policy, spring sale plan and March bookings.\n\nAsk me anything about them, or try one of these.",
  prompts: [
    {
      icon: 'rotate-left',
      prompt: "What's our e-bike return window?",
      hint: 'Returns policy.pdf',
      reply: {
        text: 'E-bikes can come back within **30 days** of pickup, as long as:\n\n- the battery shows fewer than 20 charge cycles\n- it comes back with both keys and the charger\n\nAfter 30 days, offer a repair instead. Refunds go back to the card that paid.',
        sources: [
          { title: 'Returns policy.pdf', page: 2 },
          { title: 'Staff handbook.pdf', page: 14 },
        ],
      },
    },
    {
      icon: 'calendar-check',
      prompt: 'Plan the spring tune-up sale',
      hint: 'Spring sale plan.docx',
      reply: {
        text: "Here's a plan, from **Spring sale plan.docx** and last spring's notes:\n\n#### Spring tune-up sale, 4 to 12 April\n\n1. Book two extra mechanics for both Saturdays.\n2. Email the 1,240 people on the members list.\n3. Order 200 inner tubes and brake pads by 28 March.\n\nI've drafted the members email. I'll send it once you say yes:",
        sources: [{ title: 'Spring sale plan.docx' }],
        action: MEMBERS_EMAIL,
      },
    },
    {
      icon: 'chart-column',
      prompt: 'Which bikes sold best in March?',
      hint: 'Bookings - March.csv',
      reply: {
        text: 'From **Bookings - March.csv**:\n\n| Model | Sold | Revenue |\n| --- | --: | --: |\n| Harbor Commuter | 42 | $37,380 |\n| Gravel Fox | 31 | $46,190 |\n| Pip 20" | 27 | $9,450 |\n\nThe commuter sold the most, but the **Gravel Fox** brought in the most money.',
        sources: [{ title: 'Bookings - March.csv' }],
      },
    },
    {
      icon: 'database',
      prompt: 'Write a query for March tune-ups',
      hint: 'Bookings - March.csv',
      reply: {
        text: "Here's one for the bookings table, a count for each week:\n\n```sql\nselect date_trunc('week', booked_at) as week,\n       count(*) as tune_ups\nfrom bookings\nwhere service = 'tune-up'\n  and booked_at >= '2026-03-01'\n  and booked_at <  '2026-04-01'\ngroup by 1\norder by 1;\n```\n\nIt counts each tune-up once, in the week it was booked for.",
        sources: [{ title: 'Bookings - March.csv' }],
      },
    },
  ],
  emptyTitle: 'What can I find for you?',
  emptyText:
    "Farbeam answers from the shop's handbook, returns policy, sale plan and bookings, and shows where it found each answer.",
  fallback: {
    text: "This demo answers from a script, so it only knows the questions below. Farbeam itself answers anything your team's docs cover.",
  },
  files: names => ({
    text: `I can see **${names.join(', ')}**. This demo answers from a script, so it can't read files, but Farbeam reads PDFs, Word files, sheets and slides, and answers from them with the page it found each answer on.`,
  }),
  placeholder: 'Ask about returns, the sale or bookings',
  note: 'A scripted demo: what you type stays in your browser.',
};

// What the files in the demo's chats hold, for the page that opens when one
// is selected. Each is the part the reply read, made up to agree with it. A
// real app keeps the file itself and shows that.

export interface FileExcerpt {
  /** Which part of the file this is. */
  note: string;
  /** Its words, as Markdown, tables included. */
  text?: string;
  image?: { src: string; alt: string };
  /** Its words as they are, for a file that isn't Markdown. */
  code?: string;
  /** Where the file itself is, for one attached in the visit. */
  url?: string;
}

/** The one photo the demo's person attached. */
export const RECEIPT_PHOTO = `${import.meta.env.BASE_URL}receipt.svg`;

const EXCERPTS: Record<string, FileExcerpt> = {
  'spending-2026.csv': {
    note: 'The totals for October and November, by category',
    text: `| Category | October | November |
| --- | ---: | ---: |
| Groceries | $412 | $468 |
| Eating out | $186 | $121 |
| Transport | $132 | $140 |
| Utilities | $98 | $104 |
| Fun | $150 | $96 |`,
  },
  'receipt-nov-28.jpg': {
    note: 'The photo, as it was attached',
    image: {
      src: RECEIPT_PHOTO,
      alt: 'A paper receipt lying on a wooden table',
    },
  },
  'seed-catalog.pdf': {
    note: 'Page 14',
    text: `### Tomatoes for less sun

Small cherry kinds ripen on less light than the big ones. Sow indoors in late February, and plant out once nights stay above 10 °C, against the warmest wall you have.

*Keep the leaves and stems away from cats.*`,
  },
  'q4-brief.docx': {
    note: 'What the deck has to cover',
    text: `### Q4 deck, for the partners

Twelve slides at most.

- The year in one number
- What changed since Q3
- Revenue, with the margin beside it
- Three bets for next year
- Risks, with an owner for each one
- What we need from the partners`,
  },
  'figures-q4.xlsx': {
    note: 'The first sheet, in thousands of dollars',
    text: `| | Q3 | Q4 |
| --- | ---: | ---: |
| Revenue | 412 | 468 |
| Costs | 309 | 337 |
| Margin | 103 | 131 |`,
  },
  'cover-letter.docx': {
    note: 'The first paragraph',
    text: `I redrew the timetable at my own bus stop because nobody could read it, and the council kept it. You are looking for a designer who is organized and works well in a team. Last year I led a rebrand across 40 shops, on time and 8% under budget.`,
  },
};

/** What a file holds, for one of the demo's own; a file you attached has none. */
export const excerptOf = (name = ''): FileExcerpt | undefined =>
  Object.hasOwn(EXCERPTS, name) ? EXCERPTS[name] : undefined;

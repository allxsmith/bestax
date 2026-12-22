// What a reply carries beside its markdown: the thinking that led to it, a
// chart drawn from figures it worked out, and a document it wrote. The
// scripted replies send the last two as the chat demo's data parts, and a
// real server route sends them as the AI SDK's `data-chart` and
// `data-document` chunks. Thinking is bestax-ai's own reasoning part.
import type { ChatMessage, ScriptedChunk } from '@allxsmith/bestax-ai';
import type { DemoData } from '../blocks/chat-demo';

/** The thinking behind a reply, a paragraph at a time, and how long it took. */
export interface Thought {
  text: string[];
  seconds: number;
}

/** Figures a reply worked out, for a bar chart: a value per series in each row. */
export interface ChartData {
  /** The file's name, without its extension, when it's downloaded. */
  name: string;
  title: string;
  note: string;
  series: string[];
  rows: { label: string; values: number[] }[];
}

/** A document a reply wrote, with each version of it, for the side panel. */
export interface DocumentData {
  path: string;
  language: string;
  versions: string[];
  isNew?: boolean;
}

export const chart = (data: ChartData): DemoData => ({ name: 'chart', data });

export const document = (data: DocumentData): DemoData => ({
  name: 'document',
  data,
});

/** A chart's figures as a CSV file's text. */
export function chartCsv({ series, rows }: ChartData) {
  // A label that starts as a formula would run in a spreadsheet, so it gets
  // a quote mark in front, which a spreadsheet reads as "this is text".
  const safe = (cell: string) =>
    /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell;
  const line = (cells: (string | number)[]) =>
    cells
      .map(cell => {
        if (typeof cell !== 'string') return cell;
        const text = safe(cell);
        return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
      })
      .join(',');
  return [
    line(['Category', ...series]),
    ...rows.map(row => line([row.label, ...row.values])),
  ].join('\n');
}

/** How many empty chunks follow each word of thinking, to pace it. */
const PAUSE = 3;

let next = 0;

/**
 * A reply's thinking as the AI SDK's reasoning chunks, a word at a time with
 * a pause after each, so it takes about as long as reading it does.
 */
export function thinkingChunks(thought: Thought): ScriptedChunk[] {
  const id = `thinking-${++next}`;
  const words = thought.text.join('\n\n').match(/\s*\S+\s*/g) ?? [];
  return [
    { type: 'reasoning-start', id },
    ...words.flatMap(delta => [
      { type: 'reasoning-delta', id, delta },
      ...Array.from({ length: PAUSE }, () => ({
        type: 'reasoning-delta',
        id,
        delta: '',
      })),
    ]),
    { type: 'reasoning-end', id },
  ];
}

/** A stored reply with its thinking in front, as long as the script says it took. */
export function withThinking(
  message: ChatMessage,
  thought: Thought | undefined
): ChatMessage {
  if (!thought || message.role !== 'assistant') return message;
  const endedAt = message.createdAt ?? 0;
  return {
    ...message,
    parts: [
      {
        id: `${message.id}-thinking`,
        type: 'reasoning',
        text: thought.text.join('\n\n'),
        state: 'done',
        startedAt: endedAt - thought.seconds * 1000,
        endedAt,
      },
      ...message.parts,
    ],
  };
}

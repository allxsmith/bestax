import { Terminal, type Line } from './Terminal';

const COMMAND: Line = [
  { content: 'tapewright diff 7f3a ' },
  { content: '--explain', type: 'keyword' },
];

const OUTPUT: Line[] = [
  [
    { content: 'ignored  created_at   ' },
    {
      content: 'changes on every request (18,402 of 18,402)',
      type: 'comment',
    },
  ],
  [
    { content: 'ignored  request_id   ' },
    { content: 'unique per request', type: 'comment' },
  ],
];

/** Why the diff left two fields out. */
export function ExplainOutput() {
  return <Terminal title="Why it's noise" command={COMMAND} output={OUTPUT} />;
}

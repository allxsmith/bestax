import type { Agent } from '../agents';

/** Where to see to an agent: its question, its run, or how it's set up. */
export const placeOf = ({ id, state, question }: Agent) =>
  state === 'stuck'
    ? `/runs/${id}`
    : question
      ? `/waiting/${id}`
      : state === 'later' || state === 'off'
        ? `/agents/${id}`
        : `/runs/${id}`;

/** The pages, as the bar across the top has them. */
export const PAGES = [
  { to: '/', name: 'The line', icon: 'train' },
  { to: '/waiting', name: 'Waiting for you', icon: 'bell' },
  { to: '/agents', name: 'Agents', icon: 'table-list' },
  { to: '/looking-back', name: 'Looking back', icon: 'chart-column' },
  { to: '/log', name: 'Log', icon: 'clock-rotate-left' },
  { to: '/house-rules', name: 'House rules', icon: 'scale-balanced' },
];

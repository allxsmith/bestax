/** The resume as a log: newest first, with side projects and school as branches. */
import { isIn, type Pick } from './pick';
import { RESUME } from './resume';
import { slug, years } from './words';

/** 0 is work, 1 is side projects and 2 is school. */
export type Lane = 0 | 1 | 2;

export interface Commit {
  id: string;
  hash: string;
  text: string;
  when: string;
  lane: Lane;
  isNow: boolean;
}

/** Seven letters that look the part, always the same for the same words. */
function hashOf(text: string) {
  let hash = 2166136261;
  for (const letter of text)
    hash = Math.imul(hash ^ letter.codePointAt(0)!, 16777619);
  return (hash >>> 0).toString(16).padStart(8, '0').slice(0, 7);
}

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export function historyFor(pick: Pick): Commit[] {
  // `order` puts a job before the project begun in the same year.
  const made: (Omit<Commit, 'hash' | 'isNow'> & { isNow?: boolean } & {
    order: number;
  })[] = [
    ...RESUME.work.map(job => ({
      id: slug(`${job.at} ${job.from}`),
      text: `${job.at}: ${job.log ?? lower(job.role)}`,
      when: years(job),
      lane: 0 as const,
      isNow: job.to === 'now',
      order: job.from + (job.to === 'now' ? 1000 : 0.2),
    })),
    ...RESUME.projects.filter(isIn(pick)).map(project => ({
      id: slug(project.name),
      text: `${project.name}: ${project.log}`,
      when: String(project.since),
      lane: 1 as const,
      order: project.since + 0.1,
    })),
    ...RESUME.school.flatMap(each => [
      {
        id: slug(`${each.at} ${each.from} done`),
        text: 'Merge school into work',
        when: String(each.to),
        lane: 0 as const,
        order: each.to + 0.05,
      },
      {
        id: slug(`${each.at} ${each.from}`),
        text: `${each.at}: ${each.what}`,
        when: years(each),
        lane: 2 as const,
        order: each.to,
      },
    ]),
    {
      id: 'first',
      text: RESUME.first.what,
      when: String(RESUME.first.year),
      lane: 0 as const,
      order: RESUME.first.year,
    },
  ];
  return made
    .sort((a, b) => b.order - a.order)
    .map(({ id, text, when, lane, isNow = false }) => ({
      id,
      text,
      when,
      lane,
      isNow,
      hash: id === 'first' ? '0000001' : hashOf(text),
    }));
}

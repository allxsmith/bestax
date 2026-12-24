export type LessonKind = 'video' | 'read' | 'practice';

/** The drawing a lesson's player shows. Each builds up as its chapters go by. */
export type FigureKind =
  'noon' | 'horizon' | 'sextant' | 'arc' | 'globe' | 'polaris' | 'chart';

/** A chapter of a video: its name, and what's said in it, which the captions show. */
export interface Chapter {
  title: string;
  says: string;
}

export interface Lesson {
  slug: string;
  title: string;
  minutes: number;
  kind: LessonKind;
  /** Whether it can be watched before enrolling. */
  free?: boolean;
  /** What it's about, over the page. */
  lead: string;
  figure?: FigureKind;
  chapters?: Chapter[];
  /** For a reading: its words, each with what it means. */
  terms?: { term: string; means: string }[];
  /** The rule to take away. */
  rule?: { title: string; text: string };
}

export interface Part {
  title: string;
  line: string;
  lessons: Lesson[];
}

export type PlanKey = 'own' | 'feedback' | 'crew';

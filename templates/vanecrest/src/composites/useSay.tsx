import { useState, type ReactElement } from 'react';
import { StatusRegion } from '@allxsmith/bestax-bulma';

type Line = { id: string; text: string };
const textOf = (line: Line) => line.text;

/**
 * Says a line to screen readers: what a change did, or why it was refused.
 * Render the region from the start, somewhere the change itself doesn't take
 * away. Saying the same line again reads it again.
 */
export function useSay(): [say: (text: string) => void, region: ReactElement] {
  const [lines, setLines] = useState<Line[]>([]);
  const say = (text: string) =>
    setLines(([last]) => [{ id: String(Number(last?.id ?? 0) + 1), text }]);
  return [say, <StatusRegion key="said" items={lines} describe={textOf} />];
}

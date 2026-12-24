import { useState, type ReactElement } from 'react';
import { StatusRegion } from '@allxsmith/bestax-bulma';

type Line = { id: string; text: string };
const textOf = (line: Line) => line.text;

/**
 * Says a line to screen readers, for a change the focus doesn't show. Render
 * the region from the start, before there is anything to say.
 */
export function useSay(): [say: (text: string) => void, region: ReactElement] {
  const [lines, setLines] = useState<Line[]>([]);
  const say = (text: string) =>
    setLines(([last]) => [{ id: String(Number(last?.id ?? 0) + 1), text }]);
  return [say, <StatusRegion key="said" items={lines} describe={textOf} />];
}

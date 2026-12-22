import { useState, type ReactElement } from 'react';
import { StatusRegion } from '@allxsmith/bestax-bulma';

type Line = { id: string; text: string };
const textOf = (line: Line) => line.text;

/**
 * Says a line to screen readers, for a form that was refused. Moving the focus
 * to the field isn't enough: a form sent with Enter has the focus there
 * already, so nothing would be read. Render the region with the form, before
 * there is anything to say. Saying the same line again reads it again.
 */
export function useSay(): [say: (text: string) => void, region: ReactElement] {
  const [lines, setLines] = useState<Line[]>([]);
  const say = (text: string) =>
    setLines(([last]) => [{ id: String(Number(last?.id ?? 0) + 1), text }]);
  return [say, <StatusRegion key="said" items={lines} describe={textOf} />];
}

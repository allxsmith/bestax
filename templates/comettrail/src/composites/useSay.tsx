// Words a form says to a screen reader: what stops it, or what it did.
import { useState } from 'react';
import { StatusRegion } from '@allxsmith/bestax-bulma';

const textOf = ({ text }: { text: string }) => text;

/** `say` reads the words out, and `region` has to be on the page for it. */
export function useSay() {
  const [spoken, setSpoken] = useState<{ id: string; text: string }[]>([]);
  // A new id each time, so the same words are read out again.
  const say = (text: string) =>
    setSpoken(([last]) => [{ id: `${Number(last?.id ?? 0) + 1}`, text }]);
  return { say, region: <StatusRegion items={spoken} describe={textOf} /> };
}

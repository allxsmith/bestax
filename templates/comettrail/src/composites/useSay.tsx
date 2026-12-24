// Words a form says to a screen reader: what stops it, or what it did.
import { useState } from 'react';
import { StatusRegion } from '@allxsmith/bestax-bulma';

const textOf = ({ text }: { text: string }) => text;

/** Brings the first field with a problem into view, if it's out of it. */
function showProblem() {
  const field = document.querySelector('form [aria-invalid="true"]');
  if (!field) return;
  const { top, bottom } = field.getBoundingClientRect();
  // The app's bar covers the top of the page.
  if (top < 80 || bottom > window.innerHeight - 40)
    field.scrollIntoView({ block: 'center' });
}

/**
 * `say` reads the words out, and `region` has to be on the page for it.
 * `stop` says what's wrong and shows where, once the field is marked: on a
 * phone the button is a screen away from the first field.
 */
export function useSay() {
  const [spoken, setSpoken] = useState<{ id: string; text: string }[]>([]);
  // A new id each time, so the same words are read out again.
  const say = (text: string) =>
    setSpoken(([last]) => [{ id: `${Number(last?.id ?? 0) + 1}`, text }]);
  const stop = (text: string) => {
    say(text);
    requestAnimationFrame(showProblem);
  };
  return {
    say,
    stop,
    region: <StatusRegion items={spoken} describe={textOf} />,
  };
}

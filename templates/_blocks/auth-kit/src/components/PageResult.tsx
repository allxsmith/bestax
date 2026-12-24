import { useState, type ComponentProps } from 'react';
import { useNavigation } from 'react-router';
import { StatusRegion, Toast } from '@allxsmith/bestax-bulma';

type Line = { id: string; text: string };
const textOf = (line: Line) => line.text;

// How a change made anywhere on a long page went: a toast, in view wherever
// the page is scrolled. A notice goes after a while, and an error stays. The
// next click anywhere puts either away, so it's never over a dialog opened
// after it, and so does Escape. `answer` is the page's action data, so each
// answer shows, even one with the last one's words. Render it from the start,
// whether or not there's anything to say.
export function PageResult({
  answer,
  notice,
  error,
}: {
  answer: unknown;
  notice?: string;
  error?: string;
}) {
  const { state } = useNavigation();
  const [last, setLast] = useState({ id: 0, answer });
  // An answer waits for the page to load what it changed: a dialog may stay
  // open until then, and a screen reader hears nothing from behind one.
  const settled = last.answer === answer;
  if (!settled && state === 'idle') setLast({ id: last.id + 1, answer });
  const id = String(last.id);
  const shared = {
    position: 'bottom-center',
    // A long address breaks rather than running past the toast.
    style: { overflowWrap: 'anywhere' },
  } satisfies Partial<ComponentProps<typeof Toast>>;
  return (
    <>
      <StatusRegion
        items={settled && notice ? [{ id, text: notice }] : []}
        describe={textOf}
      />
      {!settled ? null : error ? (
        <Toast
          key={`error-${id}`}
          {...shared}
          message={error}
          type="danger"
          indefinite
          data-testid="error"
        />
      ) : notice ? (
        <Toast
          key={`notice-${id}`}
          {...shared}
          // The region above says it: a screen reader may not read one that
          // comes with its words.
          role="group"
          aria-live="off"
          message={notice}
          type="success"
          duration={6000}
          pauseOnHover
          data-testid="notice"
        />
      ) : null}
    </>
  );
}

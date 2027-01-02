import { useRef, type ReactNode } from 'react';
import { Button } from '@allxsmith/bestax-bulma';
import { useFocusAfter } from './hooks.ts';

/** How much of a list is shown, and the button that shows more of it. */
export function ShowMore({
  shown,
  of,
  onMore,
  children,
}: {
  shown: number;
  of: number;
  onMore: () => void;
  children?: ReactNode;
}) {
  const lineRef = useRef<HTMLSpanElement>(null);
  const focusAfter = useFocusAfter(lineRef, shown);
  return (
    <p className="more is-quiet">
      <span ref={lineRef} tabIndex={-1}>
        {shown < of ? `${shown} of ${of}` : `All ${of}`}
        {children}.
      </span>{' '}
      {shown < of && (
        <Button
          className="text-button"
          onClick={() => {
            focusAfter();
            onMore();
          }}
        >
          Show more
        </Button>
      )}
    </p>
  );
}

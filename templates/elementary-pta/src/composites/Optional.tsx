import type { ReactNode } from 'react';
import { Span } from '@allxsmith/bestax-bulma';

/** A field's label, marked as one that can stay empty. */
export function Optional({ children }: { children: ReactNode }) {
  return (
    <>
      {children}{' '}
      <Span textColor="grey" textWeight="normal" textSize="7">
        Optional
      </Span>
    </>
  );
}

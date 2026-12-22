import { Fragment } from 'react';

/**
 * An email address that may break after each dot and the @, as the kit's
 * Security page breaks one, so a long one wraps in a narrow card or table
 * rather than widening it.
 */
export function Address({ children }: { children: string }) {
  return (
    <>
      {children.split(/(?<=[.@])/).map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <wbr />}
          {part}
        </Fragment>
      ))}
    </>
  );
}

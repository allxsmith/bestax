import { Span } from '@allxsmith/bestax-bulma';

/** A command as it's typed, after its prompt. */
export function Command({ children }: { children: string }) {
  return (
    <Span fontFamily="monospace" textSize="6">
      <Span aria-hidden="true">$ </Span>
      {children}
    </Span>
  );
}

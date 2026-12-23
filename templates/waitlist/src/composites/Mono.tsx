import type { ReactNode } from 'react';
import { Span } from '@allxsmith/bestax-bulma';

/** Words in the code font, as the tags over each heading are. */
export function Mono({ children }: { children: ReactNode }) {
  return <Span fontFamily="monospace">{children}</Span>;
}

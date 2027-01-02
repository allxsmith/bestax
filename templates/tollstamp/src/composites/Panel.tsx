import { useId, type ReactNode } from 'react';
import { Box, Title } from '@allxsmith/bestax-bulma';

/** A card with a heading and what it holds. */
export function Panel({
  title,
  id,
  children,
}: {
  title: string;
  /** For a heading that takes the focus. */
  id?: string;
  children: ReactNode;
}) {
  const ownId = useId();
  return (
    <section aria-labelledby={id ?? ownId} className="sheet">
      <Box>
        <Title as="h2" id={id ?? ownId} tabIndex={-1} mb="3">
          {title}
        </Title>
        {children}
      </Box>
    </section>
  );
}

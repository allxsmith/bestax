import { useId, type ReactNode } from 'react';
import { Box, Paragraph, Title } from '@allxsmith/bestax-bulma';

/** A card of the page: a heading, a line under it, and what it holds. */
export function Panel({
  title,
  lead,
  beside,
  children,
}: {
  title: string;
  lead?: ReactNode;
  /** A control on the heading's line. */
  beside?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section className="sheet-frame" aria-labelledby={id}>
      <Box className="sheet">
        <div className="sheet-head">
          <div>
            <Title as="h2" textSize="4" id={id} mb="0">
              {title}
            </Title>
            {lead ? <Paragraph className="is-quiet">{lead}</Paragraph> : null}
          </div>
          {beside}
        </div>
        {children}
      </Box>
    </section>
  );
}

import { useId, type ReactNode } from 'react';
import { Box, Paragraph, Title, classNames } from '@allxsmith/bestax-bulma';

/** A card with a heading, a line under it and what it holds. */
export function Panel({
  title,
  lead,
  children,
  className,
}: {
  title: string;
  lead?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={classNames('sheet', className)}>
      <Box>
        <Title as="h2" id={id} tabIndex={-1} mb="0">
          {title}
        </Title>
        {lead ? (
          <Paragraph className="is-quiet" mt="2">
            {lead}
          </Paragraph>
        ) : null}
        <div className="sheet-body">{children}</div>
      </Box>
    </section>
  );
}

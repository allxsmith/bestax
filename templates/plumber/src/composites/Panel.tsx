import { useId, type ReactNode } from 'react';
import { Box, Title } from '@allxsmith/bestax-bulma';

/** A white card with a heading, which names it for a screen reader. */
export function Panel({
  title,
  titleAs = 'h2',
  className,
  children,
}: {
  title: string;
  titleAs?: 'h2' | 'h3';
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <Box role="region" aria-labelledby={id} className={className}>
      <Title as={titleAs} id={id}>
        {title}
      </Title>
      {children}
    </Box>
  );
}

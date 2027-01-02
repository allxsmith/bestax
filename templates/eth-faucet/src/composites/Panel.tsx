import type { ReactNode } from 'react';
import { Box, Paragraph, Title } from '@allxsmith/bestax-bulma';

/** A card with a heading, a line under it, and a chart. */
export const Panel = ({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: ReactNode;
}) => (
  <Box className="board">
    <Title as="h3" mb="0">
      {title}
    </Title>
    <Paragraph className="is-quiet" textSize="7" mb="4">
      {note}
    </Paragraph>
    {children}
  </Box>
);

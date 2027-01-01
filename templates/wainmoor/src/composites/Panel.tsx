import type { ComponentProps, ReactNode } from 'react';
import { Box, Flex, Paragraph, Title } from '@allxsmith/bestax-bulma';

/** A card of the page: a heading, a line under it, controls, and its content. */
export function Panel({
  title,
  titleProps,
  note,
  actions,
  children,
}: {
  title: ReactNode;
  /** Its level, an h2 unless `as` says another, and anything else of it. */
  titleProps?: ComponentProps<typeof Title>;
  note?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Box className="sheet">
      <Flex
        justifyContent="space-between"
        alignItems="flex-start"
        flexWrap="wrap"
        gap="3"
        mb="4"
      >
        <div>
          <Title as="h2" textSize="5" mb="0" {...titleProps}>
            {title}
          </Title>
          {note && <Paragraph className="is-quiet">{note}</Paragraph>}
        </div>
        {actions}
      </Flex>
      {children}
    </Box>
  );
}

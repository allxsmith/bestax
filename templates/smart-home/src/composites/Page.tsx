import { useEffect, type ReactNode } from 'react';
import {
  Box,
  Container,
  Flex,
  Section,
  Title,
  type BoxProps,
} from '@allxsmith/bestax-bulma';

/** Names the browser's tab after the page. */
export function useTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} | Candlewren` : 'Candlewren';
  }, [title]);
}

/** A page under the bar: its heading, a line, and what it offers on the right. */
export function Page({
  title,
  heading = title,
  lead,
  action,
  children,
}: {
  /** The browser's tab. */
  title: string;
  heading?: ReactNode;
  lead?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  useTitle(title);
  return (
    <Section className="page">
      <Container>
        <Flex
          className="page-head"
          justifyContent="space-between"
          alignItems="flex-end"
          flexWrap="wrap"
          gap="3"
        >
          <div>
            <Title as="h1" size="1" mb="0">
              {heading}
            </Title>
            {lead && <p className="lead">{lead}</p>}
          </div>
          {action}
        </Flex>
        {children}
      </Container>
    </Section>
  );
}

/** A card of the page, with its heading and something small beside it. */
export function Sheet({
  title,
  aside,
  children,
  ...props
}: Omit<BoxProps, 'title'> & { title?: ReactNode; aside?: ReactNode }) {
  return (
    <Box {...props}>
      {title && (
        <Flex
          className="sheet-head"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="2"
        >
          <Title as="h2" size="5" mb="0">
            {title}
          </Title>
          {aside}
        </Flex>
      )}
      {children}
    </Box>
  );
}

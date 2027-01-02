import { useEffect, type ReactNode, type Ref } from 'react';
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
    document.title = title ? `${title} | Thawmark` : 'Thawmark';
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

/** A card of the page: its heading, a line under it, and something small beside it. */
export function Sheet({
  title,
  lead,
  aside,
  children,
  ...props
}: Omit<BoxProps, 'title'> & {
  ref?: Ref<HTMLDivElement>;
  title?: ReactNode;
  lead?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <Box {...props}>
      {title && (
        <Flex
          className="sheet-head"
          justifyContent="space-between"
          alignItems="flex-start"
          flexWrap="wrap"
          gap="2"
        >
          <div>
            <Title as="h2" textSize="5" mb="0">
              {title}
            </Title>
            {lead && <p className="quiet">{lead}</p>}
          </div>
          {aside}
        </Flex>
      )}
      {children}
    </Box>
  );
}

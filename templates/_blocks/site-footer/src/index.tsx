/**
 * A site's footer: the brand and a line about it, columns of links and
 * contact details, and a last row with the copyright, a note that the
 * business is invented, and the light, dark and system switch.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Column,
  Columns,
  Container,
  Divider,
  Footer,
  IconText,
  Level,
  Link,
  ListItem,
  Paragraph,
  Span,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { SchemeSwitch } from '../color-scheme';

export interface FooterColumn {
  title: string;
  /** Router links, or lines of contact details, each with an optional icon. */
  items: Array<{ label: string; to?: string; href?: string; icon?: string }>;
}

export function SiteFooter({
  brand,
  about,
  columns,
  copyright,
}: {
  brand: ReactNode;
  about: ReactNode;
  columns: FooterColumn[];
  /** The last row's words, such as "© 2026 Copperleaf Dental. An invented practice." */
  copyright: ReactNode;
}) {
  return (
    <Footer bgColor="scheme-main-bis" pb="5">
      <Container>
        <Columns isDesktop>
          <Column size="5">
            {brand}
            <Paragraph mt="3" textColor="grey">
              {about}
            </Paragraph>
          </Column>
          {columns.map(column => (
            <Column key={column.title}>
              <Title as="h2" textSize="6" textWeight="semibold" mb="3">
                {column.title}
              </Title>
              <UnorderedList>
                {column.items.map(item => {
                  // A contact link's words are underlined, so it reads as a
                  // link beside a plain contact line. The underline goes on
                  // the words: an icon row is inline-flex, and a link's own
                  // underline doesn't reach into one.
                  const label =
                    item.href && !item.to ? (
                      <Span textTransform="underlined">{item.label}</Span>
                    ) : (
                      <span>{item.label}</span>
                    );
                  const body = item.icon ? (
                    <IconText
                      iconProps={{ name: item.icon, textColor: 'grey' }}
                      display="inline-flex"
                      flexWrap="nowrap"
                    >
                      {label}
                    </IconText>
                  ) : (
                    label
                  );
                  return (
                    <ListItem key={item.label} mb="2">
                      {item.to ? (
                        <Link as={RouterLink} to={item.to} textColor="inherit">
                          {body}
                        </Link>
                      ) : item.href ? (
                        <Link href={item.href} textColor="inherit">
                          {body}
                        </Link>
                      ) : (
                        body
                      )}
                    </ListItem>
                  );
                })}
              </UnorderedList>
            </Column>
          ))}
        </Columns>
        <Divider />
        <Level>
          <Level.Left>
            <Paragraph textSize="7" textColor="grey">
              {copyright}
            </Paragraph>
          </Level.Left>
          <Level.Right>
            <SchemeSwitch />
          </Level.Right>
        </Level>
      </Container>
    </Footer>
  );
}

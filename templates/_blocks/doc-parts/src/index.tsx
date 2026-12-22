/**
 * The parts a page of docs, help or release notes is made of: `Callout`,
 * `CodeTabs`, a heading with a link to itself, a table and a list of fields
 * in a panel, `Feedback`, the previous and next pages, and what's on this
 * page beside it. Each is on its own, so a page takes the ones it needs.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './doc-parts.css';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Column,
  Columns,
  Divider,
  Flex,
  Icon,
  Link,
  Paragraph,
  Span,
  Strong,
  Table,
  TableOfContents,
  Tag,
  Title,
  type TableOfContentsItem,
} from '@allxsmith/bestax-bulma';

export { CodeTabs, pickCode, type CodeSample } from './CodeTabs';
export { Feedback, type FeedbackAnswer } from './Feedback';

export type CalloutKind = 'note' | 'tip' | 'warning' | 'danger';

const CALLOUTS = {
  note: { icon: 'circle-info', color: 'info', title: 'Note' },
  tip: { icon: 'lightbulb', color: 'success', title: 'Tip' },
  warning: { icon: 'triangle-exclamation', color: 'warning', title: 'Warning' },
  danger: { icon: 'circle-exclamation', color: 'danger', title: 'Danger' },
} as const;

/** Something to know before going on, on a soft panel with its icon. */
export function Callout({
  kind = 'note',
  title,
  children,
}: {
  kind?: CalloutKind;
  /** In place of the kind's own word. */
  title?: ReactNode;
  children: ReactNode;
}) {
  const look = CALLOUTS[kind];
  return (
    <Box
      role="note"
      className="doc-callout"
      bgColor={look.color}
      backgroundColorShade="soft"
      shadow="shadowless"
      p="4"
    >
      <Flex gap="3">
        <Icon name={look.icon} textColor={look.color} colorShade="on-scheme" />
        <Block mb="0" flexGrow="1" style={{ minWidth: 0 }}>
          <Strong
            display="block"
            textColor={look.color}
            colorShade="on-scheme"
            mb="1"
          >
            {title ?? look.title}
          </Strong>
          {children}
        </Block>
      </Flex>
    </Box>
  );
}

/** A page's heading, with a link to itself for a reader to copy. */
export function DocHeading({
  id,
  level = 2,
  children,
}: {
  /** What an address ends in to land here, and what the contents link to. */
  id: string;
  level?: 2 | 3;
  children: string;
}) {
  return (
    <Title
      as={level === 2 ? 'h2' : 'h3'}
      id={id}
      textSize={level === 2 ? '4' : '5'}
      mt="6"
      mb="4"
      className="doc-heading"
    >
      {children}{' '}
      <Link
        href={`#${id}`}
        aria-label={`Link to ${children}`}
        textColor="grey"
        className="doc-heading-link"
      >
        #
      </Link>
    </Title>
  );
}

/**
 * A small table in a panel. It scrolls sideways where it doesn't fit, and
 * each row's first cell is its heading.
 */
export function DocTable({
  label,
  columns,
  rows,
}: {
  /** What the table holds, for a screen reader. */
  label: string;
  columns: ReactNode[];
  rows: ReactNode[][];
}) {
  return (
    <Box className="doc-panel is-flush">
      <Table isResponsive isFullwidth aria-label={label}>
        <Table.Thead>
          <Table.Tr>
            {columns.map((column, at) => (
              <Table.Th key={at} scope="col">
                {column}
              </Table.Th>
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map((cells, at) => (
            <Table.Tr key={at}>
              {cells.map((cell, column) =>
                column === 0 ? (
                  <Table.Th key={column} scope="row" textWeight="normal">
                    {cell}
                  </Table.Th>
                ) : (
                  <Table.Td key={column}>{cell}</Table.Td>
                )
              )}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Box>
  );
}

export interface DocField {
  name: string;
  /** Its type, as the reader would write it: `string`, `JobOptions`. */
  type: string;
  required?: boolean;
  text: ReactNode;
}

/** The parameters a function takes, or the fields of an object. */
export function FieldList({ fields }: { fields: DocField[] }) {
  return (
    <Box className="doc-panel is-flush">
      {fields.map(field => (
        <Block key={field.name} mb="0" p="4" className="doc-panel-row">
          <Flex alignItems="center" flexWrap="wrap" gap="2" mb="2">
            <Strong fontFamily="code">{field.name}</Strong>
            <Tag
              backgroundColor="primary"
              backgroundColorShade="soft"
              className="doc-field-type"
            >
              {field.type}
            </Tag>
            {field.required ? (
              <Tag backgroundColor="warning" backgroundColorShade="soft">
                <Span textColor="warning" colorShade="on-scheme">
                  required
                </Span>
              </Tag>
            ) : (
              <Tag>optional</Tag>
            )}
          </Flex>
          <Paragraph mb="0">{field.text}</Paragraph>
        </Block>
      ))}
    </Box>
  );
}

export interface NearbyPage {
  to: string;
  label: string;
}

function NearbyLink({
  page,
  children,
}: {
  page: NearbyPage;
  children: ReactNode;
}) {
  return (
    <Link as={RouterLink} to={page.to} display="block">
      <Box className="doc-panel" p="4">
        <Span display="block" textSize="7" mb="1">
          {children}
        </Span>
        <Strong>{page.label}</Strong>
      </Box>
    </Link>
  );
}

/** The pages before and after this one, at its foot. */
export function PageNav({
  previous,
  next,
  previousLabel = 'Previous',
  nextLabel = 'Next',
}: {
  previous?: NearbyPage;
  next?: NearbyPage;
  /** Over the page's own name, such as "Older" on a changelog. */
  previousLabel?: string;
  nextLabel?: string;
}) {
  if (!previous && !next) return null;
  return (
    <nav aria-label="Nearby pages">
      <Columns gap="3">
        {previous && (
          <Column sizeTablet="half">
            <NearbyLink page={previous}>
              <Icon name="arrow-left" size="small" /> {previousLabel}
            </NearbyLink>
          </Column>
        )}
        {next && (
          <Column
            sizeTablet="half"
            offsetTablet={previous ? undefined : 'half'}
            textAlign="right"
          >
            <NearbyLink page={next}>
              {nextLabel} <Icon name="arrow-right" size="small" />
            </NearbyLink>
          </Column>
        )}
      </Columns>
    </nav>
  );
}

/**
 * The page's own sections, beside it, with the one being read marked. It
 * stays in view as the page scrolls, with anything given it underneath, such
 * as a link to edit the page.
 */
export function OnThisPage({
  items,
  title = 'On this page',
  children,
}: {
  items: TableOfContentsItem[];
  title?: string;
  children?: ReactNode;
}) {
  return (
    <Block className="on-this-page" textSize="7">
      <TableOfContents items={items} labels={{ title }} />
      {children && (
        <>
          <Divider my="4" />
          {children}
        </>
      )}
    </Block>
  );
}

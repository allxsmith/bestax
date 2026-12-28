// A dashboard's panel: a box whose heading holds its title, its alert state
// and its tools, with the panel's own content under it. Its menu opens it
// full screen, shows the figures behind it as a table, saves them as CSV and
// copies a link to it.
import {
  createContext,
  useContext,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  Box,
  Dropdown,
  Flex,
  Icon,
  IconButton,
  Modal,
  Paragraph,
  Span,
  Table,
  Tabs,
  Tag,
  Title,
  Tooltip,
  useClipboard,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { saveFile } from '../file-save';
import { PaleTag } from '../pale-tones';
import { useLine, useRow } from './DashRow.tsx';
import { useDashboard } from './state.tsx';
import { useWide } from './useWide.ts';

/** The figures behind a panel, as a table: what Inspect shows and CSV saves. */
export interface PanelData {
  columns: { key: string; label: string }[];
  rows: Record<string, string | number>[];
}

interface PanelView {
  /** Whether the content is drawn full screen, where a chart takes more height. */
  fullScreen: boolean;
  /** Whether a chart shows its legend, which the panel's menu switches. */
  legend: boolean;
}

const PanelContext = createContext<PanelView>({
  fullScreen: false,
  legend: true,
});

/** How the panel around a piece of content is showing it. */
export const usePanel = () => useContext(PanelContext);

type Tone = 'info' | 'success' | 'warning' | 'danger';

export interface DashPanelProps {
  /** The panel's `id` on the page, which a link to it goes to, one of a kind on its dashboard. */
  id: string;
  title: string;
  /** What the panel shows, in a sentence: the tip on its info button, and its line full screen. */
  info?: string;
  /** The state of the alert that watches it. */
  status?: 'firing' | 'pending';
  /** A small tile, for one figure: tighter, with its menu alone in the heading. */
  compact?: boolean;
  /** Content that runs to the box's edges, such as a table or a list. */
  flush?: boolean;
  /** A tint for the whole box, such as danger for a figure past its limit. */
  tone?: Tone;
  /**
   * What sits in the heading before the tools, such as a count or a filter's
   * name. A small tile on a phone has hardly room for one beside its title.
   * It is drawn afresh when the window crosses a phone's width, so keep any
   * state it needs outside it.
   */
  extra?: ReactNode;
  /** The figures behind it, for the Data tab and the CSV. */
  data?: PanelData;
  /** Whether its content has a legend the menu can hide. */
  hasLegend?: boolean;
  children: ReactNode;
}

/**
 * A value as a CSV field, quoted when it holds a comma, a quote or a line
 * break. Text a spreadsheet would run as a formula gets an apostrophe before
 * it, which keeps it as text.
 */
const field = (value: string | number) => {
  const text =
    typeof value === 'string' && /^[=+\-@\t\r]/.test(value)
      ? `'${value}`
      : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** `data` as CSV, a header row and a row per row. */
export function toCsv(data: PanelData) {
  return [
    data.columns.map(column => field(column.label)).join(','),
    ...data.rows.map(row =>
      data.columns.map(column => field(row[column.key] ?? '')).join(',')
    ),
  ].join('\n');
}

function DataTable({ data }: { data: PanelData }) {
  return (
    <Table isFullwidth isNarrow isStriped isResponsive>
      <Table.Thead>
        <Table.Tr>
          {data.columns.map((column, k) => (
            <Table.Th key={column.key} isAligned={k === 0 ? 'left' : 'right'}>
              {column.label}
            </Table.Th>
          ))}
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {data.rows.map((row, r) => (
          <Table.Tr key={r}>
            {data.columns.map((column, k) => (
              <Table.Td key={column.key} isAligned={k === 0 ? 'left' : 'right'}>
                {row[column.key]}
              </Table.Td>
            ))}
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
}

export function DashPanel({
  id,
  title,
  info,
  status,
  compact = false,
  flush = false,
  tone,
  extra,
  data,
  hasLegend = false,
  children,
}: DashPanelProps) {
  const { editing } = useDashboard();
  const line = useLine();
  const row = useRow();
  const place = line ? line.order.indexOf(id) : -1;
  // What's open over the page: the panel full screen, on its chart or its data.
  const [view, setView] = useState<'chart' | 'data' | null>(null);
  const [legend, setLegend] = useState(true);
  const { copy, copied } = useClipboard();
  const titleId = `${id}-title`;
  const side = compact ? '3' : '4';
  const shown = compact && editing ? undefined : status;
  // On the panel's own red tint a pale tag wouldn't stand out.
  const FiringTag = tone === 'danger' ? Tag : PaleTag;
  // Under the title and the tools on the narrowest phones, so it comes after
  // them there, and the focus moves the way the heading reads.
  const roomy = useWide('phone');
  const added = extra && (
    <Flex alignItems="center" className="dashboard-panel-extra">
      {extra}
    </Flex>
  );
  return (
    <Box
      id={id}
      role="group"
      aria-labelledby={titleId}
      p="0"
      mb="0"
      display="flex"
      flexDirection="column"
      className={[
        'dashboard-panel',
        status === 'firing' && 'is-firing',
        tone && 'is-tinted',
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        tone &&
        ({
          '--dashboard-panel-tint': `var(--bulma-${tone}-soft)`,
        } as CSSProperties)
      }
    >
      <Flex
        alignItems="center"
        gap="1"
        pl={side}
        pr="1"
        pt="1"
        flexWrap={compact && editing ? 'wrap' : undefined}
        className={extra ? 'has-extra' : undefined}
      >
        {editing && line && (
          // On a small tile the arrows take a line of their own, so the title
          // keeps its words whole.
          <Flex
            displayTouch="none"
            style={compact ? { flexBasis: '100%' } : undefined}
          >
            <IconButton
              icon="arrow-left"
              aria-label={`Move ${title} earlier`}
              size="small"
              color="text"
              disabled={place <= 0}
              onClick={() => line.move(id, -1)}
            />
            <IconButton
              icon="arrow-right"
              aria-label={`Move ${title} later`}
              size="small"
              color="text"
              disabled={place === line.order.length - 1}
              onClick={() => line.move(id, 1)}
            />
          </Flex>
        )}
        <Title
          as="h3"
          textSize="6"
          mb="0"
          id={titleId}
          className="dashboard-panel-title"
        >
          {title}
        </Title>
        {info && !compact && !editing && (
          <Tooltip label={info} multiline>
            <IconButton
              icon="circle-info"
              aria-label={`About ${title}`}
              size="small"
              color="text"
              textColor="grey"
            />
          </Tooltip>
        )}
        {/* A tile being edited keeps its room for the title and the arrows. */}
        {shown === 'firing' && (
          <FiringTag color="danger" isRounded>
            <Icon name="bell" size="small" />
            <Span visibility={compact ? 'sr-only' : undefined}>Firing</Span>
          </FiringTag>
        )}
        {shown === 'pending' && (
          <PaleTag color="warning" isRounded>
            <Icon name="hourglass-half" size="small" />
            <Span visibility={compact ? 'sr-only' : undefined}>Pending</Span>
          </PaleTag>
        )}
        {/* On the page before it has anything to say, since a screen reader
            can miss a region that arrives with its text. */}
        <Span visibility="sr-only" role="status">
          {copied ? `Link to ${title} copied` : ''}
        </Span>
        {copied && (
          <PaleTag color="success" isRounded aria-hidden="true">
            Link copied
          </PaleTag>
        )}
        <Flex flexGrow="1" />
        {roomy && added}
        {!compact && !editing && (
          <IconButton
            icon="up-right-and-down-left-from-center"
            aria-label={`View ${title} full screen`}
            size="small"
            color="text"
            textColor="grey"
            onClick={() => setView('chart')}
          />
        )}
        {/* The editor's panes clip what hangs out of them, so the menu waits. */}
        {!editing && (
          <Dropdown
            label={`${title} menu`}
            icon={<Icon name="ellipsis-vertical" />}
            right
            className="dashboard-panel-menu"
          >
            <Dropdown.Item as="button" onClick={() => setView('chart')}>
              <Icon name="up-right-and-down-left-from-center" mr="2" />
              View full screen
            </Dropdown.Item>
            {data && (
              <Dropdown.Item as="button" onClick={() => setView('data')}>
                <Icon name="table" mr="2" />
                Inspect the data
              </Dropdown.Item>
            )}
            {data && (
              <Dropdown.Item
                as="button"
                onClick={() => saveFile(`${id}.csv`, toCsv(data), 'text/csv')}
              >
                <Icon name="download" mr="2" />
                Download as CSV
              </Dropdown.Item>
            )}
            <Dropdown.Item
              as="button"
              onClick={() => {
                const { origin, pathname, search } = window.location;
                // With its row in the link, a folded row opens for it.
                const target = row ? `${row}/${id}` : id;
                void copy(`${origin}${pathname}${search}#${target}`);
              }}
            >
              <Icon name="link" mr="2" />
              Copy a link to this panel
            </Dropdown.Item>
            {hasLegend && <Dropdown.Divider />}
            {hasLegend && (
              <Dropdown.Item as="button" onClick={() => setLegend(on => !on)}>
                <Icon name="list" mr="2" />
                {legend ? 'Hide the legend' : 'Show the legend'}
              </Dropdown.Item>
            )}
          </Dropdown>
        )}
        {!roomy && added}
      </Flex>
      <Flex
        flexDirection="column"
        flexGrow="1"
        px={flush ? '0' : side}
        pb={flush ? '0' : side}
        pt="1"
        className="dashboard-panel-body"
      >
        <PanelContext.Provider value={{ fullScreen: false, legend }}>
          {children}
        </PanelContext.Provider>
      </Flex>
      <Modal
        active={view !== null}
        onClose={() => setView(null)}
        type="card"
        modalCardTitle={title}
        ariaCloseLabel={`Close ${title}`}
        className="dashboard-fullscreen"
      >
        {info && (
          <Paragraph textColor="grey" mb="3">
            {info}
          </Paragraph>
        )}
        {view !== null && data ? (
          <Tabs
            value={view === 'data' ? 1 : 0}
            onChange={index => setView(index === 1 ? 'data' : 'chart')}
          >
            <Tabs.List>
              <Tabs.Tab index={0} icon="chart-area">
                Chart
              </Tabs.Tab>
              <Tabs.Tab index={1} icon="table">
                Data
              </Tabs.Tab>
            </Tabs.List>
            <Tabs.Content>
              <Tabs.Content.Item index={0}>
                <PanelContext.Provider value={{ fullScreen: true, legend }}>
                  {children}
                </PanelContext.Provider>
              </Tabs.Content.Item>
              <Tabs.Content.Item index={1}>
                <DataTable data={data} />
              </Tabs.Content.Item>
            </Tabs.Content>
          </Tabs>
        ) : (
          view !== null && (
            <PanelContext.Provider value={{ fullScreen: true, legend }}>
              {children}
            </PanelContext.Provider>
          )
        )}
      </Modal>
    </Box>
  );
}

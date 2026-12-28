import { useMemo } from 'react';
import {
  Block,
  Button,
  Checkbox,
  CopyButton,
  Flex,
  Icon,
  Progress,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { LogList, type LogLine } from '../blocks/dashboard-panels';
import {
  DashLine,
  DashPanel,
  DashRow,
  useDashboard,
  useWide,
} from '../blocks/dashboard-shell';
import { PaleTag } from '../blocks/pale-tones';
import { LEVELS, fieldsOf } from '../data/lines.ts';
import { HOSTS, SERVICES } from '../data/patterns.ts';
import { countValues, toggle, valuesOf } from '../data/query.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useLogs } from '../useLogs.tsx';

const FIELDS = [
  { field: 'level', title: 'Level', values: LEVELS },
  { field: 'service', title: 'Service', values: SERVICES },
  { field: 'host', title: 'Host', values: HOSTS },
] as const;

const TONES: Record<string, string> = {
  error: 'danger',
  warn: 'warning',
  info: 'info',
};

/** The fields to narrow the lines by: a box for each value, with its lines. */
function Fields() {
  const { lines, terms, search } = useLogs();
  const counts = useMemo(
    () => FIELDS.map(({ field }) => countValues(lines, terms, field)),
    [lines, terms]
  );
  return (
    <Flex flexDirection="column" gap="4">
      {FIELDS.map(({ field, title, values }, k) => {
        const most = Math.max(1, ...counts[k].values());
        const chosen = valuesOf(terms, field);
        return (
          <Block
            key={field}
            role="group"
            aria-labelledby={`field-${field}`}
            mb="0"
          >
            <Title
              as="h4"
              id={`field-${field}`}
              textSize="7"
              textWeight="semibold"
              textColor="grey"
              mb="1"
            >
              {title}
            </Title>
            {values.map(value => {
              const count = counts[k].get(value) ?? 0;
              return (
                <Block key={value} mb="2">
                  <Flex alignItems="center" gap="2" textSize="7">
                    <Checkbox
                      checked={chosen.includes(value)}
                      onChange={() => search(toggle(terms, field, value))}
                    >
                      {TONES[value] && (
                        <Icon
                          name="circle"
                          size="small"
                          textColor={TONES[value] as 'danger'}
                        />
                      )}{' '}
                      <Span fontFamily="monospace">{value}</Span>
                    </Checkbox>
                    <Span ml="auto" textColor="grey">
                      {count.toLocaleString('en-US')}
                    </Span>
                  </Flex>
                  <Progress
                    value={count}
                    max={most}
                    size="small"
                    color="link"
                    aria-label={`Lines with ${field} ${value}`}
                    mt="1"
                    mb="0"
                    style={{ height: '0.25rem' }}
                  />
                </Block>
              );
            })}
          </Block>
        );
      })}
    </Flex>
  );
}

/** A line's time to the millisecond, as `15:11:58.138`. */
const clock = (time: number) => new Date(time).toISOString().slice(11, 23);

export function Lines({ id }: { id: RowId }) {
  const { matches, limit, search } = useLogs();
  const { live } = useDashboard();
  // A phone's title bar has no room to say it, and the bar's Live switch does.
  const wide = useWide('tablet');
  const newest = matches.slice(-limit).reverse();
  const shown = newest.map((line): LogLine => ({
    id: line.id,
    time: clock(line.time),
    level: line.level,
    source: line.service,
    message: line.message,
    fields: fieldsOf(line),
  }));
  return (
    <DashRow
      {...rowProps(id)}
      summary={
        <Span>
          {matches.length.toLocaleString('en-US')} lines, newest first
        </Span>
      }
    >
      <DashLine id="lines-line" sizes={[25, 75]}>
        <DashPanel
          id="fields"
          title="Fields"
          info="Each count is of the lines that match the rest of the query."
        >
          <Fields />
        </DashPanel>
        <DashPanel
          id="matches"
          title="Matching lines"
          info="Newest first. Open one for its fields."
          flush
          extra={
            wide &&
            (live ? (
              <PaleTag color="success" isRounded>
                Following new lines
              </PaleTag>
            ) : (
              <Tag isRounded>Paused</Tag>
            ))
          }
          data={
            shown.length === 0
              ? undefined
              : {
                  columns: [
                    { key: 'time', label: 'Time (UTC)' },
                    { key: 'level', label: 'Level' },
                    { key: 'service', label: 'Service' },
                    { key: 'host', label: 'Host' },
                    { key: 'message', label: 'Message' },
                  ],
                  rows: newest.map(line => ({
                    time: new Date(line.time).toISOString(),
                    level: line.level,
                    service: line.service,
                    host: line.host,
                    message: line.message,
                  })),
                }
          }
        >
          <Block mb="0" style={{ maxHeight: '40rem', overflow: 'auto' }}>
            <LogList
              lines={shown}
              empty="No lines match."
              actions={line => (
                <>
                  <Button
                    size="small"
                    onClick={() => search(`trace:${line.fields?.trace ?? ''}`)}
                  >
                    <Icon name="filter" />
                    <Span>Only this request</Span>
                  </Button>
                  <CopyButton size="small" value={line.message} />
                </>
              )}
            />
          </Block>
          {matches.length > shown.length && (
            <Block mb="0" px="4" py="3" textSize="7" textColor="grey">
              Showing the newest {shown.length} of{' '}
              {matches.length.toLocaleString('en-US')}.
            </Block>
          )}
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}

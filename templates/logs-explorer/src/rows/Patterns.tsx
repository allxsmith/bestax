import { useMemo } from 'react';
import { Block, Flex, Span, Table } from '@allxsmith/bestax-bulma';
import { Sparkline } from '../blocks/chart-panel';
import { AlertList, LevelTag, PanelEmpty } from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import { PaleTag } from '../blocks/pale-tones';
import { patternRows } from '../data/lines.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useLogs } from '../useLogs.tsx';

const TONES = {
  error: 'danger',
  warn: 'warning',
  info: 'info',
  debug: 'primary',
} as const;

/** A pattern's text, with what changes in it marked. */
function PatternText({ text }: { text: string }) {
  return (
    <Span fontFamily="monospace">
      {text.split(/(\{\w+\})/).map((part, k) =>
        part.startsWith('{') ? (
          <PaleTag key={k} color="link">
            {part.slice(1, -1)}
          </PaleTag>
        ) : (
          part
        )
      )}
    </Span>
  );
}

export function Patterns({ id }: { id: RowId }) {
  const { matches, moments, rules } = useLogs();
  const { times } = moments;
  const rows = useMemo(
    () => patternRows(matches, times[0], times[times.length - 1]),
    [matches, times]
  );
  const firing = rules.filter(rule => rule.state === 'firing').length;
  return (
    <DashRow
      {...rowProps(id)}
      firing={firing}
      summary={<Span>{rows.length} kinds of line</Span>}
    >
      <DashLine id="patterns-line" sizes={[66, 34]}>
        <DashPanel
          id="repeats"
          title="Lines that repeat"
          info="The matching lines by what they say, with the parts that change in them marked."
          flush
          data={
            rows.length === 0
              ? undefined
              : {
                  columns: [
                    { key: 'level', label: 'Level' },
                    { key: 'service', label: 'Service' },
                    { key: 'text', label: 'Line' },
                    { key: 'count', label: 'Lines' },
                  ],
                  rows: rows.map(({ pattern, count }) => ({
                    level: pattern.level,
                    service: pattern.service,
                    text: pattern.text,
                    count,
                  })),
                }
          }
        >
          {rows.length === 0 ? (
            <PanelEmpty title="No lines match." />
          ) : (
            <Table
              aria-label="Lines that repeat"
              isFullwidth
              isResponsive
              isHoverable
              textSize="7"
              mb="0"
            >
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Level</Table.Th>
                  <Table.Th>Line</Table.Th>
                  <Table.Th>Over the range</Table.Th>
                  <Table.Th textAlign="right">Lines</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {rows.map(({ pattern, count, trend }) => (
                  <Table.Tr key={pattern.text}>
                    <Table.Td>
                      <LevelTag level={pattern.level} />
                    </Table.Td>
                    <Table.Td>
                      <Block mb="0" style={{ minWidth: '14rem' }}>
                        <PatternText text={pattern.text} />
                      </Block>
                    </Table.Td>
                    <Table.Td>
                      <Flex style={{ width: '7rem' }}>
                        <Sparkline
                          values={trend}
                          color={TONES[pattern.level]}
                          height={22}
                          label={`Lines of "${pattern.text}" over the range`}
                        />
                      </Flex>
                    </Table.Td>
                    <Table.Td textAlign="right" textWeight="semibold">
                      {count.toLocaleString('en-US')}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          )}
        </DashPanel>
        <DashPanel id="alerts" title="Alerts" flush>
          <Block mb="0">
            <AlertList alerts={rules} />
          </Block>
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}

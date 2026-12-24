import {
  Badge,
  Block,
  Divider,
  Flex,
  Paragraph,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import {
  DashLine,
  DashPanel,
  DashRow,
  useWide,
} from '../blocks/dashboard-shell';
import { DayBars } from '../composites/DayBars.tsx';
import { DAYS, checkRows, formatDay, formatUp } from '../data/uptime.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useUptime } from '../useUptime.tsx';

export function Checks({ id }: { id: RowId }) {
  const { shown, at } = useUptime();
  const wide = useWide('tablet');
  const rows = checkRows(shown, at);
  // Ninety bars are too fine for a phone, which shows the last thirty.
  const count = wide ? DAYS : 30;
  const broken = rows.filter(row => row.isBroken).length;
  return (
    <DashRow
      {...rowProps(id, shown)}
      summary={
        <Span>
          {broken === 0 ? 'All passing' : `${broken} of ${rows.length} failing`}
        </Span>
      }
    >
      <DashLine id="checks-line">
        <DashPanel
          id="every-check"
          title="Every check, day by day"
          info="A bar a day: full height and green for a clean one, shorter and yellow for some failures, shortest and red for half an hour of them or more. Only incidents count here, and an objective also counts an ordinary day's failures."
          flush
          data={{
            columns: [
              { key: 'check', label: 'Check' },
              { key: 'day', label: 'Day' },
              { key: 'broken', label: 'Minutes failed' },
            ],
            rows: rows.flatMap(({ check, days }) =>
              days.map(({ time, broken: minutes }) => ({
                check: check.name,
                day: new Date(time).toISOString().slice(0, 10),
                broken: Math.round(minutes * 10) / 10,
              }))
            ),
          }}
        >
          {rows.map(({ check, days, up, isBroken }, k) => (
            <Block key={check.id} mb="0">
              {k > 0 && <Divider my="0" />}
              <Flex
                alignItems={wide ? 'center' : 'stretch'}
                flexDirection={wide ? 'row' : 'column'}
                gap={wide ? '4' : '2'}
                px="4"
                py="3"
              >
                <Flex
                  alignItems="center"
                  justifyContent="space-between"
                  flexShrink="0"
                >
                  <Block mb="0" style={wide ? { width: '12rem' } : undefined}>
                    <Flex alignItems="center" gap="2">
                      <Badge dot color={isBroken ? 'warning' : 'success'} />
                      <Strong>{check.name}</Strong>
                      {isBroken && (
                        <Span visibility="sr-only">, failing now</Span>
                      )}
                    </Flex>
                    <Paragraph
                      textSize="7"
                      textColor="grey"
                      fontFamily="monospace"
                      mb="0"
                    >
                      {check.target}
                    </Paragraph>
                  </Block>
                  {!wide && <Strong>{formatUp(up)}</Strong>}
                </Flex>
                <DayBars name={check.name} days={days.slice(-count)} />
                {wide && (
                  <Strong textAlign="right" style={{ width: '4rem' }}>
                    {formatUp(up)}
                  </Strong>
                )}
              </Flex>
            </Block>
          ))}
          <Flex
            justifyContent="space-between"
            px="4"
            pb="3"
            textSize="7"
            textColor="grey"
          >
            <Span>
              {formatDay(rows[0].days[DAYS - count].time)} to{' '}
              {formatDay(rows[0].days[DAYS - 1].time)}
            </Span>
            <Span>Percentages are over 90 days</Span>
          </Flex>
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}

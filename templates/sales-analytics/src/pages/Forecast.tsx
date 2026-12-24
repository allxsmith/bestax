import { useState } from 'react';
import {
  Link,
  useLoaderData,
  useRevalidator,
  type LoaderFunctionArgs,
} from 'react-router';
import {
  Avatar,
  Button,
  Column,
  Columns,
  Flex,
  Icon,
  IconButton,
  Span,
  Strong,
  Table,
  Tag,
  Toast,
} from '@allxsmith/bestax-bulma';
import { BarChart, LineChart } from '@allxsmith/bestax-charts';
import { PaleTag } from '../blocks/pale-tones';
import { errorMessage } from '../blocks/auth-kit';
import { ChartPanel } from '../blocks/chart-panel';
import { KpiTile } from '../blocks/kpi-tile';
import { SectionBox } from '../blocks/section-box';
import { money, salesApi, scopeOf, type CallRow } from '../api';
import { EditCall } from '../composites/EditCall';
import { ScopeBar, useReloading } from '../composites/Scope';
import { useNarrow } from '../composites/useNarrow';

export async function forecastLoader({ request }: LoaderFunctionArgs) {
  return salesApi.forecast(scopeOf(request.url));
}

const percent = (part: number, whole: number) =>
  `${Math.round((part / whole) * 100)}%`;

function CallTag({ call }: { call: CallRow }) {
  const share = Math.round((call.commit / call.quota) * 100);
  return (
    <PaleTag
      color={share >= 100 ? 'success' : share >= 90 ? 'link' : 'warning'}
      isRounded
    >
      {share}%
    </PaleTag>
  );
}

/**
 * The top of the waterfall's value axis on a phone: past the higher of the
 * steps and the target by a third, so the target's label has room beside
 * its line, rounded up to four even steps of a round size.
 */
function roomyTop(top: number, target: number) {
  const step = (Math.max(top, target) * 1.3) / 4;
  if (!(step > 0)) return top;
  const scale = 10 ** Math.floor(Math.log10(step));
  const nice = [1, 2, 2.5, 5, 10].find(n => n * scale >= step) ?? 10;
  return nice * scale * 4;
}

export function Forecast() {
  const data = useLoaderData<typeof forecastLoader>();
  const { revalidate } = useRevalidator();
  const narrow = useNarrow();
  const loading = useReloading('/app/forecast');
  const [editing, setEditing] = useState<CallRow | null>(null);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(
    null
  );
  const { totals, calls } = data;
  const sum = (pick: (c: CallRow) => number) =>
    calls.reduce((s, c) => s + pick(c), 0);
  const upside = Math.round(totals.best * 0.07);
  const steps = [
    {
      step: 'Closed won',
      amount: totals.closed,
      standalone: true,
      color: 'primary',
    },
    { step: 'Commit', amount: totals.commit - totals.closed, color: 'link' },
    { step: 'Best case', amount: totals.best - totals.commit, color: 'info' },
    { step: 'Upside', amount: upside, color: 'grey-light' },
    {
      step: 'Everything',
      amount: totals.best + upside,
      standalone: true,
      color: 'primary-25',
    },
  ];
  // The team's call goes up as one, so what holds it back is every rep's,
  // not only the ones this territory shows.
  const { waiting } = data;

  const submit = async () => {
    try {
      await salesApi.submit();
      await revalidate();
      setNotice({ text: 'The team’s call went to the board.', ok: true });
    } catch (problem) {
      setNotice({ text: errorMessage(problem), ok: false });
    }
  };

  return (
    <>
      <ScopeBar
        range={data.range}
        hasPeriod={false}
        title="Forecast"
        description={
          <>
            The reps' call for where Q4 lands.{' '}
            {data.submitted ? (
              <PaleTag color="success" isRounded>
                <Icon name="circle-check" />
                <Span>Sent to the board</Span>
              </PaleTag>
            ) : (
              <PaleTag color="warning" isRounded>
                <Icon name="lock" />
                <Span>Calls lock Friday, Dec 18</Span>
              </PaleTag>
            )}
          </>
        }
        actions={
          <Button
            color="primary"
            onClick={submit}
            isDisabled={Boolean(data.submitted) || waiting.length > 0}
            title={
              !data.submitted && waiting.length
                ? `Waiting on ${waiting.join(', ')}`
                : undefined
            }
          >
            <Icon name="paper-plane" />
            <Span>{data.submitted ? 'Call sent' : 'Submit the call'}</Span>
          </Button>
        }
      />
      <Columns isMultiline isMobile mb="4">
        {[
          ['Target', totals.target, 'Set Sep 28', 'bullseye', 'success'],
          [
            'Closed won',
            totals.closed,
            `${percent(totals.closed, totals.target)} of target`,
            'circle-check',
            'primary',
          ],
          [
            'Commit',
            totals.commit,
            `${percent(totals.commit, totals.target)} of target`,
            'handshake',
            'link',
          ],
          [
            'Best case',
            totals.best,
            `${percent(totals.best, totals.target)} of target`,
            'arrow-trend-up',
            'info',
          ],
        ].map(([label, value, note, icon, color]) => (
          <Column
            key={String(label)}
            sizeMobile="half"
            sizeDesktop="one-quarter"
          >
            <KpiTile
              size={narrow ? 'small' : undefined}
              loading={loading}
              label={String(label)}
              value={Number(value)}
              format={{
                style: 'currency',
                currency: 'USD',
                notation: 'compact',
                maximumFractionDigits: 2,
              }}
              locale="en-US"
              description={String(note)}
              icon={String(icon)}
              color={color as 'success' | 'primary' | 'link' | 'info'}
            />
          </Column>
        ))}
      </Columns>
      <Columns isMultiline>
        <Column sizeDesktop="half" display="flex" flexDirection="column">
          <ChartPanel
            icon="stairs"
            title="From closed to best case"
            note="What each kind of call adds, against the target"
            flexGrow="1"
          >
            <BarChart
              label="Closed won, then what each kind of call adds"
              type="waterfall"
              data={steps}
              dataKey="step"
              series={[{ name: 'amount', label: 'Amount', color: 'primary' }]}
              // On a phone the steps run down the side, each with the room
              // for its name, and the axis, with room past the target, gives
              // the values the labels would crowd. The target's label sits
              // beside its line where no bar reaches: past it by the first
              // step while closed won is short of the target, and before it
              // by the middle steps, which start past it, once closed won
              // has reached it.
              orientation={narrow ? 'vertical' : 'horizontal'}
              xAxisProps={
                narrow
                  ? {
                      domain: [
                        0,
                        (top: number) => roomyTop(top, totals.target),
                      ],
                    }
                  : undefined
              }
              yAxisProps={narrow ? { width: 84 } : undefined}
              referenceLines={[
                {
                  y: totals.target,
                  label: 'Target',
                  color: 'success',
                  labelPosition: !narrow
                    ? 'insideBottomRight'
                    : totals.closed < totals.target
                      ? 'insideTopLeft'
                      : 'insideRight',
                  ifOverflow: 'extendDomain',
                },
              ]}
              valueFormatter={value => money(value)}
              showLabels={!narrow}
              height={270}
            />
          </ChartPanel>
        </Column>
        <Column sizeDesktop="half" display="flex" flexDirection="column">
          <ChartPanel
            icon="chart-line"
            title="The call, week by week"
            note="How commit and best case moved this quarter"
            flexGrow="1"
          >
            <LineChart
              label="The commit and best case calls, week by week"
              data={data.history}
              dataKey="week"
              series={[
                { name: 'commit', label: 'Commit', color: 'link' },
                { name: 'best', label: 'Best case', color: 'info' },
              ]}
              referenceLines={[
                {
                  y: totals.target,
                  label: 'Target',
                  color: 'success',
                  labelPosition: 'insideBottomRight',
                  ifOverflow: 'extendDomain',
                },
              ]}
              valueFormatter={value => money(value)}
              hasLegend
              height={270}
            />
          </ChartPanel>
        </Column>
      </Columns>
      <ChartPanel
        icon="binoculars"
        title="Outlook for 2027"
        note="Booked by quarter, and the model's range for the next four"
        actions={<Tag isRounded>Model updated Monday</Tag>}
        mb="5"
      >
        <LineChart
          label="Booked by quarter, and the forecast's 50% and 90% ranges"
          data={data.outlook}
          dataKey="quarter"
          series={[
            { name: 'booked', label: 'Booked', color: 'primary' },
            {
              name: 'forecast',
              label: 'Forecast',
              color: 'link',
              strokeDasharray: '6 4',
            },
          ]}
          bands={[
            {
              series: 'forecast',
              lower: 'low90',
              upper: 'high90',
              label: '90% range',
            },
            {
              series: 'forecast',
              lower: 'low50',
              upper: 'high50',
              label: '50% range',
            },
          ]}
          referenceLines={[{ x: 'Q4 26', label: 'Now', color: 'grey' }]}
          connectNulls={false}
          valueFormatter={value => money(value)}
          hasLegend
          height={narrow ? 240 : 280}
        />
      </ChartPanel>
      <SectionBox
        icon="table-list"
        title="Calls by rep"
        note={
          waiting.length
            ? `The team's call waits on ${waiting.join(', ')}`
            : 'Every call is in'
        }
        flush
      >
        <Table
          isFullwidth
          isHoverable
          isResponsive
          aria-label="Calls by rep"
          mb="0"
        >
          <Table.Thead>
            <Table.Tr>
              <Table.Th pl="5">Rep</Table.Th>
              <Table.Th textAlign="right" displayMobile="none">
                Quota
              </Table.Th>
              <Table.Th textAlign="right" displayMobile="none">
                Closed won
              </Table.Th>
              <Table.Th textAlign="right">Commit</Table.Th>
              <Table.Th textAlign="right" displayMobile="none">
                Best case
              </Table.Th>
              <Table.Th>Of quota</Table.Th>
              <Table.Th displayMobile="none">Call</Table.Th>
              {/* A visually hidden name is placed against the nearest
                  positioned box, so the cell is one, and the name stays in
                  the table's scroll box rather than widen the page. */}
              <Table.Th pr="5" relative>
                <Span visibility="sr-only">Change</Span>
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {calls.map(call => (
              <Table.Tr key={call.id}>
                <Table.Td pl="5" isVcentered>
                  <Flex alignItems="center" gap="2">
                    <Avatar
                      name={call.name}
                      size="24x24"
                      displayMobile="none"
                      aria-hidden
                    />
                    <Link to={`/app/reps/${call.id}`}>
                      <Strong>{call.name}</Strong>
                    </Link>
                  </Flex>
                </Table.Td>
                <Table.Td isVcentered textAlign="right" displayMobile="none">
                  <Span textColor="grey">{money(call.quota)}</Span>
                </Table.Td>
                <Table.Td isVcentered textAlign="right" displayMobile="none">
                  {money(call.closed)}
                </Table.Td>
                <Table.Td isVcentered textAlign="right" textWeight="semibold">
                  {money(call.commit)}
                </Table.Td>
                <Table.Td isVcentered textAlign="right" displayMobile="none">
                  {money(call.best)}
                </Table.Td>
                <Table.Td isVcentered>
                  <CallTag call={call} />
                </Table.Td>
                <Table.Td isVcentered displayMobile="none">
                  {call.sent ? (
                    <Span textSize="7" textColor="grey">
                      <Icon
                        name="circle-check"
                        textColor="success"
                        size="small"
                        mr="1"
                      />
                      In, {call.sent}
                    </Span>
                  ) : (
                    <PaleTag color="warning" isRounded>
                      <Icon name="hourglass-half" />
                      <Span>Not in yet</Span>
                    </PaleTag>
                  )}
                </Table.Td>
                <Table.Td isVcentered pr="5" textAlign="right">
                  <IconButton
                    icon="pen"
                    aria-label={`Change ${call.name}'s call`}
                    color="text"
                    size="small"
                    isDisabled={Boolean(data.submitted)}
                    onClick={() => setEditing(call)}
                  />
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
          <Table.Tfoot>
            <Table.Tr>
              <Table.Th pl="5">Team</Table.Th>
              <Table.Th textAlign="right" displayMobile="none">
                {money(sum(c => c.quota))}
              </Table.Th>
              <Table.Th textAlign="right" displayMobile="none">
                {money(sum(c => c.closed))}
              </Table.Th>
              <Table.Th textAlign="right">{money(sum(c => c.commit))}</Table.Th>
              <Table.Th textAlign="right" displayMobile="none">
                {money(sum(c => c.best))}
              </Table.Th>
              <Table.Th>
                <PaleTag color="link" isRounded>
                  {percent(
                    sum(c => c.commit),
                    sum(c => c.quota)
                  )}
                </PaleTag>
              </Table.Th>
              <Table.Th colSpan={2} displayMobile="none" />
            </Table.Tr>
          </Table.Tfoot>
        </Table>
      </SectionBox>
      <EditCall
        call={editing}
        onClose={() => setEditing(null)}
        onSaved={revalidate}
      />
      {notice && (
        <Toast
          message={notice.text}
          type={notice.ok ? 'success' : 'danger'}
          duration={6000}
          onClose={() => setNotice(null)}
        />
      )}
    </>
  );
}

import { Link, useLoaderData } from 'react-router';
import {
  Block,
  Button,
  Buttons,
  Column,
  Columns,
  DescriptionList,
  Icon,
  IconButton,
  Paragraph,
  Span,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import {
  StatusTag,
  Callout,
  Figure,
  PageHeader,
  dollars,
  money,
  shortDay,
  useChange,
} from '../blocks/fintech-kit';
import { saveFile } from '../blocks/file-save';
import { SectionBox } from '../blocks/section-box';
import { bankApi, type Statement } from '../api';

export async function statementsLoader() {
  return bankApi.statements();
}

/** A statement as a small CSV: the demo has no PDF to give. */
function download({ id, month, period, balance, paidOn }: Statement) {
  const rows = [
    ['Statement', 'Period', 'Balance', 'Paid', 'Note'],
    [month, period, balance.toFixed(2), paidOn ?? 'Not yet', 'Demo, not real'],
  ];
  const csv = rows
    .map(row => row.map(cell => `"${cell}"`).join(','))
    .join('\n');
  saveFile(`thistlebrook-${id}.csv`, csv, 'text/csv');
}

function Paid({ statement, due }: { statement: Statement; due: string }) {
  return statement.paidOn ? (
    <StatusTag color="success" icon="check">
      Paid {statement.paidOn}
    </StatusTag>
  ) : (
    <StatusTag color="warning" icon="clock">
      Due {shortDay(due)}
    </StatusTag>
  );
}

/** The card's statements: this month's, where it went, and every one before. */
export function Statements() {
  const { current, spend, statements, next, autopay } =
    useLoaderData<typeof statementsLoader>();
  const { busy, error, run } = useChange();
  return (
    <>
      <PageHeader
        title="Statements"
        description="Every month of the Everyday card."
      />
      <Columns>
        <Column sizeDesktop="5">
          <SectionBox
            title="December statement"
            note={current.period}
            actions={<Paid statement={current} due={current.due} />}
            style={{ height: '100%' }}
          >
            <Figure
              label={current.paidOn ? 'Paid in full' : 'Statement balance'}
              value={money(current.balance)}
              size="2"
            />
            <DescriptionList hasDividers mt="4">
              <DescriptionList.Item
                label="Minimum due"
                value={money(current.minimum)}
              />
              <DescriptionList.Item
                label="Previous balance"
                value={money(current.previous)}
              />
              <DescriptionList.Item
                label="Payments and credits"
                value={money(current.payments)}
              />
              <DescriptionList.Item
                label="Purchases"
                value={money(current.purchases, { sign: true })}
              />
            </DescriptionList>
            {error && (
              <Callout
                color="danger"
                icon="circle-exclamation"
                title={error}
                role="alert"
              />
            )}
            <Buttons mt="4" mb="2">
              {!current.paidOn && (
                <Button
                  color="primary"
                  isLoading={busy}
                  onClick={() => void run(bankApi.pay)}
                >
                  Pay {money(current.balance)} now
                </Button>
              )}
              <Button onClick={() => download(current)}>
                <Icon name="download" />
                <Span>Download</Span>
              </Button>
            </Buttons>
            <Paragraph textSize="7" textColor="grey" role="status">
              {current.paidOn
                ? 'Paid from Checking ••0003, in demo dollars.'
                : next
                  ? `Autopay pays ${money(next.amount)} on ${shortDay(next.date)}. `
                  : autopay
                    ? 'Autopay is on. '
                    : 'Autopay is off. '}
              {!current.paidOn && (
                <Link to="/app/cards/autopay">Change autopay</Link>
              )}
            </Paragraph>
          </SectionBox>
        </Column>
        <Column sizeDesktop="7">
          <ChartPanel
            icon="chart-bar"
            title="Where it went"
            note="December statement, by category"
            style={{ height: '100%' }}
          >
            <BarChart
              label="December statement by category"
              orientation="vertical"
              data={spend}
              dataKey="category"
              series={[{ name: 'amount', label: 'Spent', color: 'primary' }]}
              valueFormatter={dollars}
              hasLegend={false}
              yAxisProps={{ width: 110 }}
              height={300}
            />
          </ChartPanel>
        </Column>
      </Columns>
      <SectionBox icon="folder-open" title="All statements" flush pb="4">
        <Table
          isResponsive
          aria-label="Every statement"
          isFullwidth
          isHoverable
          mb="0"
        >
          <Thead>
            <Tr>
              <Th scope="col">Statement</Th>
              <Th scope="col" displayMobile="none">
                Period
              </Th>
              <Th scope="col" textAlign="right">
                Balance
              </Th>
              <Th scope="col" displayMobile="none">
                Status
              </Th>
              <Th scope="col">
                <Span visibility="sr-only">Download</Span>
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {statements.map(statement => (
              <Tr key={statement.id}>
                <Th scope="row">
                  {statement.month}
                  {/* The status, whose column a phone has no room for. */}
                  <Block mt="1" mb="0" displayTablet="none">
                    <Paid statement={statement} due={current.due} />
                  </Block>
                </Th>
                <Td displayMobile="none">{statement.period}</Td>
                <Td textAlign="right">{money(statement.balance)}</Td>
                <Td displayMobile="none">
                  <Paid statement={statement} due={current.due} />
                </Td>
                <Td textAlign="right">
                  <IconButton
                    icon="download"
                    size="small"
                    aria-label={`Download ${statement.month}`}
                    onClick={() => download(statement)}
                  />
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </SectionBox>
    </>
  );
}

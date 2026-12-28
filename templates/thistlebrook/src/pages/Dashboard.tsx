import { useState } from 'react';
import { Link, useLoaderData } from 'react-router';
import {
  Block,
  Button,
  Buttons,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  Progress,
  SegmentedControl,
  Span,
  Strong,
  Timeline,
} from '@allxsmith/bestax-bulma';
import { AreaChart, Heatmap } from '@allxsmith/bestax-charts';
import { useSession } from '../blocks/auth-kit';
import { ChartPanel, Sparkline } from '../blocks/chart-panel';
import {
  StatusTag,
  PageHeader,
  PaymentRow,
  dollars,
  ending,
  money,
  shortDay,
  FreezeSwitch,
} from '../blocks/fintech-kit';
import { KpiTile } from '../blocks/kpi-tile';
import { SectionBox } from '../blocks/section-box';
import { bankApi, type Overview } from '../api';
import { CardFace } from '../composites/CardFace';
import { useNarrow } from '../composites/useNarrow';
import { exact } from '../data/budgets';

export async function dashboardLoader() {
  return bankApi.overview();
}

const CENTS = { style: 'currency', currency: 'USD' } as const;
const RANGES = [
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
];

/** The customer's home: what they have, owe and spend, and what's next. */
export function Dashboard() {
  const data = useLoaderData<typeof dashboardLoader>();
  const session = useSession();
  const { card } = data;
  const first = session?.user.name.split(' ')[0];
  return (
    <>
      <PageHeader
        title={first ? `Welcome back, ${first}` : 'Welcome back'}
        description="Where the money stands on December 16, 2026, the demo's today."
        actions={
          <>
            <Button as={Link} to="/app/bills">
              <Icon name="file-invoice" />
              <Span>Pay bills</Span>
            </Button>
            <Button as={Link} to="/app/move" color="primary">
              <Icon name="right-left" />
              <Span>Move money</Span>
            </Button>
          </>
        }
      />
      <Tiles data={data} />
      <Columns>
        <Column sizeDesktop="two-thirds">
          <Balances data={data} />
        </Column>
        <Column sizeDesktop="one-third">
          <SectionBox
            icon="credit-card"
            title={card.name}
            note={`Ending ${card.last4}`}
            style={{ height: '100%' }}
          >
            <CardFace
              design={card.design}
              holder={card.holder ?? session?.user.name}
              lastFour={card.last4}
              frozen={card.frozen}
            />
            <Block mt="4">
              <FreezeSwitch frozen={card.frozen} onFreeze={bankApi.freeze}>
                Freeze the card
              </FreezeSwitch>
            </Block>
            <Flex justifyContent="space-between" gap="2" mb="1">
              <Span textColor="grey" textSize="7">
                Spent this month
              </Span>
              <Strong textSize="7">
                {dollars(card.spent)} of {dollars(card.limits.monthly)}
              </Strong>
            </Flex>
            <Progress
              aria-label="Spent this month, of the card's limit"
              value={card.spent}
              max={card.limits.monthly}
              size="small"
              color={card.spent > card.limits.monthly ? 'danger' : 'primary'}
              mb="4"
            />
            <Buttons mb="0">
              <Button as={Link} to="/app/cards" size="small">
                <Icon name="sliders" />
                <Span>Controls</Span>
              </Button>
              <Button as={Link} to="/app/rewards" size="small">
                <Icon name="gift" />
                <Span>Rewards</Span>
              </Button>
            </Buttons>
          </SectionBox>
        </Column>
      </Columns>
      <Columns>
        <Column sizeDesktop="half">
          <ChartPanel
            icon="calendar-days"
            title="When the card is used"
            note="Card spending by day, the last twelve weeks"
            style={{ height: '100%' }}
          >
            <Heatmap
              label="Card spending by week and day"
              data={data.spend.rows}
              dataKey={{ x: 'week', y: 'day', value: 'spent' }}
              xCategories={data.spend.weeks}
              yCategories={data.spend.days}
              highColor="primary"
              valueLabel="Spent"
              valueFormatter={dollars}
              height={260}
            />
          </ChartPanel>
        </Column>
        <Column sizeDesktop="half">
          <Budgets data={data} />
        </Column>
      </Columns>
      <Columns>
        <Column sizeDesktop="two-thirds">
          <SectionBox
            icon="receipt"
            title="Recent activity"
            note="Every account and card"
            flush
            pb="3"
            style={{ height: '100%' }}
          >
            {data.activity.map(payment => (
              <Block key={payment.id} id={payment.id} mb="0">
                <PaymentRow
                  icon={payment.icon}
                  title={payment.title}
                  detail={`${payment.category} · ${payment.when} · ${payment.account}`}
                  amount={money(payment.amount, { sign: true })}
                  tone={payment.amount > 0 ? 'success' : undefined}
                />
              </Block>
            ))}
          </SectionBox>
        </Column>
        <Column sizeDesktop="one-third">
          <SectionBox
            icon="calendar-check"
            title="Coming up"
            note="Bills, payday and the card"
            style={{ height: '100%' }}
          >
            <Timeline titleAs="h3" aria-label="Coming up">
              {data.upcoming.slice(0, 4).map(next => (
                <Timeline.Item
                  key={next.id}
                  title={next.title}
                  time={shortDay(next.date)}
                  dateTime={next.date}
                  color={next.amount > 0 ? 'success' : 'primary'}
                >
                  <Flex alignItems="center" gap="2">
                    <Strong>{money(next.amount, { sign: true })}</Strong>
                    <StatusTag color={next.amount > 0 ? 'success' : undefined}>
                      {next.tag}
                    </StatusTag>
                  </Flex>
                </Timeline.Item>
              ))}
            </Timeline>
            <Button as={Link} to="/app/move#on-its-way" size="small" mt="4">
              Everything on its way
            </Button>
          </SectionBox>
        </Column>
      </Columns>
    </>
  );
}

function Tiles({ data }: { data: Overview }) {
  const { card } = data;
  const size = useNarrow() ? 'small' : undefined;
  return (
    <Columns isMultiline isMobile>
      {data.accounts.map((account, at) => (
        <Column key={account.id} sizeMobile="half" sizeDesktop="one-quarter">
          <KpiTile
            size={size}
            label={`${account.name} ${ending(account.last4)}`}
            value={account.balance}
            format={CENTS}
            locale="en-US"
            change={account.change}
            changeFormat={{ ...CENTS, trailingZeroDisplay: 'stripIfInteger' }}
            description={account.note}
            icon={account.icon}
            color={at === 0 ? 'primary' : 'success'}
          >
            <Sparkline
              label={`${account.name} balance, the last 30 days`}
              values={account.trend}
              color={at === 0 ? 'primary' : 'success'}
            />
          </KpiTile>
        </Column>
      ))}
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={size}
          label="Everyday card"
          value={card.balance}
          format={CENTS}
          locale="en-US"
          description={
            card.balance <= 0
              ? 'paid in full'
              : `due ${shortDay(card.due)}${card.autopay.on ? ', on autopay' : ''}`
          }
          icon="credit-card"
          color="info"
        >
          <Sparkline
            label="Everyday card balance, the last twelve weeks"
            values={data.cardTrend}
            color="info"
          />
        </KpiTile>
      </Column>
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={size}
          label="Available credit"
          value={card.available}
          format={CENTS}
          locale="en-US"
          description={`of ${dollars(card.limit)}`}
          icon="gauge-high"
          color="warning"
        >
          <Sparkline
            label="Available credit, the last twelve weeks"
            values={data.creditTrend}
            color="warning"
          />
        </KpiTile>
      </Column>
    </Columns>
  );
}

function Balances({ data }: { data: Overview }) {
  const [range, setRange] = useState('90');
  return (
    <ChartPanel
      icon="chart-area"
      title="Balances"
      note={`Checking and savings, the last ${range} days`}
      actions={
        <SegmentedControl
          aria-label="How far back"
          size="small"
          value={range}
          onChange={setRange}
        >
          {RANGES.map(({ value, label }) => (
            <SegmentedControl.Segment key={value} value={value}>
              {label}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      }
      style={{ height: '100%' }}
    >
      <AreaChart
        label="Checking and savings balances by day"
        data={data.balances.slice(-Number(range))}
        dataKey="day"
        series={[
          { name: 'savings', label: 'Savings', color: 'success' },
          { name: 'checking', label: 'Checking', color: 'primary' },
        ]}
        valueFormatter={dollars}
        hasGradient
        hasLegend
        height={320}
      />
    </ChartPanel>
  );
}

function Budgets({ data }: { data: Overview }) {
  return (
    <SectionBox
      icon="chart-pie"
      title="Budgets"
      note="December, 15 days left"
      actions={
        <Button as={Link} to="/app/budgets" size="small">
          All budgets
        </Button>
      }
      style={{ height: '100%' }}
    >
      {data.budgets.map(({ id, name, icon, spent, limit, status }) => {
        const over = status === 'over';
        const near = status === 'near';
        return (
          <Block key={id} mb="4">
            {/* On a narrow screen a long amount goes under the name, whole. */}
            <Flex
              justifyContent="space-between"
              flexWrap="wrap"
              columnGap="2"
              mb="1"
            >
              <Span>
                <Icon name={icon} size="small" textColor="grey" mr="2" />
                {name}
              </Span>
              <Span
                textColor={over ? 'danger' : 'grey'}
                colorShade={over ? 'on-scheme' : undefined}
                textWeight={over ? 'semibold' : undefined}
                style={{ whiteSpace: 'nowrap' }}
              >
                {exact(spent)} of {dollars(limit)}
                {over && ', over'}
                {near && ', nearly gone'}
              </Span>
            </Flex>
            <Progress
              aria-label={`${name}, spent of its budget`}
              value={Math.min(spent, limit)}
              max={limit}
              size="small"
              color={over ? 'danger' : near ? 'warning' : 'primary'}
              mb="0"
            />
          </Block>
        );
      })}
      <Paragraph textSize="7" textColor="grey" mt="4" mb="0">
        {data.budgets.length
          ? 'Card and account spending, by category.'
          : 'No budgets yet.'}
      </Paragraph>
    </SectionBox>
  );
}

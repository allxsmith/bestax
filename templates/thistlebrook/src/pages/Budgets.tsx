import { useEffect, useRef, useState } from 'react';
import { useLoaderData } from 'react-router';
import {
  Block,
  Button,
  Column,
  Columns,
  EmptyState,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Progress,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { BarChart, PieChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { Callout, PageHeader, StatusTag, dollars } from '../blocks/fintech-kit';
import { focusIfLost } from '../blocks/lost-focus';
import { SectionBox } from '../blocks/section-box';
import { bankApi, type BudgetLine, type BudgetsData } from '../api';
import { BudgetDialog } from '../composites/BudgetDialog';
import { exact } from '../data/budgets';
import type { CategoryId } from '../data/seed';

export const budgetsLoader = () => bankApi.budgets();

/** A category keeps its color, whichever others have a budget. */
const COLORS = {
  groceries: 'primary',
  dining: 'info',
  transport: 'success',
  fun: 'warning',
  bills: 'danger',
  shopping: 'grey',
} as const;

const add = (list: number[]) => list.reduce((sum, one) => sum + one, 0);

/** What's left of a budget, or how far over it is. */
const standing = ({ spent, limit }: BudgetLine) =>
  spent > limit
    ? `${exact(spent - limit)} over ${dollars(limit)}`
    : `${exact(limit - spent)} left of ${dollars(limit)}`;

/** The month's spending against the limits the customer set. */
export function Budgets() {
  const data = useLoaderData<typeof budgetsLoader>();
  const { budgets, free, month, daysLeft } = data;
  const [open, setOpen] = useState<{ id?: CategoryId }>();
  const [said, setSaid] = useState('');
  const openerRef = useRef<HTMLElement>(null);
  const show = (pressed: HTMLElement, id?: CategoryId) => {
    openerRef.current = pressed;
    setSaid('');
    setOpen({ id });
  };
  // The button that opened the dialog can be gone once it has saved: the last
  // category to add, or a budget taken away. The list takes the focus then.
  // Safari doesn't focus a button that's clicked, so one still there gets it.
  useEffect(() => {
    if (!said) return;
    const opener = openerRef.current;
    focusIfLost(
      opener?.isConnected ? opener : document.getElementById('by-category')
    );
  }, [said, data]);
  const done = (words: string) => {
    setOpen(undefined);
    setSaid(words);
  };
  return (
    <>
      <PageHeader
        title="Budgets"
        description={`${month}, with ${daysLeft} days left.`}
        actions={
          free.length > 0 && (
            <Button
              color="primary"
              onClick={event => show(event.currentTarget)}
            >
              <Icon name="plus" />
              <Span>Add a budget</Span>
            </Button>
          )
        }
      />
      {said && (
        <Callout color="success" icon="check" title={said} role="status" />
      )}
      {budgets.length > 0 && (
        <Columns>
          <Column sizeDesktop="one-third">
            <SoFar data={data} />
          </Column>
          <Column sizeDesktop="two-thirds">
            <ByCategory data={data} onChange={show} />
          </Column>
        </Columns>
      )}
      {budgets.length > 0 ? (
        <Months data={data} />
      ) : (
        <SectionBox id="by-category" tabIndex={-1}>
          <EmptyState
            icon={<Icon name="chart-pie" />}
            title="No budgets yet"
            description="Pick something you spend on and set what it can come to in a month."
          >
            <EmptyState.Actions>
              <Button
                color="primary"
                onClick={event => show(event.currentTarget)}
              >
                Add your first budget
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        </SectionBox>
      )}
      {open && (
        <BudgetDialog
          data={data}
          id={open.id}
          onClose={() => setOpen(undefined)}
          onSaved={done}
        />
      )}
    </>
  );
}

function SoFar({ data: { budgets, daysLeft } }: { data: BudgetsData }) {
  const spent = add(budgets.map(one => one.spent));
  const limit = add(budgets.map(one => one.limit));
  const left = limit - spent;
  return (
    <ChartPanel
      icon="chart-pie"
      title="The month so far"
      style={{ height: '100%' }}
    >
      <PieChart
        isDonut
        hasLegend
        label="This month's spending by budget"
        description={`${exact(spent)} of ${dollars(limit)} spent.`}
        data={budgets.map(one => ({
          name: one.name,
          value: one.spent,
          color: COLORS[one.id],
        }))}
        centerLabel={dollars(spent)}
        valueFormatter={dollars}
        height={280}
      />
      <Paragraph textAlign="centered" mt="3" mb="0">
        {left >= 0 ? (
          <>
            {exact(left)} left of {dollars(limit)}, about{' '}
            <Strong>{dollars(Math.floor(left / daysLeft))} a day</Strong>
          </>
        ) : (
          <Strong>
            {exact(-left)} over {dollars(limit)}
          </Strong>
        )}
      </Paragraph>
    </ChartPanel>
  );
}

function ByCategory({
  data: { budgets, gone },
  onChange,
}: {
  data: BudgetsData;
  onChange: (pressed: HTMLElement, id: CategoryId) => void;
}) {
  return (
    <SectionBox
      id="by-category"
      tabIndex={-1}
      icon="list-check"
      title="By category"
      note="What's left, and where an even month would be"
      style={{ height: '100%' }}
    >
      <Block role="list" mb="0">
        {budgets.map(budget => (
          <Block key={budget.id} role="listitem" mb="4">
            <BudgetRow budget={budget} gone={gone} onChange={onChange} />
          </Block>
        ))}
      </Block>
      <Paragraph textSize="7" textColor="grey" mb="0">
        The line on each bar marks today. The rent isn't in Bills.
      </Paragraph>
    </SectionBox>
  );
}

function BudgetRow({
  budget,
  gone,
  onChange,
}: {
  budget: BudgetLine;
  gone: number;
  onChange: (pressed: HTMLElement, id: CategoryId) => void;
}) {
  const { id, name, icon, spent, limit, status } = budget;
  const fast = status === 'fine' && spent / limit > gone;
  return (
    <Flex alignItems="center" gap="3">
      <Icon name={icon} textColor="grey" />
      <Block mb="0" flexGrow="1" style={{ minWidth: 0 }}>
        <Flex alignItems="center" flexWrap="wrap" columnGap="2" mb="1">
          <Span textWeight="medium">{name}</Span>
          {status === 'over' && (
            <StatusTag color="danger" icon="triangle-exclamation">
              Over
            </StatusTag>
          )}
          {status === 'near' && (
            <StatusTag color="warning" icon="gauge-high">
              Nearly gone
            </StatusTag>
          )}
          <Span
            textColor="grey"
            textSize="7"
            ml="auto"
            style={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}
          >
            {standing(budget)}
          </Span>
        </Flex>
        <PaceBar
          name={name}
          spent={spent}
          limit={limit}
          gone={gone}
          status={status}
        />
        {fast && (
          <Paragraph textSize="7" textColor="grey" mt="1">
            Going faster than the month
          </Paragraph>
        )}
      </Block>
      <IconButton
        icon="pen"
        size="small"
        aria-label={`Change the ${name} budget`}
        onClick={event => onChange(event.currentTarget, id)}
      />
    </Flex>
  );
}

/** How much of a budget is spent, with a line where an even month would be. */
function PaceBar({
  name,
  spent,
  limit,
  gone,
  status,
}: {
  name: string;
  spent: number;
  limit: number;
  gone: number;
  status: BudgetLine['status'];
}) {
  return (
    <Block mb="0" style={{ position: 'relative' }}>
      <Progress
        aria-label={`${name}, spent of its budget`}
        value={Math.min(spent, limit)}
        max={limit}
        size="small"
        color={
          status === 'over'
            ? 'danger'
            : status === 'near'
              ? 'warning'
              : 'primary'
        }
        mb="0"
      />
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          insetBlock: -3,
          insetInlineStart: `${gone * 100}%`,
          width: 2,
          background: 'var(--bulma-text-strong)',
        }}
      />
    </Block>
  );
}

function Months({ data: { month, months, budgets } }: { data: BudgetsData }) {
  const limit = add(budgets.map(one => one.limit));
  return (
    <ChartPanel
      icon="chart-column"
      title="Six months"
      note={`Everything with a budget now. The dashed line is today's limits, ${dollars(limit)}.`}
    >
      <BarChart
        label="Spending in budgets by month"
        description={`Today's limits come to ${dollars(limit)}.`}
        data={months}
        dataKey="month"
        series={[{ name: 'spent', label: 'Spent', color: 'primary' }]}
        valueFormatter={dollars}
        referenceLines={[
          {
            y: limit,
            ifOverflow: 'extendDomain',
          },
        ]}
        height={260}
      />
      <Paragraph textSize="7" textColor="grey" mt="3" mb="0">
        {month} isn't over yet.
      </Paragraph>
    </ChartPanel>
  );
}

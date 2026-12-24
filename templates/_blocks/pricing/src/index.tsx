/**
 * Pricing: plans side by side, the popular one on primary, priced by the
 * month with a monthly or yearly switch, or by any unit with none; and a
 * table that compares every plan row by row, which turns into tabs of one
 * plan at a time on a phone.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import { useState, type ReactNode } from 'react';
import {
  Box,
  Card,
  Cell,
  Flex,
  Grid,
  Icon,
  IconText,
  ListItem,
  Paragraph,
  SegmentedControl,
  Span,
  Table,
  Tabs,
  Tag,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';

export interface Plan {
  name: string;
  /** A Font Awesome icon's name for the plan's tile. */
  icon: string;
  /**
   * The price in dollars, with cents where it has them: a month's, billed
   * monthly, where the plans bill by the month or the year, and otherwise
   * the price of one `unit`.
   * A plan bills where the plans do and its price is above 0, so a free
   * plan never shows a bill.
   */
  price: number;
  /**
   * A year's bill, where it isn't ten of the monthly price. Give it to every
   * plan that bills, or to none, and say what it saves in `yearlyNote`.
   */
  yearly?: number;
  /**
   * The words after this plan's price, in place of the plans' `unit`, such
   * as `for good` on a free plan. They change only the words: a plan that
   * bills is still priced by the month or the year.
   */
  unit?: string;
  /**
   * A line under this plan's price, such as `No card, no time limit` on a
   * free plan, below the billing line where the plan bills.
   */
  note?: string;
  blurb: string;
  features: string[];
  /** The plan picked out on primary, with the plans' `popularLabel` on a tag. */
  popular?: boolean;
}

export type Period = 'monthly' | 'yearly';

/**
 * `dollars` times `scale`, to whole dollars, or to cents for a plan priced
 * with them. It scales whole cents, since 1.13 * 1.5 falls just short of the
 * half cent that rounds up.
 */
const rounded = ({ price, yearly = 0 }: Plan, dollars: number, scale = 1) =>
  Number.isInteger(price) && Number.isInteger(yearly)
    ? Math.round(dollars * scale)
    : Math.round(Math.round(dollars * 100) * scale) / 100;

/** `1,200` or `3.99`: cents only where there are some. */
const inDollars = (dollars: number) =>
  dollars.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(dollars) ? 0 : 2,
    maximumFractionDigits: 2,
  });

/**
 * A yearly bill: the plan's own, or ten of the monthly prices it shows, two
 * months free.
 */
export const yearlyTotal = (plan: Plan, scale = 1) =>
  plan.yearly === undefined
    ? rounded(plan, rounded(plan, plan.price, scale) * 10)
    : rounded(plan, plan.yearly, scale);

/** What a plan costs a month: billed monthly, or its yearly bill spread over twelve. */
export const monthlyPrice = (plan: Plan, period: Period, scale = 1) =>
  period === 'yearly'
    ? rounded(plan, yearlyTotal(plan, scale) / 12)
    : rounded(plan, plan.price, scale);

/** Monthly or yearly, with a tag that says what yearly saves. */
export function BillingSwitch({
  value,
  onChange,
  yearlyNote = 'Yearly: 2 months free',
}: {
  value: Period;
  onChange: (period: Period) => void;
  /** What the tag says yearly saves. */
  yearlyNote?: string;
}) {
  return (
    <Flex justifyContent="center" alignItems="center" gap="3" flexWrap="wrap">
      <SegmentedControl
        aria-label="Billing"
        color="primary"
        value={value}
        onChange={next => onChange(next === 'yearly' ? 'yearly' : 'monthly')}
      >
        <SegmentedControl.Segment value="monthly">
          <Icon name="calendar-day" />
          <span>Monthly</span>
        </SegmentedControl.Segment>
        <SegmentedControl.Segment value="yearly">
          <Icon name="calendar" />
          <span>Yearly</span>
        </SegmentedControl.Segment>
      </SegmentedControl>
      <Tag isRounded backgroundColor="success" backgroundColorShade="soft">
        <Icon
          name="gift"
          size="small"
          textColor="success"
          colorShade="on-scheme"
        />
        <Span textColor="success" colorShade="on-scheme">
          {yearlyNote}
        </Span>
      </Tag>
    </Flex>
  );
}

/**
 * What the popular plan is written in: `white`, or `invert`, the color that
 * reads on primary, for a site whose primary is too light for white.
 */
export type PopularInk = 'white' | 'invert';

const INKS = {
  white: {
    ink: { textColor: 'white' },
    faint: { textColor: 'primary', colorShade: '90' },
    tile: { bgColor: 'primary', backgroundColorShade: '25' },
  },
  invert: {
    ink: { textColor: 'primary', colorShade: 'invert' },
    faint: { textColor: 'primary', colorShade: 'invert' },
    tile: { bgColor: 'primary', backgroundColorShade: '70' },
  },
} as const;

function PlanBody({
  plan,
  period,
  scale,
  unit,
  billing,
  popularLabel,
  popularInk,
  action,
}: {
  plan: Plan;
  period: Period;
  scale: number;
  unit: string;
  billing: boolean;
  popularLabel: string;
  popularInk: PopularInk;
  action: ReactNode;
}) {
  const on = Boolean(plan.popular);
  const bills = billing && plan.price > 0;
  const price = bills
    ? monthlyPrice(plan, period, scale)
    : rounded(plan, plan.price, scale);
  const { ink, faint, tile } = INKS[popularInk];
  const lines = [
    bills &&
      (period === 'yearly'
        ? `$${inDollars(yearlyTotal(plan, scale))} billed once a year`
        : 'Billed monthly, cancel any time'),
    plan.note,
  ].filter((line): line is string => Boolean(line));
  const weak = on ? faint : ({ textColor: 'grey' } as const);
  return (
    <>
      <Flex justifyContent="space-between" alignItems="center">
        <Icon
          name={plan.icon}
          size="large"
          textSize="4"
          radius="large"
          {...(on
            ? { ...tile, ...ink }
            : ({
                bgColor: 'primary',
                backgroundColorShade: 'soft',
                textColor: 'primary',
                colorShade: 'on-scheme',
              } as const))}
        />
        {on && (
          <Tag isRounded color="white">
            <Icon name="star" size="small" />
            <span>{popularLabel}</span>
          </Tag>
        )}
      </Flex>
      <Title
        as="h3"
        textSize="5"
        textWeight="semibold"
        mt="4"
        mb="1"
        {...(on ? ink : {})}
      >
        {plan.name}
      </Title>
      <Paragraph {...weak}>{plan.blurb}</Paragraph>
      <Paragraph mt="5">
        <Span textSize="1" textWeight="bold" {...(on ? ink : {})}>
          ${inDollars(price)}
        </Span>{' '}
        <Span {...weak}>{plan.unit ?? unit}</Span>
      </Paragraph>
      {lines.map(line => (
        <Paragraph key={line} textSize="7" {...weak}>
          {line}
        </Paragraph>
      ))}
      <Box shadow="shadowless" p="0" mt="5" mb="0" bgColor="inherit">
        {action}
      </Box>
      <UnorderedList mt="5">
        {plan.features.map(feature => (
          <ListItem key={feature} mb="3">
            {/*
              The check and the words are two flex items on one line, so a
              wrapped line starts under the words with the check hanging
              beside them; display names the flex container, without which
              flexWrap gives no class. A word too wide for the card, such as
              an address, breaks rather than run past it, which no helper
              does.
            */}
            <IconText
              iconProps={{
                name: 'check',
                ...(on
                  ? ink
                  : ({
                      textColor: 'primary',
                      colorShade: 'on-scheme',
                    } as const)),
              }}
              display="inline-flex"
              flexWrap="nowrap"
              {...(on ? ink : {})}
              style={{ overflowWrap: 'anywhere' }}
            >
              {feature}
            </IconText>
          </ListItem>
        ))}
      </UnorderedList>
    </>
  );
}

/**
 * The plans side by side, one column on a phone and three from the desktop,
 * with the billing switch above them where they bill by the month or the
 * year. `scale` multiplies every price, for a page that sizes plans by
 * usage. `action` is each plan's button, given the plan and the billing the
 * switch is on, so its link can carry both.
 */
export function PricingPlans({
  plans,
  scale = 1,
  unit = '/ month',
  billing = true,
  popularLabel = 'Most popular',
  popularInk = 'white',
  yearlyNote,
  action,
}: {
  plans: Plan[];
  scale?: number;
  /**
   * The words after each price, such as `/ person / month`, or `a seat`
   * for plans that don't bill.
   */
  unit?: string;
  /**
   * Whether the plans bill by the month or the year, with the switch and a
   * billing line under each price above 0. Off, each plan shows its `price`
   * as it is.
   */
  billing?: boolean;
  /** The words on the popular plan's tag. */
  popularLabel?: string;
  popularInk?: PopularInk;
  /** What the switch's tag says yearly saves, for plans with a `yearly` bill. */
  yearlyNote?: string;
  action: (plan: Plan, period: Period) => ReactNode;
}) {
  const [period, setPeriod] = useState<Period>('monthly');
  const body = (plan: Plan) => (
    <PlanBody
      plan={plan}
      period={period}
      scale={scale}
      unit={unit}
      billing={billing}
      popularLabel={popularLabel}
      popularInk={popularInk}
      action={action(plan, period)}
    />
  );
  return (
    <>
      {billing && (
        <BillingSwitch
          value={period}
          onChange={setPeriod}
          yearlyNote={yearlyNote}
        />
      )}
      <Grid
        isFixed
        fixedCols={1}
        fixedColsDesktop={3}
        gap={5}
        mt={billing ? '6' : undefined}
      >
        {plans.map(plan => (
          <Cell key={plan.name}>
            {plan.popular ? (
              <Box
                bgColor="primary"
                {...INKS[popularInk].ink}
                fullHeight
                shadow="shadowless"
                p="5"
              >
                {body(plan)}
              </Box>
            ) : (
              <Card fullHeight>
                <Card.Content>{body(plan)}</Card.Content>
              </Card>
            )}
          </Cell>
        ))}
      </Grid>
    </>
  );
}

/** A plan's value in a row: a tick, a dash, or words. */
export type PlanValue = string | boolean;

export interface CompareGroup {
  icon: string;
  title: string;
  rows: { label: string; values: PlanValue[] }[];
}

function Value({ value }: { value: PlanValue }) {
  if (value === true)
    return (
      <Icon
        name="check"
        textColor="primary"
        colorShade="on-scheme"
        ariaLabel="Included"
      />
    );
  if (value === false)
    return (
      <Icon name="minus" textColor="grey-light" ariaLabel="Not included" />
    );
  return <Span textWeight="semibold">{value}</Span>;
}

/**
 * Every plan, row by row, in groups: a table from a tablet up, with the
 * popular plan's column on primary's soft shade, and tabs of one plan at a
 * time on a phone, named without their icons so three fit its width.
 */
export function CompareTable({
  plans,
  groups,
}: {
  plans: Plan[];
  groups: CompareGroup[];
}) {
  // The popular plan's column is shaded; with none, nothing is, and the
  // phone's tabs open on the first plan.
  const popular = plans.findIndex(plan => plan.popular);
  const soft = (i: number) =>
    i === popular
      ? ({ backgroundColor: 'primary', backgroundColorShade: 'soft' } as const)
      : {};
  return (
    <>
      <Box
        shadow="shadowless"
        p="0"
        bgColor="inherit"
        visibilityMobile="hidden"
      >
        <Table isFullwidth isHoverable>
          <Table.Thead>
            <Table.Tr>
              <Table.Th scope="col">Plan</Table.Th>
              {plans.map((plan, i) => (
                <Table.Th
                  key={plan.name}
                  scope="col"
                  textAlign="centered"
                  {...soft(i)}
                >
                  {plan.name}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          {groups.map(group => (
            <Table.Tbody key={group.title}>
              <Table.Tr>
                <Table.Th colSpan={plans.length + 1} scope="rowgroup">
                  <IconText
                    iconProps={{
                      name: group.icon,
                      textColor: 'primary',
                      colorShade: 'on-scheme',
                    }}
                    display="inline-flex"
                    flexWrap="nowrap"
                  >
                    <span>{group.title}</span>
                  </IconText>
                </Table.Th>
              </Table.Tr>
              {group.rows.map(row => (
                <Table.Tr key={row.label}>
                  <Table.Th scope="row" textWeight="normal">
                    {row.label}
                  </Table.Th>
                  {plans.map((plan, i) => (
                    <Table.Td key={plan.name} textAlign="centered" {...soft(i)}>
                      <Value value={row.values[i] ?? false} />
                    </Table.Td>
                  ))}
                </Table.Tr>
              ))}
            </Table.Tbody>
          ))}
        </Table>
      </Box>
      <Box
        shadow="shadowless"
        p="0"
        bgColor="inherit"
        visibilityTablet="hidden"
      >
        <Tabs defaultValue={Math.max(0, popular)} isFullwidth>
          <Tabs.List>
            {plans.map((plan, i) => (
              // No icon, so three plans' names fit a phone's width; the
              // cards above carry each plan's icon.
              <Tabs.Tab key={plan.name} index={i}>
                {plan.name}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          <Tabs.Content>
            {plans.map((plan, i) => (
              <Tabs.Content.Item key={plan.name} index={i}>
                {groups.map(group => (
                  <Box
                    key={group.title}
                    shadow="shadowless"
                    p="0"
                    bgColor="inherit"
                  >
                    <Box
                      shadow="shadowless"
                      bgColor="scheme-main-ter"
                      p="3"
                      mb="0"
                      radius="radiusless"
                    >
                      <IconText
                        textWeight="semibold"
                        iconProps={{
                          name: group.icon,
                          textColor: 'primary',
                          colorShade: 'on-scheme',
                        }}
                        display="inline-flex"
                        flexWrap="nowrap"
                      >
                        <span>{group.title}</span>
                      </IconText>
                    </Box>
                    <Table isFullwidth>
                      <Table.Tbody>
                        {group.rows.map(row => (
                          <Table.Tr key={row.label}>
                            <Table.Th scope="row" textWeight="normal">
                              {row.label}
                            </Table.Th>
                            <Table.Td textAlign="right">
                              <Value value={row.values[i] ?? false} />
                            </Table.Td>
                          </Table.Tr>
                        ))}
                      </Table.Tbody>
                    </Table>
                  </Box>
                ))}
              </Tabs.Content.Item>
            ))}
          </Tabs.Content>
        </Tabs>
      </Box>
    </>
  );
}

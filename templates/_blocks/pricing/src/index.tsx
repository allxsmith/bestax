/**
 * Pricing: plans side by side, with a monthly or yearly switch, the popular
 * one on primary; and a table that compares every plan row by row, which
 * turns into tabs of one plan at a time on a phone.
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
  /** The price a month, billed monthly, in whole dollars. */
  monthly: number;
  blurb: string;
  features: string[];
  /** The plan picked out on primary, with a "Most popular" tag. */
  popular?: boolean;
}

export type Period = 'monthly' | 'yearly';

/** Yearly billing gives two months free: ten months' price over twelve. */
export const monthlyPrice = (plan: Plan, period: Period, scale = 1) =>
  Math.round(plan.monthly * scale * (period === 'yearly' ? 10 / 12 : 1));

/** A yearly bill: ten months of the monthly price, rounded once. */
export const yearlyTotal = (plan: Plan, scale = 1) =>
  Math.round(plan.monthly * scale * 10);

/** How much a plan's price is multiplied by: one number for every plan, or one per plan. */
export type PriceScale = number | ((plan: Plan) => number);

const scaleOf = (scale: PriceScale, plan: Plan) =>
  typeof scale === 'function' ? scale(plan) : scale;

/** Monthly or yearly, with a tag that says what yearly saves. */
export function BillingSwitch({
  value,
  onChange,
}: {
  value: Period;
  onChange: (period: Period) => void;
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
          Yearly: 2 months free
        </Span>
      </Tag>
    </Flex>
  );
}

function PlanBody({
  plan,
  period,
  scale,
  action,
}: {
  plan: Plan;
  period: Period;
  scale: number;
  action: ReactNode;
}) {
  const on = Boolean(plan.popular);
  const price = monthlyPrice(plan, period, scale);
  const weak = on
    ? ({ textColor: 'primary', colorShade: '90' } as const)
    : ({ textColor: 'grey' } as const);
  return (
    <>
      <Flex justifyContent="space-between" alignItems="center">
        <Icon
          name={plan.icon}
          size="large"
          textSize="4"
          radius="large"
          {...(on
            ? ({
                bgColor: 'primary',
                backgroundColorShade: '25',
                textColor: 'white',
              } as const)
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
            <span>Most popular</span>
          </Tag>
        )}
      </Flex>
      <Title
        as="h3"
        textSize="5"
        textWeight="semibold"
        mt="4"
        mb="1"
        textColor={on ? 'white' : undefined}
      >
        {plan.name}
      </Title>
      <Paragraph {...weak}>{plan.blurb}</Paragraph>
      <Paragraph mt="5">
        <Span
          textSize="1"
          textWeight="bold"
          textColor={on ? 'white' : undefined}
        >
          ${price}
        </Span>{' '}
        <Span {...weak}>/ month</Span>
      </Paragraph>
      <Paragraph textSize="7" {...weak}>
        {period === 'yearly'
          ? `$${yearlyTotal(plan, scale)} billed once a year`
          : 'Billed monthly, cancel any time'}
      </Paragraph>
      <Box shadow="shadowless" p="0" mt="5" mb="0" bgColor="inherit">
        {action}
      </Box>
      <UnorderedList mt="5">
        {plan.features.map(feature => (
          <ListItem key={feature} mb="3">
            <IconText textColor={on ? 'white' : undefined}>
              <Icon
                name="check"
                {...(on
                  ? { textColor: 'white' }
                  : { textColor: 'primary', colorShade: 'on-scheme' })}
              />
              <span>{feature}</span>
            </IconText>
          </ListItem>
        ))}
      </UnorderedList>
    </>
  );
}

/**
 * The plans side by side, one column on a phone and three from the desktop,
 * with the billing switch above them. `scale` multiplies the prices, one
 * number for every plan or a function giving each plan's, for a
 * page that sizes plans by usage. `action` is each plan's button.
 */
export function PricingPlans({
  plans,
  scale = 1,
  action,
}: {
  plans: Plan[];
  scale?: PriceScale;
  action: (plan: Plan) => ReactNode;
}) {
  const [period, setPeriod] = useState<Period>('monthly');
  return (
    <>
      <BillingSwitch value={period} onChange={setPeriod} />
      <Grid isFixed fixedCols={1} fixedColsDesktop={3} gap={5} mt="6">
        {plans.map(plan => (
          <Cell key={plan.name}>
            {plan.popular ? (
              <Box
                bgColor="primary"
                textColor="white"
                fullHeight
                shadow="shadowless"
                p="5"
              >
                <PlanBody
                  plan={plan}
                  period={period}
                  scale={scaleOf(scale, plan)}
                  action={action(plan)}
                />
              </Box>
            ) : (
              <Card fullHeight>
                <Card.Content>
                  <PlanBody
                    plan={plan}
                    period={period}
                    scale={scaleOf(scale, plan)}
                    action={action(plan)}
                  />
                </Card.Content>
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
 * time on a phone.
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
                  <IconText>
                    <Icon
                      name={group.icon}
                      textColor="primary"
                      colorShade="on-scheme"
                    />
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
              <Tabs.Tab key={plan.name} index={i} icon={plan.icon}>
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
                      <IconText textWeight="semibold">
                        <Icon
                          name={group.icon}
                          textColor="primary"
                          colorShade="on-scheme"
                        />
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

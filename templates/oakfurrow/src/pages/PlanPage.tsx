import { Link as RouterLink, useLoaderData } from 'react-router';
import {
  Box,
  Column,
  Columns,
  DescriptionList,
  Link,
  Paragraph,
  RadioCard,
  Radios,
} from '@allxsmith/bestax-bulma';
import {
  Callout,
  ChoiceGrid,
  PageHeader,
  useSavedChoice,
} from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { brokerApi } from '../api';
import { PLANS, planOf, writeRoom, type PlanId } from '../data/plans';

export async function planLoader() {
  return brokerApi.account();
}

/** The customer's plan, what it has room for, and the other two. */
export function PlanPage() {
  const account = useLoaderData<typeof planLoader>();
  const { value, choose, error } = useSavedChoice<PlanId>(
    account.plan,
    brokerApi.setPlan
  );
  const plan = planOf(value)!;
  return (
    <>
      <PageHeader
        title="Plan"
        description="How many watchlists you keep, and how many orders can wait."
      />
      <Columns>
        <Column sizeDesktop="7">
          <SectionBox
            icon="tags"
            title="Your plan"
            note="Nothing is charged, not even demo dollars"
          >
            {error && (
              <Callout
                color="danger"
                icon="circle-exclamation"
                title={error}
                role="alert"
              />
            )}
            <Radios
              aria-label="Your plan"
              name="plan"
              value={value}
              onChange={id => void choose(id as PlanId)}
            >
              <ChoiceGrid columns={1}>
                {PLANS.map(({ id, name, price, lists, orders }) => (
                  <RadioCard
                    key={id}
                    value={id}
                    title={`${name}, $${price} a month`}
                    description={`Room for ${writeRoom(lists, 'watchlist')} and ${writeRoom(orders, 'waiting order')}`}
                  />
                ))}
              </ChoiceGrid>
            </Radios>
          </SectionBox>
        </Column>
        <Column sizeDesktop="5">
          <Box>
            <DescriptionList hasDividers>
              <DescriptionList.Item
                label="Watchlists"
                value={`${account.lists.length}, of ${writeRoom(plan.lists, 'watchlist')}`}
              />
              <DescriptionList.Item
                label="Orders waiting"
                value={`${account.waiting.length}, of ${writeRoom(plan.orders, 'waiting order')}`}
              />
            </DescriptionList>
            <Paragraph mt="4" textSize="7">
              Trading is free on all three, and so is the card.{' '}
              <Link as={RouterLink} to="/pricing" textTransform="underlined">
                Compare the plans
              </Link>
            </Paragraph>
          </Box>
        </Column>
      </Columns>
    </>
  );
}

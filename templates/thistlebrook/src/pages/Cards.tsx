import { useState } from 'react';
import {
  Form,
  Link,
  useActionData,
  useLoaderData,
  useNavigate,
  useNavigation,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  DescriptionList,
  Divider,
  Flex,
  Icon,
  Paragraph,
  Progress,
  Span,
} from '@allxsmith/bestax-bulma';
import { PieChart, type ChartSlice } from '@allxsmith/bestax-charts';
import { StepUpDialog, useSession, withStepUp } from '../blocks/auth-kit';
import {
  LimitsDialog,
  NumberDialog,
  ReplaceDialog,
  TravelDialog,
} from '../blocks/card-dialogs';
import { ChartPanel } from '../blocks/chart-panel';
import {
  StatusTag,
  Callout,
  Figure,
  PageHeader,
  PaymentRow,
  dollars,
  ending,
  money,
  shortDay,
  useChange,
  FreezeSwitch,
  SavedSwitch,
} from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { bankApi, type CardsData } from '../api';
import { CardFace } from '../composites/CardFace';
import { CATEGORIES, CONTROLS } from '../data/seed';

export async function cardsLoader() {
  return bankApi.cards();
}

// Shows the virtual card's number, once the visitor confirms it's them.
export const cardsAction = ({ request }: ActionFunctionArgs) =>
  withStepUp(request, () => bankApi.reveal());

const COLORS = ['primary', 'info', 'success', 'warning', 'danger', 'grey'];

type Open = 'limits' | 'replace' | 'travel';

/** The card and everything a customer can do to it. */
export function Cards() {
  const { card, purchases, spending, rewards } =
    useLoaderData<typeof cardsLoader>();
  const session = useSession();
  const navigate = useNavigate();
  const revealing = useNavigation().state === 'submitting';
  const answer = useActionData<typeof cardsAction>();
  const [open, setOpen] = useState<Open>();
  const [said, setSaid] = useState('');
  const { busy, error, run } = useChange();
  const holder = card.holder ?? session?.user.name ?? 'A cardholder';
  // Going to the page again forgets the action's answer, number and all.
  const forget = () =>
    void navigate('.', { replace: true, preventScrollReset: true });
  const done = (words: string) => {
    setOpen(undefined);
    setSaid(words);
  };
  const { autopay, limits } = card;
  return (
    <>
      <PageHeader
        title="Cards"
        description="Freeze, limit and look after the Everyday card."
        actions={
          <Button as={Link} to="/apply" color="primary">
            <Icon name="plus" />
            <Span>Apply for another card</Span>
          </Button>
        }
      />
      {card.frozen && (
        <Callout
          icon="snowflake"
          title="This card is frozen"
          role="status"
          action={
            <Button
              size="small"
              color="primary"
              isLoading={busy}
              onClick={() => void run(() => bankApi.freeze(false))}
            >
              Unfreeze
            </Button>
          }
        >
          New purchases and cash withdrawals are declined, and so is the virtual
          card. Autopay, refunds and payments to the card still go through.
        </Callout>
      )}
      {said && (
        <Callout color="success" icon="check" title={said} role="status" />
      )}
      {error && (
        <Callout
          color="danger"
          icon="circle-exclamation"
          title={error}
          role="alert"
        />
      )}
      {answer && 'error' in answer && !('stepUp' in answer) && (
        <Callout
          color="danger"
          icon="circle-exclamation"
          title={answer.error}
          role="alert"
        />
      )}
      <Columns>
        <Column sizeDesktop="5">
          <Box>
            <CardFace
              design={card.design}
              holder={holder}
              lastFour={card.last4}
              frozen={card.frozen}
            />
            <Buttons mt="4" mb="0" isCentered>
              <Form method="post" preventScrollReset>
                <Button type="submit" isLoading={revealing}>
                  <Icon name="eye" />
                  <Span>Show the virtual card</Span>
                </Button>
              </Form>
              <Button onClick={() => setOpen('replace')}>
                <Icon name="rotate" />
                <Span>Replace</Span>
              </Button>
              <Button onClick={() => setOpen('travel')}>
                <Icon name="plane" />
                <Span>Travel</Span>
              </Button>
            </Buttons>
            <Divider my="4" />
            <DescriptionList>
              <DescriptionList.Item
                label="Status"
                value={card.frozen ? 'Frozen' : 'Active'}
              />
              <DescriptionList.Item label="Name on card" value={holder} />
              <DescriptionList.Item
                label="Balance"
                value={money(card.balance)}
              />
              <DescriptionList.Item
                label="Available"
                value={money(card.available)}
              />
            </DescriptionList>
          </Box>
          {card.replacement && (
            <Callout icon="truck" title="A new card is on its way">
              Ending {card.replacement.last4}, in{' '}
              {card.replacement.speed === 'express' ? '2 days' : '5 to 7 days'}.
              {!card.frozen && ' The virtual card works in the meantime.'}
            </Callout>
          )}
          {card.travel.map(trip => (
            <Callout
              key={trip.id}
              icon="plane"
              title={`Traveling: ${trip.countries.join(', ')}`}
            >
              {shortDay(trip.from)} to {shortDay(trip.to)}. Charges there go
              through.
            </Callout>
          ))}
          <Columns isMobile>
            <Column>
              <Box style={{ height: '100%' }}>
                <Figure
                  label="Rewards"
                  value={money(rewards.worth)}
                  size="4"
                  note={`${rewards.points.toLocaleString('en-US')} points`}
                />
                <Button as={Link} to="/app/rewards" size="small" mt="3">
                  Redeem
                </Button>
              </Box>
            </Column>
            <Column>
              <Box style={{ height: '100%' }}>
                <Figure
                  label="Autopay"
                  value={autopay.on ? 'On' : 'Off'}
                  size="4"
                  note={
                    autopay.on
                      ? card.next
                        ? `${money(card.next.amount)} on ${shortDay(card.next.date)}`
                        : 'Nothing to pay'
                      : 'Pay by hand'
                  }
                />
                <Button as={Link} to="/app/cards/autopay" size="small" mt="3">
                  Change
                </Button>
              </Box>
            </Column>
          </Columns>
        </Column>
        <Column sizeDesktop="7">
          <SectionBox
            icon="snowflake"
            title="Freeze this card"
            note="Can't find it? Freeze it now and unfreeze it when it turns up. The virtual card stops and starts with it."
            actions={
              <FreezeSwitch frozen={card.frozen} onFreeze={bankApi.freeze} />
            }
            mb="5"
          />
          <SectionBox
            icon="sliders"
            title="Spending limits"
            note="For the card and the virtual one together. The month starts again on the 1st"
            actions={
              <Button size="small" onClick={() => setOpen('limits')}>
                <Icon name="pen" />
                <Span>Edit limits</Span>
              </Button>
            }
            mb="5"
          >
            <Columns mb="0">
              <Column sizeTablet="one-third">
                <Figure
                  label="A month"
                  value={dollars(card.spent)}
                  note={`of ${dollars(limits.monthly)}`}
                />
                <Progress
                  aria-label="Spent this month, of the limit"
                  value={card.spent}
                  max={limits.monthly}
                  size="small"
                  color={card.spent > limits.monthly ? 'danger' : 'primary'}
                  mt="2"
                />
              </Column>
              <Column sizeTablet="one-third">
                <Figure
                  label="Each purchase"
                  value={dollars(limits.perPurchase)}
                  note="at most"
                />
              </Column>
              <Column sizeTablet="one-third">
                <Figure
                  label="Cash a day"
                  value={limits.cashDay ? dollars(limits.cashDay) : 'Off'}
                  note={limits.cashDay ? 'at most, at ATMs' : 'at ATMs'}
                />
              </Column>
            </Columns>
            {limits.blocked.length > 0 && (
              <Flex gap="2" flexWrap="wrap" alignItems="center" mt="3">
                <Span textSize="7" textColor="grey">
                  Blocked
                </Span>
                {CATEGORIES.filter(({ id }) => limits.blocked.includes(id)).map(
                  ({ id, name }) => (
                    <StatusTag key={id} color="danger">
                      {name}
                    </StatusTag>
                  )
                )}
              </Flex>
            )}
          </SectionBox>
          <Controls card={card} />
          <ChartPanel
            icon="chart-pie"
            title="What it was spent on"
            note="This statement, by category"
            mb="5"
          >
            <PieChart
              isDonut
              hasLegend
              label="This statement's card spending by category"
              data={spending.map(
                ({ category, amount }, at) =>
                  ({
                    name: category,
                    value: amount,
                    color: COLORS[at],
                  }) as ChartSlice
              )}
              centerLabel={dollars(
                spending.reduce((sum, { amount }) => sum + amount, 0)
              )}
              valueFormatter={value => money(value)}
              height={260}
            />
          </ChartPanel>
          <SectionBox
            icon="receipt"
            title="On this card"
            note="The latest purchases"
            flush
            pb="3"
            actions={
              <Button as={Link} to="/app/statements" size="small" color="ghost">
                Statements
              </Button>
            }
          >
            {purchases.map(purchase => (
              <PaymentRow
                key={purchase.id}
                icon={purchase.icon}
                title={purchase.title}
                detail={`${purchase.category} · ${purchase.when}`}
                amount={money(purchase.amount)}
              />
            ))}
          </SectionBox>
        </Column>
      </Columns>

      {answer && 'stepUp' in answer && (
        <StepUpDialog
          {...answer.stepUp}
          error={answer.error}
          what="Showing the card number"
          onClose={forget}
        />
      )}
      {answer && 'done' in answer && (
        <NumberDialog card={answer.done} onClose={forget}>
          <CardFace
            virtual
            design={card.design}
            holder={holder}
            number={answer.done.number}
          />
        </NumberDialog>
      )}
      {open === 'limits' && (
        <LimitsDialog
          limits={limits}
          most={card.limit}
          intro="They count the card and the virtual one together. A purchase over a limit is declined, and the month starts again on the 1st."
          kinds={CATEGORIES}
          onSave={bankApi.setLimits}
          onClose={() => setOpen(undefined)}
          onSaved={() => done('Spending limits saved.')}
        />
      )}
      {open === 'replace' && (
        <ReplaceDialog
          last4={card.last4}
          moves="Autopay moves to the new number on its own. The virtual card has its own number, and goes on working."
          onReplace={bankApi.replace}
          onClose={() => setOpen(undefined)}
          onSaved={() => done('A new card is on its way.')}
        />
      )}
      {open === 'travel' && (
        <TravelDialog
          covers="It covers the Everyday card and the virtual one."
          onSave={bankApi.addTravel}
          onClose={() => setOpen(undefined)}
          onSaved={() => done('Travel notice saved.')}
        />
      )}
    </>
  );
}

/** Where the card works: a switch for each kind of purchase. */
function Controls({ card }: { card: CardsData['card'] }) {
  return (
    <SectionBox
      icon="toggle-on"
      title="Where the card works"
      note={
        card.frozen
          ? 'Kept as they are while the card is frozen'
          : 'Turn off what you never use'
      }
      mb="5"
    >
      {CONTROLS.map(({ id, icon, title, text }, at) => (
        <Block key={id} mb="0">
          {at > 0 && <Divider my="3" />}
          <Flex alignItems="center" gap="3">
            <Icon name={icon} textColor="grey" />
            <Block mb="0" flexGrow="1">
              <Paragraph textWeight="medium">{title}</Paragraph>
              <Paragraph textSize="7" textColor="grey">
                {text}
              </Paragraph>
            </Block>
            <SavedSwitch
              label={title}
              checked={card.controls[id]}
              disabled={card.frozen}
              onSave={on => bankApi.setControl(id, on)}
            />
          </Flex>
        </Block>
      ))}
      <Paragraph textSize="7" textColor="grey" mt="4">
        The virtual card {ending('0002')} follows the same switches.
      </Paragraph>
    </SectionBox>
  );
}

import { useState } from 'react';
import {
  Form,
  useLoaderData,
  useNavigate,
  useNavigation,
  useOutletContext,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Divider,
  Icon,
  Paragraph,
  Progress,
  RadioCard,
  Radios,
  Span,
} from '@allxsmith/bestax-bulma';
import { StepUpDialog, useSession, withStepUp } from '../blocks/auth-kit';
import {
  LimitsDialog,
  NumberDialog,
  ReplaceDialog,
  TravelDialog,
  useToday,
  type TravelNotice,
} from '../blocks/card-dialogs';
import {
  Callout,
  ChoiceGrid,
  Figure,
  FreezeSwitch,
  PageHeader,
  PaymentRow,
  dollars,
  money,
  useAnswer,
  useSavedChoice,
} from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { brokerApi } from '../api';
import { CardFace } from '../composites/CardFace';
import { writeDate } from '../data/days';
import { KINDS, MOST, isOnItsWay } from '../data/seed';
import { LISTED } from '../data/stocks';

// One way it comes, so the dialog doesn't ask how fast.
const SPEEDS = [
  { id: 'standard', title: '5 to 7 days', description: 'Free' },
] as const;

export async function cardLoader() {
  return brokerApi.card();
}

// Shows the virtual card's number, once the visitor confirms it's them.
export const cardAction = ({ request }: ActionFunctionArgs) =>
  withStepUp(request, () => brokerApi.reveal());

const daysOf = ({ from, to }: TravelNotice) =>
  `${writeDate(from)} to ${writeDate(to)}`;

/** Beside the limit a trip opens, however the box is ticked. */
const opens = (trip: TravelNotice) =>
  `Your travel notice opens ${
    trip.countries.length > 2
      ? `${trip.countries.length} of them`
      : trip.countries.join(' and ')
  }, ${daysOf(trip)}`;

/** The card: its limits, a virtual one, a trip, a new one, and what its rewards buy. */
export function CardPage() {
  const { state, rate, spent, rewards } = useLoaderData<typeof cardLoader>();
  const { card } = state;
  const { limits } = card;
  const isOver = spent > limits.monthly;
  const session = useSession();
  const showResult = useOutletContext<(text: string) => void>();
  const [open, setOpen] = useState<'limits' | 'replace' | 'travel'>();
  const done = (words: string) => {
    setOpen(undefined);
    showResult(words);
  };
  // It's for online shops, and stops where the card does.
  const virtualWorks = !state.frozen && !limits.blocked.includes('online');
  // A trip lasts through its last day, by the visitor's own calendar.
  const today = useToday();
  const trip = card.travel && card.travel.to >= today ? card.travel : null;
  const navigate = useNavigate();
  const isAsking = useNavigation().state === 'submitting';
  // The answer has the number in it. It goes from the page as its dialog does,
  // and from the router as the page loads again.
  const { answer, drop } = useAnswer<typeof cardAction>();
  const forget = () => {
    drop();
    void navigate('.', { replace: true, preventScrollReset: true });
  };
  const { value, choose, error } = useSavedChoice(
    state.rewardsBuy,
    brokerApi.rewardsBuy
  );
  return (
    <>
      <PageHeader
        title="Card"
        description="Spends demo dollars, and plants a little of each purchase in shares."
      />
      <Columns>
        <Column sizeDesktop="5">
          <Box>
            <CardFace
              holder={session?.user.name}
              last4={card.last4}
              frozen={state.frozen}
            />
            <Block mt="4">
              <FreezeSwitch frozen={state.frozen} onFreeze={brokerApi.freeze}>
                Freeze the card
              </FreezeSwitch>
              <Paragraph textSize="7" textColor="grey" mt="2">
                {state.frozen
                  ? 'The virtual card is frozen with it.'
                  : 'Freezing it stops the virtual card too.'}
              </Paragraph>
            </Block>
            <Divider my="4" />
            {answer && 'error' in answer && !('stepUp' in answer) && (
              <Callout
                color="danger"
                icon="circle-exclamation"
                title={answer.error}
                role="alert"
              />
            )}
            <Buttons mb="0">
              <Form method="post" preventScrollReset>
                <Button type="submit" isLoading={isAsking}>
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
          </Box>
          {trip && (
            <Callout
              icon="plane"
              title={`Traveling: ${trip.countries.join(', ')}`}
            >
              {daysOf(trip)}.{' '}
              {state.frozen
                ? "The card is frozen, so it won't work there until you turn that off."
                : limits.blocked.includes('abroad')
                  ? 'The card works there on those days, though it turns down other countries.'
                  : 'The card works in every country, so it needs no notice for these.'}
            </Callout>
          )}
          {card.replacement && isOnItsWay(card.replacement.date) && (
            <Callout icon="truck" title="A new card is on its way">
              Ending {card.replacement.last4}, ordered{' '}
              {writeDate(card.replacement.date)}. It takes 5 to 7 days.
              {virtualWorks && ' The virtual card works in the meantime.'}
            </Callout>
          )}
        </Column>
        <Column sizeDesktop="7">
          <SectionBox
            icon="sliders"
            title="Spending limits"
            note="Both cards together, from the 1st"
            actions={
              <Button size="small" onClick={() => setOpen('limits')}>
                <Icon name="pen" />
                <Span>Edit limits</Span>
              </Button>
            }
            mb="5"
          >
            <Columns isMultiline mb="0">
              <Column sizeTablet="half">
                <Figure
                  label="Spent this month"
                  value={dollars(spent)}
                  note={
                    isOver
                      ? `over the ${dollars(limits.monthly)} limit`
                      : `of ${dollars(limits.monthly)}`
                  }
                />
                <Progress
                  aria-label="Spent this month, of the limit"
                  value={Math.min(spent, limits.monthly)}
                  max={limits.monthly}
                  size="small"
                  color={isOver ? 'danger' : 'primary'}
                  mt="2"
                />
              </Column>
              <Column sizeTablet="half">
                <Figure
                  label="Each purchase"
                  value={dollars(limits.perPurchase)}
                  note="at most"
                />
              </Column>
              {/* It can name them all, so it has a row to itself. */}
              <Column size="full">
                <Figure
                  label="Turned down"
                  value={
                    KINDS.filter(({ id }) => limits.blocked.includes(id))
                      .map(({ name }) => name)
                      .join(', ') || 'Nothing'
                  }
                  note={
                    limits.blocked.length
                      ? 'whatever it costs'
                      : 'that is within the limits'
                  }
                />
              </Column>
            </Columns>
          </SectionBox>
          <SectionBox
            icon="seedling"
            title="Rewards buy"
            note={`${rate}% of each purchase, from the next one on`}
            mb="5"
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
              aria-label="Rewards buy"
              name="rewards"
              value={value}
              onChange={symbol => void choose(symbol)}
            >
              <ChoiceGrid columns={3}>
                {LISTED.map(({ symbol, name }) => (
                  <RadioCard
                    key={symbol}
                    value={symbol}
                    title={name}
                    description={symbol}
                  />
                ))}
              </ChoiceGrid>
            </Radios>
          </SectionBox>
          <SectionBox icon="receipt" title="Planted lately" flush pb="3">
            {!rewards.length && (
              <Paragraph px="5" textColor="grey">
                No purchases yet, so nothing is planted.
              </Paragraph>
            )}
            {rewards.map(({ id, title, when, spent: cost, shares, symbol }) => (
              <PaymentRow
                key={id}
                icon="seedling"
                title={title}
                detail={`${when} · ${money(cost)}`}
                amount={`+${shares} ${symbol}`}
                tone="success"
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
          <CardFace holder={session?.user.name} number={answer.done.number} />
        </NumberDialog>
      )}
      {open === 'travel' && (
        <TravelDialog
          notice={trip ?? undefined}
          intro="Say where and when, so the card works there."
          covers="It covers the card and the virtual one, and only for those days. Your other limits still count."
          onSave={brokerApi.travel}
          onRemove={brokerApi.stayHome}
          onSaved={() => done('Travel notice saved.')}
          onRemoved={() => done('Travel notice removed.')}
          onClose={() => setOpen(undefined)}
        />
      )}
      {open === 'limits' && (
        <LimitsDialog
          limits={limits}
          most={MOST}
          kinds={KINDS.map(kind =>
            kind.id === 'abroad' && trip ? { ...kind, note: opens(trip) } : kind
          )}
          intro="These limits count the card and the virtual card together. The card would turn down a purchase over a limit. It's only a drawing here, so none is made."
          perPurchase={{ label: 'Each purchase, in dollars' }}
          overMonthly="That's more than the month's limit."
          onSave={brokerApi.setLimits}
          onClose={() => setOpen(undefined)}
          onSaved={() => done('Spending limits saved.')}
        />
      )}
      {open === 'replace' && (
        <ReplaceDialog
          last4={card.last4}
          speeds={SPEEDS}
          moves="The new card keeps your limits, and its rewards buy the same shares. The virtual card has its own number, and goes on working."
          onReplace={brokerApi.replaceCard}
          onClose={() => setOpen(undefined)}
          onSaved={() => done('A new card is on its way.')}
        />
      )}
    </>
  );
}

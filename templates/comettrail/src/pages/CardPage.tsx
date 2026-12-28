import { useState } from 'react';
import {
  Form,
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
  Divider,
  Flex,
  Icon,
  Paragraph,
  Progress,
  RadioCard,
  Radios,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { StepUpDialog, useSession, withStepUp } from '../blocks/auth-kit';
import {
  LimitsDialog,
  NumberDialog,
  ReplaceDialog,
  TravelDialog,
  useToday,
} from '../blocks/card-dialogs';
import {
  Callout,
  ChoiceGrid,
  Figure,
  FreezeSwitch,
  PageHeader,
  PaymentRow,
  SavedSwitch,
  dollars,
  ending,
  money,
  useSavedChoice,
  useAnswer,
} from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { exchangeApi } from '../api';
import { CardFace } from '../composites/CardFace';
import { COINS, coinOf } from '../data/coins';
import { MOST, REASONS, SPEEDS, VIRTUAL, type Place } from '../data/seed';
import { writeDate } from '../data/days';

export async function cardLoader() {
  return exchangeApi.card();
}

// Shows the virtual card's number, once the visitor confirms it's them.
export const cardAction = ({ request }: ActionFunctionArgs) =>
  withStepUp(request, () => exchangeApi.reveal());

const PLACES: { place: Place; title: string }[] = [
  { place: 'online', title: 'Online shops' },
  { place: 'abroad', title: 'In another country' },
  { place: 'cash', title: 'Cash machines' },
];

/** The card: its limits, where it works, frozen or not, and the coin its cashback lands in. */
export function CardPage() {
  const { state, rate, spent, cashback } = useLoaderData<typeof cardLoader>();
  const { last4, limits, works, replacement, frozen } = state;
  const session = useSession();
  const [open, setOpen] = useState<'limits' | 'replace' | 'travel'>();
  const close = () => setOpen(undefined);
  const isOn = { ...works, cash: limits.cashDay > 0 };
  // It's for online shops, and stops where the card does.
  const virtualWorks = !frozen && works.online;
  // A trip lasts through its last day, by the visitor's own calendar.
  const today = useToday();
  const trip = state.travel && state.travel.to >= today ? state.travel : null;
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
    state.cashbackIn,
    exchangeApi.cashbackIn
  );
  return (
    <>
      <PageHeader
        title="Card"
        description="Spends demo dollars, and pays you back in coins."
      />
      <Columns>
        <Column sizeDesktop="5">
          <Box>
            <CardFace
              holder={session?.user.name}
              lastFour={last4}
              frozen={frozen}
            />
            <Block mt="4">
              <FreezeSwitch frozen={frozen} onFreeze={exchangeApi.freeze}>
                Freeze the card
              </FreezeSwitch>
              <Paragraph textSize="7" textColor="grey" mt="2">
                {frozen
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
              color="info"
              icon="plane"
              title={`Traveling: ${trip.countries.join(', ')}`}
              role="status"
            >
              {writeDate(trip.from)} to {writeDate(trip.to)}.{' '}
              {frozen
                ? "The card is frozen, so it won't work there until you turn that off."
                : works.abroad
                  ? 'The card works in every country, so it needs no notice for these.'
                  : 'The card works there on those days, though other countries are off.'}
            </Callout>
          )}
          {replacement && (
            <Callout
              color="info"
              icon="truck"
              title="A new card is on its way"
              role="status"
            >
              Ending {replacement.last4}, in {replacement.arrives}.{' '}
              {replacement.isNewNumber
                ? 'The old one has stopped.'
                : frozen
                  ? 'The old one stays frozen until you turn that off.'
                  : 'The old one works until it comes.'}
              {virtualWorks && ' The virtual card works in the meantime.'}
            </Callout>
          )}
          <Columns isMobile>
            <Column>
              <Box>
                <Figure
                  label="Spent this month"
                  value={money(spent)}
                  size="4"
                />
              </Box>
            </Column>
            <Column>
              <Box>
                <Figure
                  label="Cashback"
                  value={`${rate}%`}
                  size="4"
                  note={`in ${coinOf(state.cashbackIn)?.name}`}
                />
              </Box>
            </Column>
          </Columns>
        </Column>
        <Column sizeDesktop="7">
          <SectionBox
            icon="sliders"
            title="Limits"
            note="Both cards together"
            actions={
              <Button
                size="small"
                aria-label="Change the limits"
                onClick={() => setOpen('limits')}
              >
                Change
              </Button>
            }
            mb="5"
          >
            <Flex justifyContent="space-between" flexWrap="wrap" columnGap="3">
              <Span>This month</Span>
              <Strong>
                {money(spent)} of {dollars(limits.monthly)}
              </Strong>
            </Flex>
            <Progress
              aria-label="Spent this month, of the limit"
              value={spent}
              max={limits.monthly}
              size="small"
              color={spent > limits.monthly ? 'danger' : 'primary'}
              mt="2"
              mb="0"
            />
            {[
              ['One purchase', `Up to ${dollars(limits.perPurchase)}`],
              [
                'Cash a day',
                limits.cashDay ? `Up to ${dollars(limits.cashDay)}` : 'Off',
              ],
            ].map(([label, value]) => (
              <Block key={label} mb="0">
                <Divider my="3" />
                <Flex justifyContent="space-between" gap="3">
                  <Span>{label}</Span>
                  <Strong>{value}</Strong>
                </Flex>
              </Block>
            ))}
          </SectionBox>
          <SectionBox icon="toggle-on" title="Where it works" mb="5">
            {PLACES.map(({ place, title }, at) => (
              <Block key={place} mb="0">
                {at > 0 && <Divider my="3" />}
                <SavedSwitch
                  checked={isOn[place]}
                  disabled={frozen}
                  onSave={on => exchangeApi.works(place, on)}
                >
                  {title}
                </SavedSwitch>
              </Block>
            ))}
            <Paragraph textSize="7" textColor="grey" mt="4">
              The virtual card {ending(VIRTUAL.number.slice(-4))} follows the
              same switches.
            </Paragraph>
          </SectionBox>
          <SectionBox
            icon="coins"
            title="Cashback lands in"
            note="From the next purchase on"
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
              aria-label="Cashback lands in"
              name="cashback"
              value={value}
              onChange={symbol => void choose(symbol)}
            >
              <ChoiceGrid columns={3}>
                {COINS.map(({ symbol, name }) => (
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
          <SectionBox
            icon="receipt"
            title="Paid back lately"
            className="paid-back"
            flush
            pb="3"
          >
            {cashback.map(({ id, title, when, spent: cost, coins, symbol }) => (
              <PaymentRow
                key={id}
                icon="coins"
                title={title}
                detail={`${writeDate(when)} · ${money(cost)}`}
                amount={`+${coins} ${symbol}`}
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
          covers="It covers the card and the virtual one, and only for those days."
          onSave={exchangeApi.travel}
          onRemove={exchangeApi.stayHome}
          onSaved={close}
          onClose={close}
        />
      )}
      {open === 'limits' && (
        <LimitsDialog
          limits={limits}
          most={MOST}
          perPurchase={{ label: 'One purchase' }}
          cashDay={{ label: 'Cash a day', step: 10 }}
          intro="These limits count the card and the virtual card together. A purchase over a limit is refused, and the month starts again on the 1st."
          overMonthly="That's over the month's limit"
          note="Set cash a day to 0 to turn cash machines off."
          onSave={exchangeApi.limits}
          onSaved={close}
          onClose={close}
        />
      )}
      {open === 'replace' && (
        <ReplaceDialog
          last4={last4}
          reasons={REASONS}
          speeds={SPEEDS}
          moves="Your limits and your cashback coin move to the new number. The virtual card has its own number, and goes on working."
          onReplace={exchangeApi.replace}
          onSaved={close}
          onClose={close}
        />
      )}
    </>
  );
}

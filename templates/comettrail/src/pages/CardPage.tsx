import { useState } from 'react';
import { useLoaderData } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Divider,
  Flex,
  Icon,
  Progress,
  RadioCard,
  Radios,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { LimitsDialog, ReplaceDialog } from '../blocks/card-dialogs';
import {
  Callout,
  ChoiceGrid,
  Figure,
  FreezeSwitch,
  PageHeader,
  PaymentRow,
  SavedSwitch,
  dollars,
  money,
  useSavedChoice,
} from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { exchangeApi } from '../api';
import { CardFace } from '../composites/CardFace';
import { COINS, coinOf } from '../data/coins';
import { MOST, REASONS, SPEEDS, type Place } from '../data/seed';
import { writeDate } from '../data/days';

export async function cardLoader() {
  return exchangeApi.card();
}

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
  const [open, setOpen] = useState<'limits' | 'replace'>();
  const close = () => setOpen(undefined);
  const isOn = { ...works, cash: limits.cashDay > 0 };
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
            </Block>
            <Divider my="4" />
            <Button onClick={() => setOpen('replace')}>
              <Icon name="rotate" />
              <Span>Replace the card</Span>
            </Button>
          </Box>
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
                : 'The old one works until it comes.'}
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
            note="A purchase over one is refused"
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
                <Flex
                  alignItems="center"
                  justifyContent="space-between"
                  gap="3"
                >
                  <Span>{title}</Span>
                  <SavedSwitch
                    label={title}
                    checked={isOn[place]}
                    disabled={frozen}
                    onSave={on => exchangeApi.works(place, on)}
                  />
                </Flex>
              </Block>
            ))}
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
          <SectionBox icon="receipt" title="Paid back lately" flush pb="3">
            {cashback.map(({ id, title, when, spent: cost, coins, symbol }) => (
              <PaymentRow
                key={id}
                icon="coins"
                title={title}
                detail={`${writeDate(when)} · ${money(cost)}`}
                amount={
                  <Block mb="0" textAlign="right">
                    +{coins}
                    <br />
                    {symbol}
                  </Block>
                }
                tone="success"
              />
            ))}
          </SectionBox>
        </Column>
      </Columns>
      {open === 'limits' && (
        <LimitsDialog
          limits={limits}
          most={MOST}
          perPurchase={{ label: 'One purchase' }}
          cashDay={{ label: 'Cash a day', step: 10 }}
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
          moves="Your limits and your cashback coin move to the new number."
          onReplace={exchangeApi.replace}
          onSaved={close}
          onClose={close}
        />
      )}
    </>
  );
}

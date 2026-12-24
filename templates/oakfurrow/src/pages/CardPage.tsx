import { useState } from 'react';
import { useLoaderData, useOutletContext } from 'react-router';
import {
  Box,
  Button,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  Progress,
  RadioCard,
  Radios,
  Span,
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
  dollars,
  money,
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

/** The card: frozen or not, its limits, a new one, and what its rewards buy. */
export function CardPage() {
  const { state, rate, spent, rewards } = useLoaderData<typeof cardLoader>();
  const { card } = state;
  const { limits } = card;
  const isOver = spent > limits.monthly;
  const session = useSession();
  const showResult = useOutletContext<(text: string) => void>();
  const [open, setOpen] = useState<'limits' | 'replace'>();
  const done = (words: string) => {
    setOpen(undefined);
    showResult(words);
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
            <Flex
              mt="4"
              gap="3"
              flexWrap="wrap"
              alignItems="center"
              justifyContent="space-between"
            >
              <FreezeSwitch frozen={state.frozen} onFreeze={brokerApi.freeze}>
                Freeze the card
              </FreezeSwitch>
              <Button size="small" onClick={() => setOpen('replace')}>
                <Icon name="rotate" />
                <Span>Replace</Span>
              </Button>
            </Flex>
          </Box>
          {card.replacement && isOnItsWay(card.replacement.date) && (
            <Callout icon="truck" title="A new card is on its way">
              Ending {card.replacement.last4}, ordered{' '}
              {writeDate(card.replacement.date)}. It takes 5 to 7 days.
            </Callout>
          )}
        </Column>
        <Column sizeDesktop="7">
          <SectionBox
            icon="sliders"
            title="Spending limits"
            note="The month starts again on the 1st"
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
              <Column sizeTablet="one-third">
                <Figure
                  label="Each purchase"
                  value={dollars(limits.perPurchase)}
                  note="at most"
                />
              </Column>
              <Column sizeTablet="one-third">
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
      {open === 'limits' && (
        <LimitsDialog
          limits={limits}
          most={MOST}
          kinds={KINDS}
          intro="The card would turn down a purchase over a limit. It's only a drawing here, so none is made."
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
          moves="The new card keeps your limits, and its rewards buy the same shares."
          onReplace={brokerApi.replaceCard}
          onClose={() => setOpen(undefined)}
          onSaved={() => done('A new card is on its way.')}
        />
      )}
    </>
  );
}

import { useLoaderData } from 'react-router';
import {
  Block,
  Box,
  Column,
  Columns,
  RadioCard,
  Radios,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import {
  Callout,
  ChoiceGrid,
  Figure,
  FreezeSwitch,
  PageHeader,
  PaymentRow,
  money,
  useSavedChoice,
} from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { exchangeApi } from '../api';
import { CardFace } from '../composites/CardFace';
import { COINS, coinOf } from '../data/coins';
import { writeDate } from '../data/days';

export async function cardLoader() {
  return exchangeApi.card();
}

/** The card: frozen or not, and the coin its cashback lands in. */
export function CardPage() {
  const { state, rate, spent, cashback } = useLoaderData<typeof cardLoader>();
  const session = useSession();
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
            <CardFace holder={session?.user.name} frozen={state.frozen} />
            <Block mt="4">
              <FreezeSwitch frozen={state.frozen} onFreeze={exchangeApi.freeze}>
                Freeze the card
              </FreezeSwitch>
            </Block>
          </Box>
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
                amount={`+${coins} ${symbol}`}
                tone="success"
              />
            ))}
          </SectionBox>
        </Column>
      </Columns>
    </>
  );
}

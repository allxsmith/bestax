import { useState } from 'react';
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
  useChange,
} from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { brokerApi } from '../api';
import { CardFace } from '../composites/CardFace';
import { LISTED, stockOf } from '../data/stocks';

export async function cardLoader() {
  return brokerApi.card();
}

/** The card: frozen or not, and what its rewards buy. */
export function CardPage() {
  const { state, rate, spent, rewards } = useLoaderData<typeof cardLoader>();
  const session = useSession();
  const { error, run } = useChange();
  const [picked, setPicked] = useState(state.rewardsBuy);
  // What's saved wins once it changes, as Reset the data does.
  const [seen, setSeen] = useState(state.rewardsBuy);
  if (seen !== state.rewardsBuy) {
    setSeen(state.rewardsBuy);
    setPicked(state.rewardsBuy);
  }
  return (
    <>
      <PageHeader
        title="Card"
        description="Spends demo dollars, and plants a little of each purchase in shares."
      />
      <Columns>
        <Column sizeDesktop="5">
          <Box>
            <CardFace holder={session?.user.name} frozen={state.frozen} />
            <Block mt="4">
              <FreezeSwitch
                frozen={state.frozen}
                onFreeze={brokerApi.freeze}
              >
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
                  label="Rewards"
                  value={`${rate}%`}
                  size="4"
                  note={`in ${stockOf(state.rewardsBuy)?.name}`}
                />
              </Box>
            </Column>
          </Columns>
        </Column>
        <Column sizeDesktop="7">
          <SectionBox
            icon="seedling"
            title="Rewards buy"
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
              aria-label="Rewards buy"
              name="rewards"
              value={picked}
              onChange={symbol => {
                setPicked(symbol);
                void run(() => brokerApi.rewardsBuy(symbol)).then(saved => {
                  if (!saved) setPicked(state.rewardsBuy);
                });
              }}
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
    </>
  );
}

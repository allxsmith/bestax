import { useId, useState } from 'react';
import {
  Link,
  useActionData,
  useLoaderData,
  useLocation,
  useNavigate,
  useNavigation,
  useSearchParams,
  useSubmit,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Block,
  Button,
  Column,
  Columns,
  DescriptionList,
  Input,
  Paragraph,
  Progress,
  RadioCard,
  Radios,
} from '@allxsmith/bestax-bulma';
import { StepUpDialog, withStepUp } from '../blocks/auth-kit';
import {
  AccountDialog,
  DialogActions,
} from '../blocks/auth-kit/components/AccountDialog.tsx';
import {
  Callout,
  ChoiceGrid,
  PageHeader,
  dollars,
  money,
  typedAmount,
} from '../blocks/fintech-kit';
import { useQuote } from '../blocks/market-data';
import { OrderTicket } from '../blocks/order-ticket';
import { SectionBox } from '../blocks/section-box';
import { exchangeApi, type ExchangeState } from '../api';
import { CoinSelect } from '../composites/CoinSelect';
import { WholeAmount } from '../composites/WholeAmount';
import { useSay } from '../composites/useSay';
import { wholeCoins, writeCoins } from '../data/coins';
import { freeCash, freeCoins } from '../data/funds';
import {
  DAY_LIMIT,
  DDLR,
  DEMO_BANK,
  SEND_FEE,
  SEND_FEE_TEXT,
  addressProblem,
  addressStart,
  askedCoin,
  otherWallet,
  sentToday,
} from '../data/moves';

export async function withdrawLoader() {
  return exchangeApi.account();
}

// Sends it, which the API answers with a check that it's you.
export const withdrawAction = ({ request }: ActionFunctionArgs) =>
  withStepUp(request, ({ symbol, amount, to, price }) =>
    exchangeApi.withdraw({
      symbol,
      amount: Number(amount),
      to,
      price: Number(price),
    })
  );

/** Sends demo dollars or a coin out, checked over first. */
export function Withdraw() {
  const loaded = useLoaderData<typeof withdrawLoader>();
  // A withdrawal answers with what it left, which stands in for the figures the
  // page had then until newer ones load.
  const answer = useActionData<typeof withdrawAction>();
  const [heard, setHeard] = useState(answer);
  const [left, setLeft] = useState<{ account: ExchangeState; over: unknown }>();
  if (answer !== heard) {
    setHeard(answer);
    if (answer && 'done' in answer)
      setLeft({ account: answer.done, over: loaded });
  }
  const account = left?.over === loaded ? left.account : loaded;
  const [asked, ask] = useSearchParams();
  const isCash = asked.get('of') === 'dollars';
  const symbol = isCash ? DDLR : askedCoin(asked.get('coin')).symbol;
  const go = (next: Record<string, string>) =>
    ask(next, { replace: true, preventScrollReset: true });
  return (
    <>
      <PageHeader
        title="Withdraw"
        description="Send demo dollars or a coin out. Nothing really leaves."
      />
      <Send
        account={account}
        symbol={symbol}
        onCash={cash => go(cash ? { of: 'dollars' } : {})}
        onCoin={coin => go({ coin })}
      />
    </>
  );
}

function Send({
  account,
  symbol,
  onCash,
  onCoin,
}: {
  account: ExchangeState;
  symbol: string;
  onCash: (isCash: boolean) => void;
  onCoin: (symbol: string) => void;
}) {
  const isCash = symbol === DDLR;
  const coin = askedCoin(symbol);
  const quote = useQuote(coin);
  const price = isCash ? 1 : quote.price;
  const id = useId();
  const { stop, region } = useSay();
  const [text, setText] = useState('');
  const [where, setWhere] = useState('other');
  const [typed, setTyped] = useState('');
  const [checked, setChecked] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [said, setSaid] = useState('');
  const submit = useSubmit();
  const navigate = useNavigate();
  const { search } = useLocation();
  const navigation = useNavigation();
  const latest = useActionData<typeof withdrawAction>();
  // An answer whose dialog was closed counts no more, however long the page
  // takes to forget it: a check it asked for would send the old amount.
  const [dropped, setDropped] = useState<typeof latest>();
  const answer = latest === dropped ? undefined : latest;
  // Another coin starts the amount and the address again. The form itself
  // stays, so the list that picked it keeps the focus.
  const [shown, setShown] = useState(symbol);
  if (shown !== symbol) {
    setShown(symbol);
    setText('');
    setTyped('');
    setChecked(false);
    setConfirming(false);
    setSaid('');
  }

  const free = isCash ? freeCash(account) : freeCoins(account, symbol);
  const amount = isCash
    ? Math.round(typedAmount(text) * 100) / 100
    : wholeCoins(typedAmount(text));
  const counts = amount > 0;
  const fee = counts && !isCash ? wholeCoins(amount * SEND_FEE) : 0;
  const left = counts ? wholeCoins(amount - fee) : 0;
  const worth = counts ? amount * price : 0;
  const sent = sentToday(account.moves);
  const write = (count: number) =>
    isCash ? money(count) : `${writeCoins(count)} ${symbol}`;
  // Rounded down, so a whole share never comes to more than there is.
  const step = isCash ? 100 : 1e4;
  const part = (share: number) =>
    String(Math.max(0, Math.floor((free * share * step) / 100 + 1e-6) / step));
  const problem = !counts
    ? 'Enter an amount over zero.'
    : amount > free
      ? `The most you can send is ${write(Number(part(100)))}.`
      : sent + worth > DAY_LIMIT
        ? `That goes over the ${dollars(DAY_LIMIT)} a day. ${money(Math.max(0, DAY_LIMIT - sent))} is left today.`
        : undefined;
  const to = isCash ? DEMO_BANK : where === 'other' ? otherWallet(coin) : typed;
  const badAddress =
    isCash || where === 'other' ? undefined : addressProblem(coin, typed);
  const share = Math.min(100, ((sent + worth) / DAY_LIMIT) * 100);

  // Said as soon as it's sent, while the form still holds what went.
  const [heard, setHeard] = useState(answer);
  if (answer !== heard) {
    setHeard(answer);
    if (answer && 'done' in answer) {
      setSaid(`${write(amount)} is on its way.`);
      setConfirming(false);
      setText('');
      setChecked(false);
    }
  }
  // Going to the page again forgets the action's answer.
  const stay = () => {
    setConfirming(false);
    setDropped(latest);
    void navigate({ search }, { replace: true, preventScrollReset: true });
  };

  return (
    <>
      <Columns isDesktop>
        <Column sizeDesktop="7">
          <OrderTicket
            label="Withdraw"
            sides={[
              { id: 'dollars', label: 'Demo dollars' },
              { id: 'coins', label: 'Coins' },
            ]}
            side={isCash ? 'dollars' : 'coins'}
            onSide={side => onCash(side === 'dollars')}
            balance={`Free ${write(free)}`}
            amount={text}
            onAmount={next => {
              setText(next);
              setChecked(false);
              setSaid('');
            }}
            problem={checked ? problem : undefined}
            prefix={isCash ? '$' : undefined}
            suffix={isCash ? undefined : symbol}
            quick={[25, 50, 75, 100].map(each => ({
              label: each === 100 ? 'Max' : `${each}%`,
              amount: part(each),
            }))}
            summary={[
              {
                label: 'You send',
                value: (
                  <>
                    <WholeAmount>{write(counts ? amount : 0)}</WholeAmount>
                    {counts && !isCash && (
                      <>
                        , <WholeAmount>{money(worth)}</WholeAmount>
                      </>
                    )}
                  </>
                ),
              },
              isCash
                ? { label: 'Fee', value: 'Free' }
                : {
                    label: `Fee, ${SEND_FEE_TEXT}`,
                    value: (
                      <>
                        <WholeAmount>{write(fee)}</WholeAmount>
                        {counts && (
                          <>
                            , <WholeAmount>{money(fee * price)}</WholeAmount>
                          </>
                        )}
                      </>
                    ),
                  },
              {
                label: 'Arrives',
                value: <WholeAmount>{write(left)}</WholeAmount>,
                strong: true,
              },
            ]}
            submit="Check it over"
            onSubmit={() => {
              setChecked(true);
              if (problem || badAddress)
                stop([badAddress, problem].filter(Boolean).join(' '));
              else setConfirming(true);
            }}
            notice="Nothing leaves your browser, and nothing arrives anywhere."
          >
            {!isCash && (
              <>
                <CoinSelect coin={coin} onCoin={onCoin} />
                <Radios
                  label="Send it to"
                  name="to"
                  value={where}
                  onChange={next => {
                    setWhere(next);
                    setChecked(false);
                  }}
                >
                  <ChoiceGrid columns={2}>
                    <RadioCard
                      value="other"
                      title="My other wallet"
                      description="An invented one, in a drawer"
                    />
                    <RadioCard
                      value="new"
                      title="A new address"
                      description="One you make up"
                    />
                  </ChoiceGrid>
                </Radios>
                {where === 'new' && (
                  <Input
                    id={`${id}-to`}
                    label="Made-up address"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder={`${addressStart(coin)}…`}
                    value={typed}
                    color={checked && badAddress ? 'danger' : undefined}
                    aria-invalid={(checked && Boolean(badAddress)) || undefined}
                    message={
                      (checked && badAddress) ||
                      `Starts with ${addressStart(coin)}. Never give a real one.`
                    }
                    onChange={event => {
                      setTyped(event.target.value);
                      setChecked(false);
                    }}
                  />
                )}
              </>
            )}
          </OrderTicket>
          {/* Under the button that sent it, where the reader still is. */}
          <Block role="status" mb="0">
            {said && (
              <Block mt="4">
                <Callout color="success" icon="paper-plane" title={said}>
                  It lands tomorrow.{' '}
                  <Link to="/app/history">See the history</Link>
                </Callout>
              </Block>
            )}
          </Block>
        </Column>
        <Column>
          <SectionBox
            icon="gauge"
            title="Today's limit"
            note={`${dollars(DAY_LIMIT)} a day, dollars and coins together`}
          >
            <Progress
              aria-label="Of today's limit, with this one"
              value={share}
              max={100}
              color={sent + worth > DAY_LIMIT ? 'danger' : 'primary'}
              size="small"
              mb="3"
            />
            <Paragraph>
              {money(sent + worth)} of {dollars(DAY_LIMIT)}
              {counts ? ' with this one' : ' sent today'}
            </Paragraph>
            <Paragraph textSize="7" mt="2">
              It counts what you send, before the fee comes out.
            </Paragraph>
          </SectionBox>
          <Block mt="5">
            <Callout icon="lock" title="Held by an order?">
              Dollars and coins an open order holds can&apos;t be sent. Cancel
              the order to free them. <Link to="/app/orders">Open Orders</Link>
            </Callout>
          </Block>
        </Column>
      </Columns>
      {region}
      {confirming &&
        (answer && 'stepUp' in answer ? (
          <StepUpDialog
            {...answer.stepUp}
            error={answer.error}
            what={`Sending ${write(amount)}`}
            onClose={stay}
          />
        ) : (
          <Confirm
            what={write(amount)}
            to={to}
            fee={isCash ? 'Free' : write(fee)}
            arrives={write(left)}
            busy={navigation.state === 'submitting'}
            error={answer && 'error' in answer ? answer.error : undefined}
            onSend={() =>
              void submit(
                { symbol, amount, to, price },
                { method: 'post', preventScrollReset: true }
              )
            }
            onClose={stay}
          />
        ))}
    </>
  );
}

/** Reads a withdrawal back before it goes. */
function Confirm({
  what,
  to,
  fee,
  arrives,
  busy,
  error,
  onSend,
  onClose,
}: {
  what: string;
  to: string;
  fee: string;
  arrives: string;
  busy: boolean;
  error?: string;
  onSend: () => void;
  onClose: () => void;
}) {
  const close = busy ? undefined : onClose;
  return (
    <AccountDialog
      icon="paper-plane"
      title={`Send ${what}?`}
      intro="A real exchange couldn't call this back, so read it once more."
      onClose={close}
      footer={
        <DialogActions onCancel={close}>
          <Button color="primary" isLoading={busy} onClick={onSend}>
            Send it
          </Button>
        </DialogActions>
      }
    >
      {error && (
        <Callout
          color="danger"
          icon="circle-exclamation"
          title={error}
          role="alert"
        />
      )}
      <DescriptionList hasDividers>
        <DescriptionList.Item
          label="To"
          value={
            <Block mb="0" style={{ overflowWrap: 'anywhere' }}>
              {to}
            </Block>
          }
        />
        <DescriptionList.Item label="Fee" value={fee} />
        <DescriptionList.Item label="Arrives tomorrow" value={arrives} />
      </DescriptionList>
      <Block mt="4">
        <Callout icon="fingerprint" title="Next, we check it's you">
          Unless you showed us in the last five minutes. It keeps someone with
          your phone from sending your coins away.
        </Callout>
      </Block>
    </AccountDialog>
  );
}

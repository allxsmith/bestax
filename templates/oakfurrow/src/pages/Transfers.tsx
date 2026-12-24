import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  useActionData,
  useLoaderData,
  useNavigation,
  useOutletContext,
  useSubmit,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Control,
  DescriptionList,
  Field,
  Flex,
  Icon,
  Input,
  Paragraph,
  SegmentedControl,
  Select,
  StatusRegion,
  Strong,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { StepUpDialog, withStepUp } from '../blocks/auth-kit';
import {
  Callout,
  PageHeader,
  money,
  typedAmount,
  useChange,
} from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { brokerApi, type BrokerState } from '../api';
import { BANK, buyingPower } from '../data/seed';
import { nextOn, writeDate } from '../data/days';

export async function transfersLoader() {
  return brokerApi.account();
}

// Money out, which the API answers with a check that it's you.
export const transfersAction = ({ request }: ActionFunctionArgs) =>
  withStepUp(request, async fields => {
    const amount = Number(fields.amount);
    await brokerApi.move({ way: 'out', amount });
    return amount;
  });

const lineText = ({ text }: { text: string }) => text;
/** Every month has these. */
const DAYS = [1, 5, 10, 15, 20, 25];
const nth = (day: number) =>
  `${day}${day % 10 === 1 && day !== 11 ? 'st' : 'th'}`;

/** Demo dollars in and out of the account, once or every month. */
export function Transfers() {
  const account = useLoaderData<typeof transfersLoader>();
  return (
    <>
      <PageHeader
        title="Transfers"
        description="Demo dollars in and out of the account."
      />
      <Columns>
        <Column sizeDesktop="5">
          <Move account={account} />
        </Column>
        <Column sizeDesktop="7">
          <Monthly account={account} />
          <Before account={account} />
        </Column>
      </Columns>
    </>
  );
}

function Move({ account }: { account: BrokerState }) {
  const { busy: saving, error: notSaved, run } = useChange();
  const submit = useSubmit();
  const leaving = useNavigation().formData !== undefined;
  const answer = useActionData<typeof transfersAction>();
  // An answer that's been read, or put away: the next one is a new object.
  const [closed, setClosed] = useState<typeof answer>(undefined);
  const open = answer === closed ? undefined : answer;
  const check = open && 'stepUp' in open ? open : undefined;
  const busy = saving || leaving;
  const [way, setWay] = useState('in');
  const [often, setOften] = useState('once');
  const [day, setDay] = useState(5);
  const [amount, setAmount] = useState('');
  const [checked, setChecked] = useState(false);
  // The layout shows it, wherever the page is scrolled.
  const showResult = useOutletContext<(text: string) => void>();
  const [spoken, setSpoken] = useState<{ id: string; text: string }[]>([]);
  const isIn = way === 'in';
  const refused = open && !check && 'error' in open ? open.error : undefined;
  const error = isIn ? notSaved : refused;
  const isMonthly = isIn && often === 'monthly';
  const free = buyingPower(account);
  const asked = Math.round(typedAmount(amount) * 100) / 100;
  const problem = !(asked > 0)
    ? 'Enter an amount over zero.'
    : asked > 10000 && isIn
      ? 'The most you can move in at once is $10,000.00.'
      : asked > free && !isIn
        ? `The most you can move out is ${money(free)}.`
        : undefined;
  const good = problem ? 0 : asked;
  const say = (text: string) => {
    setSpoken(([last]) => [{ id: `${Number(last?.id ?? 0) + 1}`, text }]);
  };
  const change = (next: string) => {
    setAmount(next);
    setChecked(false);
    setClosed(answer);
  };
  // Money out has left once the action says so, with or without a check.
  const toldRef = useRef<typeof answer>(undefined);
  useEffect(() => {
    if (!answer || !('done' in answer) || toldRef.current === answer) return;
    toldRef.current = answer;
    setAmount('');
    setChecked(false);
    showResult(`Moved ${money(answer.done)} out to ${BANK}.`);
  }, [answer, showResult]);
  const move = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setChecked(true);
    if (problem) {
      say(problem);
      return;
    }
    if (!isIn) {
      setClosed(answer);
      await submit(
        { amount: String(asked) },
        { method: 'post', preventScrollReset: true }
      );
      return;
    }
    const done = await run(() =>
      isMonthly
        ? brokerApi.moveMonthly({ amount: asked, day })
        : brokerApi.move({ way: 'in', amount: asked })
    );
    if (!done) return;
    change('');
    showResult(
      isMonthly
        ? `${money(asked)} moves in on the ${nth(day)} of each month, or the next day the market is open.`
        : `Moved ${money(asked)} in from ${BANK}.`
    );
  };
  return (
    <Box>
      <form noValidate onSubmit={event => void move(event)}>
        <SegmentedControl
          aria-label="Which way"
          mb="4"
          value={way}
          onChange={next => {
            setWay(next);
            change('');
          }}
        >
          <SegmentedControl.Segment value="in">
            Money in
          </SegmentedControl.Segment>
          <SegmentedControl.Segment value="out">
            Money out
          </SegmentedControl.Segment>
        </SegmentedControl>
        <Field label="Amount" labelProps={{ htmlFor: 'move-amount' }} mb="2">
          <Field hasAddons>
            <Control>
              <Button isStatic size="medium" tabIndex={-1}>
                $
              </Button>
            </Control>
            <Control isExpanded>
              <Input
                id="move-amount"
                size="medium"
                inputMode="decimal"
                autoComplete="off"
                textAlign="right"
                textWeight="semibold"
                value={amount}
                color={checked && problem ? 'danger' : undefined}
                aria-invalid={checked && problem ? true : undefined}
                aria-describedby={
                  checked && problem ? 'move-problem' : undefined
                }
                onChange={event => change(event.target.value)}
              />
            </Control>
          </Field>
        </Field>
        {checked && problem && (
          <Paragraph
            id="move-problem"
            textSize="7"
            textColor="danger"
            colorShade="on-scheme"
            mb="2"
          >
            {problem}
          </Paragraph>
        )}
        <Buttons mb="3">
          {[50, 250, 1000].map(step => (
            <Button
              key={step}
              type="button"
              size="small"
              flexGrow="1"
              onClick={() => change(step.toFixed(2))}
            >
              {money(step).replace('.00', '')}
            </Button>
          ))}
        </Buttons>
        <Flex gap="3" alignItems="center" mb="4">
          <Icon name="building-columns" textColor="grey" />
          <Paragraph>
            {isIn ? 'From' : 'To'} <Strong>{BANK}</Strong>
          </Paragraph>
        </Flex>
        {isIn && (
          <Block mb="4">
            <Paragraph id="how-often" textWeight="semibold" mb="2">
              How often
            </Paragraph>
            <SegmentedControl
              aria-labelledby="how-often"
              value={often}
              onChange={setOften}
            >
              <SegmentedControl.Segment value="once">
                Once
              </SegmentedControl.Segment>
              <SegmentedControl.Segment value="monthly">
                Every month
              </SegmentedControl.Segment>
            </SegmentedControl>
          </Block>
        )}
        {isMonthly && (
          <Select
            label="On day"
            message="Or the next day the market is open, when it's shut on that one."
            value={day}
            onChange={event => setDay(Number(event.target.value))}
            isFullwidth
          >
            {DAYS.map(one => (
              <option key={one} value={one}>
                The {nth(one)}
              </option>
            ))}
          </Select>
        )}
        <Box bgColor="scheme-main-bis" hasShadow={false} p="4" mt="4" mb="0">
          <DescriptionList orientation="horizontal">
            {(isMonthly
              ? [
                  ['To invest now', money(free)],
                  ['First one', writeDate(nextOn(day))],
                  ...(account.monthly
                    ? [
                        [
                          'In place of',
                          `${money(account.monthly.amount)} a month`,
                        ],
                      ]
                    : []),
                ]
              : [
                  ['To invest now', money(free)],
                  ['After it moves', money(free + (isIn ? good : -good))],
                ]
            ).map(([label, value]) => (
              <DescriptionList.Item
                key={label}
                label={label}
                value={
                  <Block mb="0" textAlign="right">
                    <Strong>{value}</Strong>
                  </Block>
                }
              />
            ))}
          </DescriptionList>
        </Box>
        {error && (
          <Block mt="4" mb="0">
            <Callout
              color="danger"
              icon="circle-exclamation"
              title={error}
              role="alert"
            />
          </Block>
        )}
        <Button
          type="submit"
          color="primary"
          size="medium"
          isFullwidth
          mt="4"
          isLoading={busy}
        >
          {isMonthly
            ? 'Move it every month'
            : `Move ${good ? money(good) : 'money'} ${way}`}
        </Button>
        <Flex gap="2" mt="3">
          <Icon
            name="flask"
            size="small"
            textColor="warning"
            colorShade="on-scheme"
          />
          <Paragraph textSize="7" textColor="grey">
            <Strong textColor="warning" colorShade="on-scheme">
              Demo, no real money.
            </Strong>{' '}
            Both accounts are invented. A real transfer takes days.{' '}
            {isMonthly
              ? 'This one lands on its day, each month until you stop it.'
              : 'This one lands at once.'}
          </Paragraph>
        </Flex>
      </form>
      <StatusRegion items={spoken} describe={lineText} />
      {check && (
        <StepUpDialog
          {...check.stepUp}
          error={check.error}
          what="Moving money out"
          onClose={() => setClosed(answer)}
        />
      )}
    </Box>
  );
}

function Monthly({ account: { monthly } }: { account: BrokerState }) {
  const { busy, error, run } = useChange();
  return (
    <SectionBox icon="arrows-rotate" title="Every month" mb="5">
      {error && (
        <Callout
          color="danger"
          icon="circle-exclamation"
          title={error}
          role="alert"
        />
      )}
      {monthly ? (
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="3"
        >
          <Block mb="0">
            <Paragraph>
              <Strong>{money(monthly.amount)} in</Strong> from {BANK}
            </Paragraph>
            <Paragraph textSize="7" textColor="grey">
              Next on {writeDate(monthly.next)}
            </Paragraph>
          </Block>
          <Button
            size="small"
            aria-label="Stop the monthly transfer"
            isLoading={busy}
            onClick={() => void run(brokerApi.stopMonthly)}
          >
            Stop
          </Button>
        </Flex>
      ) : (
        <Paragraph textColor="grey">Nothing moves on its own.</Paragraph>
      )}
    </SectionBox>
  );
}

function Before({ account: { transfers } }: { account: BrokerState }) {
  return (
    <SectionBox
      icon="clock-rotate-left"
      title="Moved before"
      flush
      overflow="hidden"
      pb="3"
    >
      {!transfers.length && (
        <Paragraph px="5" textColor="grey">
          Nothing yet.
        </Paragraph>
      )}
      {transfers.length > 0 && (
        <Table isResponsive isFullwidth aria-label="Moved before" mb="0">
          <Thead>
            <Tr>
              <Th scope="col">Day</Th>
              <Th scope="col">What</Th>
              <Th scope="col" textAlign="right">
                Amount
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {transfers.map(({ id, when, way, amount, isMonthly }) => (
              <Tr key={id}>
                <Td style={{ whiteSpace: 'nowrap' }}>{when}</Td>
                <Td>
                  Money {way}
                  {isMonthly && ', every month'}
                </Td>
                <Td
                  textAlign="right"
                  textWeight="semibold"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {way === 'in' ? '+' : '−'}
                  {money(amount)}
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}
    </SectionBox>
  );
}

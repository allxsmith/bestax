// An order ticket: buy or sell, an order type, an amount with quick values
// and a slider, what the order comes to, and the button that places it. The
// ticket holds no market of its own: the caller keeps the amount and works
// out the summary, so one ticket serves an exchange, a brokerage and a
// prediction market.
import {
  useId,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Block,
  Box,
  Button,
  Buttons,
  Control,
  DescriptionList,
  Field,
  Flex,
  Icon,
  Input,
  Notification,
  Paragraph,
  SegmentedControl,
  Select,
  Slider,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';

type Tone = 'primary' | 'success' | 'danger' | 'link' | 'info' | 'warning';

export interface TicketSide {
  id: string;
  /** The tab's word: "Buy", "Sell", "Yes", "No". */
  label: string;
}

export interface TicketQuick {
  /** The button's word: "25%", "$50", "Max". */
  label: string;
  /** The amount it sets. */
  amount: string;
}

export interface TicketLine {
  label: ReactNode;
  value: ReactNode;
  /** The line the order comes to, written larger. */
  strong?: boolean;
}

export interface OrderTicketProps {
  /** Names the form for a screen reader: "Trade Brightmoth". */
  label: string;
  /** The sides, as tabs. Buy and Sell when left out. */
  sides?: readonly TicketSide[];
  side: string;
  onSide: (id: string) => void;
  /** The order types a select offers: "Market", "Limit". None, no select. */
  types?: readonly string[];
  type?: string;
  onType?: (type: string) => void;
  /** Fields over the amount: what to trade, or a limit price. */
  children?: ReactNode;
  amountLabel?: string;
  /** Beside the amount's label: the balance it draws on. */
  balance?: ReactNode;
  /** The amount as typed. */
  amount: string;
  onAmount: (amount: string) => void;
  /** What's wrong with the amount, under it. */
  problem?: string;
  /** A unit before the amount ("$") and one after it ("BMTH"). */
  prefix?: string;
  suffix?: string;
  quick?: readonly TicketQuick[];
  /**
   * The share of the balance the amount takes, 0 to 100, which a slider
   * shows and sets. Left out, there's no slider.
   */
  share?: number;
  onShare?: (share: number) => void;
  /** What the order comes to: the price, the fee, the total. */
  summary?: readonly TicketLine[];
  /** The button's words: "Buy 120 BMTH". */
  submit: string;
  submitColor?: Tone;
  /**
   * Places the order. While its promise is open the button waits, and if it
   * rejects the ticket says `failure` over the button.
   */
  onSubmit: () => void | Promise<void>;
  /** What the ticket says when `onSubmit` rejects. */
  failure?: string;
  disabled?: boolean;
  /** After "Demo, no real money.": what the order really does. `false` hides it. */
  notice?: ReactNode | false;
}

// The slider writes its marks in Bulma's --bulma-text-light, which is close
// to white in light mode. This is the color of the text beside them.
const MARKS = {
  '--bulma-slider-tick-label-color': 'var(--bulma-text-weak)',
} as CSSProperties;

const SIDES: readonly TicketSide[] = [
  { id: 'buy', label: 'Buy' },
  { id: 'sell', label: 'Sell' },
];

export function OrderTicket({
  label,
  sides = SIDES,
  side,
  onSide,
  types,
  type,
  onType,
  children,
  amountLabel = 'Amount',
  balance,
  amount,
  onAmount,
  problem,
  prefix,
  suffix,
  quick,
  share,
  onShare,
  summary,
  submit,
  submitColor = 'primary',
  onSubmit,
  failure = "That order didn't go through. Nothing was placed, so try again.",
  disabled = false,
  notice,
}: OrderTicketProps) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function place(event: FormEvent) {
    event.preventDefault();
    if (busy || disabled) return;
    setBusy(true);
    setFailed(false);
    try {
      await onSubmit();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box p="0" mb="0">
      <form aria-label={label} noValidate onSubmit={place}>
        <Flex
          alignItems="center"
          justifyContent="space-between"
          flexWrap="wrap"
          gap="3"
          px="5"
          pt="4"
        >
          {/* The sides are one choice of a few, so a segmented control, which
            reads as a radio group, rather than tabs with no panels. */}
          <SegmentedControl
            aria-label="Side"
            value={
              sides.some(({ id: sideId }) => sideId === side) ? side : null
            }
            onChange={onSide}
          >
            {sides.map(({ id: sideId, label: name }) => (
              <SegmentedControl.Segment key={sideId} value={sideId}>
                {name}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
          {types && types.length > 0 && (
            <Select
              aria-label="Order type"
              size="small"
              value={type ?? types[0]}
              onChange={event => onType?.(event.target.value)}
            >
              {types.map(name => (
                <option key={name}>{name}</option>
              ))}
            </Select>
          )}
        </Flex>
        <Box p="5" mb="0" hasShadow={false} bgColor="inherit">
          {children}
          <Field
            mb="2"
            label={
              // The balance sits in the label, so a screen reader hears what
              // the amount draws on as it names the field.
              <Flex
                alignItems="baseline"
                justifyContent="space-between"
                gap="3"
              >
                <Span>{amountLabel}</Span>
                {balance && (
                  <Span textSize="7" textColor="grey" textWeight="normal">
                    {balance}
                  </Span>
                )}
              </Flex>
            }
            labelProps={{ htmlFor: `${id}-amount` }}
          >
            <Field hasAddons>
              {prefix && (
                <Control>
                  <Button isStatic size="medium" tabIndex={-1}>
                    {prefix}
                  </Button>
                </Control>
              )}
              <Control isExpanded>
                <Input
                  id={`${id}-amount`}
                  size="medium"
                  inputMode="decimal"
                  autoComplete="off"
                  textAlign="right"
                  textWeight="semibold"
                  value={amount}
                  color={problem ? 'danger' : undefined}
                  aria-invalid={problem ? true : undefined}
                  aria-describedby={problem ? `${id}-problem` : undefined}
                  onChange={event => onAmount(event.target.value)}
                />
              </Control>
              {suffix && (
                <Control>
                  <Button isStatic size="medium" tabIndex={-1}>
                    {suffix}
                  </Button>
                </Control>
              )}
            </Field>
          </Field>
          {problem && (
            <Paragraph
              id={`${id}-problem`}
              textSize="7"
              textColor="danger"
              colorShade="on-scheme"
              mb="2"
            >
              {problem}
            </Paragraph>
          )}
          {quick && quick.length > 0 && (
            <Buttons mb="2">
              {quick.map(({ label: name, amount: value }) => (
                <Button
                  key={name}
                  type="button"
                  size="small"
                  flexGrow="1"
                  onClick={() => onAmount(value)}
                >
                  {name}
                </Button>
              ))}
            </Buttons>
          )}
          {share !== undefined && (
            <Slider
              ariaLabel="Share of the balance"
              min={0}
              max={100}
              step={1}
              size="small"
              color="primary"
              value={Math.min(100, Math.max(0, Math.round(share)))}
              onChange={onShare}
              style={MARKS}
              getAriaValueText={value => `${value}%`}
              marks={[
                { value: 0, label: '0%' },
                { value: 25, label: '25%' },
                { value: 50, label: '50%' },
                { value: 75, label: '75%' },
                { value: 100, label: 'All' },
              ]}
            />
          )}
          {summary && summary.length > 0 && (
            <Box
              bgColor="scheme-main-bis"
              hasShadow={false}
              p="4"
              mt="4"
              mb="0"
            >
              <DescriptionList orientation="horizontal">
                {summary.map(({ label: name, value, strong }, index) => (
                  <DescriptionList.Item
                    key={index}
                    label={name}
                    value={
                      // The figures sit at the row's end, under each other.
                      <Block mb="0" textAlign="right">
                        {strong ? <Strong textSize="5">{value}</Strong> : value}
                      </Block>
                    }
                  />
                ))}
              </DescriptionList>
            </Box>
          )}
          {failed && (
            <Notification color="danger" isLight role="alert" mt="4" mb="0">
              {failure}
            </Notification>
          )}
          <Button
            type="submit"
            color={submitColor}
            size="medium"
            isFullwidth
            mt="4"
            isLoading={busy}
            disabled={disabled}
          >
            {submit}
          </Button>
          {notice !== false && (
            <Flex gap="2" mt="3">
              <Icon
                name="fas fa-flask"
                size="small"
                textColor="warning"
                colorShade="on-scheme"
              />
              <Paragraph textSize="7" textColor="grey">
                <Strong textColor="warning" colorShade="on-scheme">
                  Demo, no real money.
                </Strong>{' '}
                {notice}
              </Paragraph>
            </Flex>
          )}
        </Box>
      </form>
    </Box>
  );
}

/**
 * A store's cart, drawn from the store kit's cart store: the drawer that
 * opens when something is added (`CartDrawer`), a line with its quantity
 * stepper and remove (`CartItem`, and `CartItems`, every line of a store),
 * how far the cart is from free shipping (`FreeShippingBar`), a pairing to
 * add (`CartSuggestion`), and the order summary with a promo code
 * (`OrderSummary`), which a checkout page shows too.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import { PaleTag } from '../pale-tones';
import './cart.css';
import {
  createContext,
  useContext,
  useId,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  Block,
  Box,
  Button,
  Delete,
  Divider,
  Field,
  Control,
  Flex,
  Icon,
  Input,
  LinkButton,
  Numberinput,
  Paragraph,
  Progress,
  Sidebar,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  MAX_QUANTITY,
  formatMoney,
  useCart,
  type CartLine,
  type CartStore,
  type CartTotals,
  type MoneyOptions,
} from '../store-kit';

export type { CartLine, CartStore, CartTotals } from '../store-kit';

/** The words a cart line writes, for another language. */
export interface CartItemLabels {
  remove?: string;
  /** Remove's name for a screen reader, from the product's. */
  removeName?: (name: string) => string;
  /** The stepper's name, from the product's. */
  quantity?: (name: string) => string;
  increase?: string;
  decrease?: string;
}

export interface CartItemProps {
  line: CartLine;
  /** The product's picture as it was picked, which the page draws from the line. */
  picture: ReactNode;
  /** Called with the new quantity, from one up to the line's most. */
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
  /** Under what was picked, such as a low-stock Tag. */
  note?: ReactNode;
  /** A smaller picture and tighter rows, for the drawer. */
  compact?: boolean;
  /** Where the product's page is, which makes its name a link. */
  href?: string;
  /** The currency and how to write it. */
  money?: MoneyOptions;
  labels?: CartItemLabels;
}

/** One line of the cart: its picture, what was picked, the quantity and its price. */
export function CartItem({
  line,
  picture,
  onQuantityChange,
  onRemove,
  note,
  compact,
  href,
  money,
  labels,
}: CartItemProps) {
  return (
    <li className={compact ? 'cart-item is-compact' : 'cart-item'}>
      <Block mb="0" className="cart-item-picture">
        {picture}
      </Block>
      <Flex flexDirection="column" className="cart-item-body">
        <Flex justifyContent="space-between" alignItems="flex-start" gap="3">
          <Block mb="0" className="cart-item-what">
            <Paragraph textWeight="semibold">
              {href ? (
                <a href={href} className="cart-item-link">
                  {line.name}
                </a>
              ) : (
                <Strong>{line.name}</Strong>
              )}
            </Paragraph>
            {line.details?.map(detail => (
              <Paragraph key={detail} textSize="7" textColor="grey">
                {detail}
              </Paragraph>
            ))}
            {note}
          </Block>
          <Span textWeight="semibold" className="cart-amount">
            <Strong>{formatMoney(line.price * line.quantity, money)}</Strong>
          </Span>
        </Flex>
        <Flex
          justifyContent="space-between"
          alignItems="center"
          gap="2"
          pt="2"
          className="cart-item-actions"
        >
          <Numberinput
            size="small"
            compact
            fieldClassName="cart-item-quantity"
            editable={false}
            min={1}
            max={line.max ?? MAX_QUANTITY}
            value={line.quantity}
            onChange={onQuantityChange}
            aria-label={(labels?.quantity ?? (name => `Quantity of ${name}`))(
              line.name
            )}
            labels={{
              increase: labels?.increase ?? 'One more',
              decrease: labels?.decrease ?? 'One fewer',
            }}
          />
          <LinkButton
            type="button"
            variant="text"
            size="small"
            className="cart-item-remove"
            aria-label={(labels?.removeName ?? (name => `Remove ${name}`))(
              line.name
            )}
            onClick={onRemove}
            // Enter held down presses again, and the next line's Remove has the
            // focus by then: one press takes one line.
            onKeyDown={event => {
              if (event.key === 'Enter' && event.repeat) event.preventDefault();
            }}
          >
            <Icon name="trash-can" size="small" />
            <span>{labels?.remove ?? 'Remove'}</span>
          </LinkButton>
        </Flex>
      </Flex>
    </li>
  );
}

// The drawer's own title, for the lines in it to focus once they're all gone.
const TitleIdContext = createContext<string | undefined>(undefined);

/** Focuses an element, a heading included, which takes no focus on its own. */
function focusOn(target: HTMLElement | null) {
  if (!target) return;
  if (target.tabIndex < 0) target.tabIndex = -1;
  target.focus();
}

export interface CartItemsProps {
  /** The cart to show and to change. */
  store: CartStore;
  /** Draws a line's picture, from what the line holds (its `productId` and `data`). */
  picture: (line: CartLine) => ReactNode;
  /** Under what was picked on a line, such as a low-stock Tag. */
  note?: (line: CartLine) => ReactNode;
  /** Where a line's product page is. */
  href?: (line: CartLine) => string | undefined;
  compact?: boolean;
  /**
   * The id of what takes the focus once the last line is removed, such as the
   * heading the page shows then. It's looked up after the page has changed.
   * Left out, it's the title of the `CartDrawer` the lines are in.
   */
  focusWhenEmpty?: string;
  /** The list's name for a screen reader. */
  ariaLabel?: string;
  money?: MoneyOptions;
  labels?: CartItemLabels;
}

/** Every line of a cart, each changing the store it was read from. Renders nothing while the cart is empty. */
export function CartItems({
  store,
  picture,
  note,
  href,
  compact,
  focusWhenEmpty,
  ariaLabel = 'In your cart',
  money,
  labels,
}: CartItemsProps) {
  const { lines } = useCart(store);
  const listRef = useRef<HTMLUListElement>(null);
  const titleId = useContext(TitleIdContext);
  if (lines.length === 0) return null;

  // The Remove that was pressed goes with its line, and the focus with it, so
  // it moves on to the next line's, or to the one before the last.
  const remove = (line: CartLine) => {
    const at = lines.indexOf(line);
    store.remove(line.id);
    // By the next frame the page has drawn the cart as it is now.
    requestAnimationFrame(() => {
      const left =
        listRef.current?.querySelectorAll<HTMLElement>('.cart-item-remove') ??
        [];
      if (left.length > 0) return left[Math.min(at, left.length - 1)].focus();
      const id = focusWhenEmpty ?? titleId;
      const empty = id ? document.getElementById(id) : null;
      // A drawer that closes on an empty cart has given the focus back already.
      // The page's body, or the drawer Safari leaves it on, is no such place.
      if (document.activeElement?.contains(empty)) focusOn(empty);
    });
  };

  return (
    <ul ref={listRef} className="cart-items" aria-label={ariaLabel}>
      {lines.map(line => (
        <CartItem
          key={line.id}
          line={line}
          picture={picture(line)}
          note={note?.(line)}
          href={href?.(line)}
          compact={compact}
          money={money}
          labels={labels}
          onQuantityChange={quantity => store.setQuantity(line.id, quantity)}
          onRemove={() => remove(line)}
        />
      ))}
    </ul>
  );
}

/** The words the bar writes, for another language. */
export interface FreeShippingLabels {
  /** Once the cart is over the line. */
  reached?: ReactNode;
  /** Before it is, from what is left to go, written as money. */
  away?: (left: string) => ReactNode;
}

/** How far the cart is from free shipping, as a line and a bar. */
export function FreeShippingBar({
  subtotal,
  over,
  money,
  labels,
}: {
  /** What the cart comes to, in the currency's smallest unit. */
  subtotal: number;
  /** The subtotal from which shipping is free. */
  over: number;
  money?: MoneyOptions;
  labels?: FreeShippingLabels;
}) {
  const reached = subtotal >= over;
  const left = formatMoney(Math.max(over - subtotal, 0), money);
  return (
    <Block mb="0" className="cart-shipping">
      <Paragraph
        textSize="7"
        mb="2"
        className="cart-shipping-line"
        role="status"
      >
        <Icon
          name={reached ? 'circle-check' : 'truck-fast'}
          textColor={reached ? 'success' : 'primary'}
          colorShade="on-scheme"
        />
        <span>
          {reached
            ? (labels?.reached ?? (
                <>
                  <Strong>Free shipping</Strong> is on this order
                </>
              ))
            : (
                labels?.away ??
                (each => (
                  <>
                    You are <Strong>{each}</Strong> from free shipping
                  </>
                ))
              )(left)}
        </span>
      </Paragraph>
      <Progress
        value={Math.min(subtotal, over)}
        max={over}
        color={reached ? 'success' : 'primary'}
        size="small"
        aria-hidden="true"
        className="cart-shipping-bar"
      />
    </Block>
  );
}

/** One row of an order summary. */
export interface SummaryRow {
  label: ReactNode;
  /** The amount, already written, or words such as "Free" or "At checkout". */
  value: ReactNode;
  /** `success` for a saving, such as free shipping or a promo. */
  tone?: 'success';
}

/** The words the summary's rows say, for another language or another store. */
export interface SummaryRowLabels {
  subtotal?: string;
  /** The promo's row, from its code. */
  promo?: (code: string) => string;
  shipping?: string;
  free?: string;
  tax?: string;
  /** What stands in for the tax, such as "At checkout". `null` leaves the tax row out. */
  taxValue?: string | null;
}

/**
 * A cart's totals (`cartTotals`) as the rows of an order summary: the
 * subtotal, a promo's saving, shipping when the totals have one, and a
 * line for tax.
 */
export function cartSummaryRows(
  totals: CartTotals,
  money?: MoneyOptions,
  labels?: SummaryRowLabels
): SummaryRow[] {
  const always: MoneyOptions = { ...money, cents: 'always' };
  const rows: SummaryRow[] = [
    {
      label: labels?.subtotal ?? 'Subtotal',
      value: formatMoney(totals.subtotal, always),
    },
  ];
  if (totals.promo && totals.discount > 0)
    rows.push({
      label: (labels?.promo ?? (code => `Promo ${code}`))(totals.promo),
      value: `-${formatMoney(totals.discount, always)}`,
      tone: 'success',
    });
  if (totals.shipping !== undefined)
    rows.push(
      totals.shipping === 0
        ? {
            label: labels?.shipping ?? 'Shipping',
            value: labels?.free ?? 'Free',
            tone: 'success',
          }
        : {
            label: labels?.shipping ?? 'Shipping',
            value: formatMoney(totals.shipping, always),
          }
    );
  const taxValue =
    labels?.taxValue === undefined ? 'At checkout' : labels.taxValue;
  if (taxValue !== null)
    rows.push({ label: labels?.tax ?? 'Estimated tax', value: taxValue });
  return rows;
}

/** The promo code field of an order summary. */
export interface SummaryPromo {
  /** The code in force, shown as a Tag that takes it off. */
  applied?: string;
  /**
   * Called with what was typed. Return a line saying why the code doesn't
   * work, or nothing when it does.
   */
  onApply: (code: string) => string | void;
  /** Called when the code in force is taken off. */
  onRemove?: () => void;
  /** The field's hint and name. */
  placeholder?: string;
  /** The button's word. */
  apply?: string;
  /** The word before the code in the name of the button that takes it off. */
  remove?: string;
}

export interface OrderSummaryProps {
  title?: string;
  /** The heading the title is, for the page's outline. */
  headingAs?: 'h2' | 'h3';
  /** What is being bought, under the title, as a checkout shows it. */
  lines?: ReactNode;
  rows: SummaryRow[];
  /** The total, already written. */
  total: ReactNode;
  /** The total's word. */
  totalLabel?: string;
  /** A promo code field over the rows. Left out, the summary has none, as on a confirmation. */
  promo?: SummaryPromo;
  /** Under the total: the checkout button, and what comes after. */
  children?: ReactNode;
  className?: string;
}

/** The order's sums in a Box: a promo code, a row each, and the total. */
export function OrderSummary({
  title = 'Order summary',
  headingAs = 'h2',
  lines,
  rows,
  total,
  totalLabel = 'Total',
  promo,
  children,
  className,
}: OrderSummaryProps) {
  const id = useId();
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState<string>();
  // How many codes were tried. A refusal is a new alert each time, so the same
  // one twice is read out twice.
  const [tries, setTries] = useState(0);
  const apply = (event: FormEvent) => {
    event.preventDefault();
    if (!promo) return;
    const typed = code.trim();
    if (!typed) return setProblem(undefined);
    const refused = promo.onApply(typed);
    setProblem(refused || undefined);
    setTries(now => now + 1);
    if (!refused) setCode('');
  };
  return (
    <Box p="5" mb="0" className={className}>
      <Title as={headingAs} textSize="5" textWeight="semibold" mb="4">
        {title}
      </Title>
      {lines ? (
        <Block mb="4" className="cart-summary-lines">
          {lines}
        </Block>
      ) : null}
      {promo ? (
        <form onSubmit={apply} noValidate className="cart-promo">
          <Field hasAddons mb="0">
            <Control isExpanded hasIconsLeft>
              <Input
                id={`${id}-code`}
                aria-label={promo.placeholder ?? 'Promo code'}
                placeholder={promo.placeholder ?? 'Promo code'}
                autoComplete="off"
                autoCapitalize="characters"
                value={code}
                onChange={event => {
                  setCode(event.target.value);
                  setProblem(undefined);
                }}
                color={problem ? 'danger' : undefined}
                aria-invalid={problem ? true : undefined}
                aria-describedby={problem ? `${id}-problem` : undefined}
              />
              <Icon name="tag" size="small" className="is-left" />
            </Control>
            <Control>
              <Button type="submit">{promo.apply ?? 'Apply'}</Button>
            </Control>
          </Field>
          {problem ? (
            <Paragraph
              key={tries}
              id={`${id}-problem`}
              role="alert"
              textSize="7"
              textColor="danger"
              colorShade="on-scheme"
              mt="1"
            >
              {problem}
            </Paragraph>
          ) : null}
          {/* Here before a code is, so the code is read out as it arrives. */}
          <div role="status">
            {promo.applied ? (
              <Paragraph mt="2">
                <PaleTag color="success" isRounded size="medium">
                  {promo.applied}
                  {promo.onRemove ? (
                    <Delete
                      size="small"
                      ariaLabel={`${promo.remove ?? 'Remove'} ${promo.applied}`}
                      onClick={() => {
                        promo.onRemove?.();
                        // This button goes with its tag.
                        focusOn(document.getElementById(`${id}-code`));
                      }}
                    />
                  ) : null}
                </PaleTag>
              </Paragraph>
            ) : null}
          </div>
        </form>
      ) : null}
      <dl className="cart-summary-rows">
        {rows.map((row, at) => (
          <Flex key={at} justifyContent="space-between" gap="3">
            <dt>{row.label}</dt>
            <dd className="cart-amount">
              {row.tone === 'success' ? (
                <Span
                  textWeight="medium"
                  textColor="success"
                  colorShade="on-scheme"
                >
                  {row.value}
                </Span>
              ) : (
                <Strong>{row.value}</Strong>
              )}
            </dd>
          </Flex>
        ))}
      </dl>
      <Divider />
      <Flex justifyContent="space-between" alignItems="baseline" gap="3">
        <Strong>{totalLabel}</Strong>
        <Span textSize="4" textWeight="bold" className="cart-amount">
          <Strong>{total}</Strong>
        </Span>
      </Flex>
      {children}
    </Box>
  );
}

/** A pairing the cart offers, with a button that adds it. */
export function CartSuggestion({
  picture,
  name,
  price,
  onAdd,
  addLabel = 'Add',
  money,
}: {
  picture: ReactNode;
  name: string;
  /** In the currency's smallest unit. */
  price: number;
  onAdd: () => void;
  addLabel?: string;
  money?: MoneyOptions;
}) {
  return (
    <Flex alignItems="center" gap="3" className="cart-suggestion">
      <Block mb="0" className="cart-suggestion-picture">
        {picture}
      </Block>
      <Block mb="0" className="cart-item-what">
        <Paragraph textSize="7" textWeight="medium">
          <Strong>{name}</Strong>
        </Paragraph>
        <Paragraph textSize="7" textColor="grey">
          {formatMoney(price, money)}
        </Paragraph>
      </Block>
      <Button
        type="button"
        size="small"
        aria-label={`${addLabel} ${name}`}
        onClick={onAdd}
      >
        <Icon name="plus" size="small" />
        <span>{addLabel}</span>
      </Button>
    </Flex>
  );
}

/** A button of the drawer's foot: a link with `href`, or a button with `onClick`. */
export interface DrawerAction {
  label: ReactNode;
  href?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

export interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  /** The drawer's head, such as "Added to your bag". */
  title?: ReactNode;
  /** The cart's subtotal, in the currency's smallest unit, over the foot's buttons. */
  subtotal: number;
  /** The subtotal's word. */
  subtotalLabel?: string;
  /** A line under the subtotal, such as that shipping and tax come at checkout. */
  note?: ReactNode;
  /** The foot's plain button, such as "View bag (2)". */
  viewCart?: DrawerAction;
  /** The foot's primary button. */
  checkout?: DrawerAction;
  /** The close button's name. */
  closeLabel?: string;
  /** The drawer's body: the free-shipping bar, the lines, a pairing. */
  children?: ReactNode;
  money?: MoneyOptions;
}

/**
 * The cart in a drawer from the page's end, which opens when something is
 * added: a head that says so, the body the page gives it, and a foot with
 * the subtotal over "view cart" and "checkout".
 */
export function CartDrawer({
  open,
  onClose,
  title = 'Added to your bag',
  subtotal,
  subtotalLabel = 'Subtotal',
  note,
  viewCart,
  checkout,
  closeLabel = 'Close',
  children,
  money,
}: CartDrawerProps) {
  const id = useId();
  return (
    <Sidebar
      isOpen={open}
      onClose={onClose}
      position="right"
      width="26.25rem"
      aria-labelledby={`${id}-title`}
      className="cart-drawer"
    >
      <Sidebar.Header>
        <Sidebar.Title id={`${id}-title`} className="cart-drawer-title">
          <Icon
            name="circle-check"
            textColor="success"
            colorShade="on-scheme"
          />
          <span>{title}</span>
        </Sidebar.Title>
        <Sidebar.Close aria-label={closeLabel} onClick={onClose} />
      </Sidebar.Header>
      <Sidebar.Body>
        <TitleIdContext value={`${id}-title`}>{children}</TitleIdContext>
      </Sidebar.Body>
      <Sidebar.Footer className="cart-drawer-foot">
        <Flex justifyContent="space-between" gap="3">
          <Strong>{subtotalLabel}</Strong>
          <Span className="cart-amount">
            <Strong>{formatMoney(subtotal, money)}</Strong>
          </Span>
        </Flex>
        {note ? (
          <Paragraph textSize="7" textColor="grey" mt="1">
            {note}
          </Paragraph>
        ) : null}
        {viewCart || checkout ? (
          <Block mt="4" mb="0" className="cart-drawer-actions">
            {viewCart ? (
              <Button
                {...(viewCart.href
                  ? { as: 'a', href: viewCart.href }
                  : { type: 'button' })}
                isFullwidth
                onClick={viewCart.onClick}
              >
                {viewCart.label}
              </Button>
            ) : null}
            {checkout ? (
              <Button
                {...(checkout.href
                  ? { as: 'a', href: checkout.href }
                  : { type: 'button' })}
                color="primary"
                isFullwidth
                onClick={checkout.onClick}
              >
                <span>{checkout.label}</span>
                <Icon name="lock" size="small" />
              </Button>
            ) : null}
          </Block>
        ) : null}
      </Sidebar.Footer>
    </Sidebar>
  );
}

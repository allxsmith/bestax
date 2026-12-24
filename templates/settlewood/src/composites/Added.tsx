import { useEffect, useRef, type MouseEvent } from 'react';
import { useHref, useLinkClickHandler } from 'react-router';
import { Block, Notification, Paragraph } from '@allxsmith/bestax-bulma';
import { CartDrawer, CartItems, CartSuggestion } from '../blocks/cart';
import { useCart } from '../blocks/store-kit';
import { EXTRAS } from '../data';
import { addExtra, cart } from '../store';
import { ExtraPicture, LinePicture } from './Pictures';
import { useShop } from './shop';

/** The cart in a drawer, which opens when something is added. */
export function Added({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { config } = useShop();
  const linesRef = useRef<HTMLDivElement>(null);
  const { lines, subtotal, count } = useCart(cart);
  // An empty cart closes it, so a line another tab adds doesn't open it again.
  const emptied = open && count === 0;
  useEffect(() => {
    if (emptied) onClose();
  }, [emptied, onClose]);
  const cartHref = useHref('/cart');
  const checkoutHref = useHref('/checkout');
  const toCart = useLinkClickHandler<HTMLAnchorElement>('/cart');
  const toCheckout = useLinkClickHandler<HTMLAnchorElement>('/checkout');
  const more = EXTRAS.filter(
    extra => !lines.some(line => line.productId === extra.id)
  ).slice(0, 2);
  return (
    <CartDrawer
      open={open && count > 0}
      onClose={onClose}
      title="Added to your cart"
      subtotal={subtotal}
      note="White-glove delivery is free. Tax is worked out at checkout."
      viewCart={{
        label: `View cart (${count})`,
        href: cartHref,
        onClick: event => {
          onClose();
          toCart(event as MouseEvent<HTMLAnchorElement>);
        },
      }}
      checkout={{
        label: 'Checkout',
        href: checkoutHref,
        onClick: event => {
          onClose();
          toCheckout(event as MouseEvent<HTMLAnchorElement>);
        },
      }}
    >
      <div
        ref={linesRef}
        tabIndex={-1}
        role="group"
        aria-label="What is in your cart"
      >
        <CartItems
          store={cart}
          compact
          picture={line => <LinePicture line={line} />}
        />
      </div>
      <Notification mt="4" textSize="7">
        Made to order. You pick a delivery day at checkout.
      </Notification>
      {more.length > 0 && (
        <Block>
          <Paragraph textWeight="semibold" mb="3">
            Finish the room
          </Paragraph>
          {more.map(extra => (
            <CartSuggestion
              key={extra.id}
              name={extra.name}
              price={extra.price}
              picture={<ExtraPicture extra={extra} config={config} />}
              onAdd={() => {
                addExtra(extra, config);
                // Its row goes once it's in the cart, and the button with it.
                linesRef.current?.focus();
              }}
            />
          ))}
        </Block>
      )}
    </CartDrawer>
  );
}

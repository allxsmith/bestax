import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Block, Paragraph } from '@allxsmith/bestax-bulma';
import {
  CartDrawer,
  CartItems,
  CartSuggestion,
  FreeShippingBar,
} from '../blocks/cart';
import { useCart } from '../blocks/store-kit';
import { FREE_SHIPPING_OVER } from '../data/store';
import { findPiece, pieces } from '../data/products';
import { giftsIn } from '../gifts';
import { useShopping } from '../shopping';
import { bag, useInStock } from '../stores';
import { focusOn } from './focus';
import { PiecePicture, linePicture } from './Pictures';

const LINES = 'added-lines';

/** The bag in a drawer, which opens on each add, with something to wear with it. */
export function AddedDrawer({
  open,
  full,
  onClose,
}: {
  /** The bag already held every one there is, so nothing was added. */
  full: boolean;
  open: boolean;
  onClose: () => void;
}) {
  const cart = useCart(bag);
  const navigate = useNavigate();
  const inStock = useInStock();
  const { quickAdd } = useShopping();
  const newest = findPiece(cart.lines.at(-1)?.productId);
  const pairing = pieces(newest?.with ?? []).find(
    piece =>
      inStock(piece) && !cart.lines.some(line => line.productId === piece.id)
  );
  // Adding the pairing takes its button away, with the focus on it. A frame
  // later, a dialog that asked for its size has closed and given up its own.
  const suggested = pairing?.id;
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      if (document.activeElement === document.body) focusOn(LINES);
    });
    return () => cancelAnimationFrame(frame);
  }, [open, suggested]);
  const go = (to: string) => () => {
    onClose();
    void navigate(to);
  };
  // Gift cards go by email, so they don't count toward free shipping.
  const inPieces = cart.subtotal - giftsIn(cart.lines);
  return (
    <CartDrawer
      open={open}
      onClose={onClose}
      title={
        cart.count === 0
          ? 'Your bag is empty'
          : full
            ? 'Your bag has the last of these'
            : 'Added to your bag'
      }
      subtotal={cart.subtotal}
      note="Shipping and tax are worked out at checkout."
      viewCart={{
        label: `View bag (${String(cart.count)})`,
        onClick: go('/bag'),
      }}
      checkout={
        cart.count > 0
          ? { label: 'Checkout', onClick: go('/checkout') }
          : undefined
      }
    >
      {inPieces > 0 && (
        <Block mb="4">
          <FreeShippingBar subtotal={inPieces} over={FREE_SHIPPING_OVER} />
        </Block>
      )}
      <Block id={LINES} tabIndex={-1} role="group" aria-label="Your bag" mb="0">
        <CartItems
          store={bag}
          picture={linePicture}
          compact
          ariaLabel="In your bag"
        />
      </Block>
      {pairing && (
        <Block mt="5">
          <Paragraph textSize="7" textWeight="semibold" mb="3">
            Often worn together
          </Paragraph>
          <CartSuggestion
            picture={<PiecePicture piece={pairing} />}
            name={pairing.name}
            price={pairing.price}
            onAdd={() => {
              quickAdd(pairing, pairing.colors[0].name);
            }}
          />
        </Block>
      )}
    </CartDrawer>
  );
}

// Adding to the bag, from wherever a piece is shown: the drawer that opens
// with what went in, and the small dialog that asks for a size first.
import {
  createContext,
  use,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AddedDrawer } from './composites/AddedDrawer';
import { QuickAdd } from './composites/QuickAdd';
import { ONE_SIZE, isOneSize, type Piece } from './data/products';
import { bag, lineId, useStock } from './stores';

interface Shopping {
  /** Puts one in the bag and opens the drawer. */
  add: (piece: Piece, color: string, size: string) => void;
  /**
   * Adds a piece that comes in one size, or asks for a size. It asks too when
   * the color wanted is gone, so nobody gets a color they didn't pick.
   */
  quickAdd: (piece: Piece, color: string) => void;
}

const ShoppingContext = createContext<Shopping | null>(null);

export function useShopping(): Shopping {
  const shopping = use(ShoppingContext);
  if (!shopping) throw new Error('useShopping needs a ShoppingProvider');
  return shopping;
}

export function ShoppingProvider({ children }: { children: ReactNode }) {
  const stock = useStock();
  const [open, setOpen] = useState(false);
  // Whether the bag already held every one there is, so nothing went in.
  const [full, setFull] = useState(false);
  const [asking, setAsking] = useState<{ piece: Piece; color?: string }>();

  const add = useCallback(
    (piece: Piece, color: string, size: string) => {
      const id = lineId(piece.id, color, size);
      const held = bag.getState().lines.find(line => line.id === id);
      setFull((held?.quantity ?? 0) >= stock(piece, color, size));
      bag.add({
        id,
        productId: piece.id,
        name: piece.name,
        price: piece.price,
        details: [`${color} · ${size}`],
        max: stock(piece, color, size),
        data: { color, size },
      });
      setAsking(undefined);
      setOpen(true);
    },
    [stock]
  );
  const shopping = useMemo<Shopping>(
    () => ({
      add,
      quickAdd: (piece, color) => {
        if (isOneSize(piece) && stock(piece, color, ONE_SIZE) > 0) {
          add(piece, color, ONE_SIZE);
          return;
        }
        const left = (name: string) =>
          piece.sizes.some(size => stock(piece, name, size) > 0);
        setAsking({
          piece,
          color: left(color)
            ? color
            : piece.colors.find(each => left(each.name))?.name,
        });
      },
    }),
    [add, stock]
  );
  return (
    <ShoppingContext value={shopping}>
      {children}
      <AddedDrawer full={full} open={open} onClose={() => setOpen(false)} />
      {asking && (
        <QuickAdd
          key={asking.piece.id}
          piece={asking.piece}
          color={asking.color}
          onClose={() => setAsking(undefined)}
        />
      )}
    </ShoppingContext>
  );
}

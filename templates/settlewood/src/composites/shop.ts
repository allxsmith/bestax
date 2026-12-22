import { createContext, useContext } from 'react';
import type { Config } from '../sofa';

export interface Shop {
  /** The sofa as it's built now, which every page draws. */
  config: Config;
  setConfig: (next: Config) => void;
  /** Opens the cart drawer, as adding something does. */
  openCart: () => void;
}

export const ShopContext = createContext<Shop | null>(null);

export function useShop(): Shop {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error('useShop is for the pages inside Layout.');
  return shop;
}

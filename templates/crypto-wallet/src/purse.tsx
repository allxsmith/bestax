import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { reachOf, type Reach } from './reach.ts';
import type {
  Account,
  Ask,
  Grant,
  Holding,
  Network,
  Person,
  Wallet,
} from './wallet/types.ts';

/** What is in the purse that is open, read from the wallet together. */
export interface Contents {
  networks: Network[];
  accounts: Account[];
  account: Account;
  holdings: Holding[];
  grants: Grant[];
  asks: Ask[];
  people: Person[];
  reach: Reach;
}

interface Door {
  wallet: Wallet;
  /** Undefined until the wallet has said. */
  isOpen?: boolean;
  /** Undefined while the purse is shut, or hasn't been read yet. */
  contents?: Contents;
  /** The last reading failed, so what shows is from before it. */
  isStale: boolean;
  /** Reads everything again, and is done once it shows. */
  reload: () => Promise<void>;
  pickAccount: (id: string) => Promise<void>;
}

const DoorContext = createContext<Door | null>(null);

/** Gives the pages a wallet. The site has one, and each extension window its own. */
export function PurseProvider({
  wallet,
  children,
}: {
  wallet: Wallet;
  children: ReactNode;
}) {
  const [state, setState] = useState<
    Pick<Door, 'isOpen' | 'contents' | 'isStale'>
  >({ isStale: false });
  const accountRef = useRef<string | undefined>(undefined);
  const latestRef = useRef<Promise<void> | undefined>(undefined);

  const reload = useCallback(() => {
    // A reading can be overtaken by a newer one, and then the newer one counts.
    const read = async (): Promise<void> => {
      let next: typeof state | undefined;
      try {
        const isOpen = await wallet.isOpen();
        next = {
          isOpen,
          isStale: false,
          contents: isOpen
            ? await readContents(wallet, accountRef.current)
            : undefined,
        };
      } catch {
        next = undefined;
      }
      if (latestRef.current !== mine) return latestRef.current;
      setState(before => next ?? { ...before, isStale: true });
    };
    const mine: Promise<void> = Promise.resolve().then(read);
    latestRef.current = mine;
    return mine;
  }, [wallet]);

  useEffect(() => {
    void reload();
    return wallet.onChange(() => void reload());
  }, [reload, wallet]);

  const door = useMemo(
    () => ({
      ...state,
      wallet,
      reload,
      pickAccount: (id: string) => {
        accountRef.current = id;
        return reload();
      },
    }),
    [state, wallet, reload]
  );
  return <DoorContext value={door}>{children}</DoorContext>;
}

async function readContents(
  wallet: Wallet,
  wanted: string | undefined
): Promise<Contents> {
  const accounts = await wallet.accounts();
  const account = accounts.find(each => each.id === wanted) ?? accounts[0];
  if (!account) throw new Error('The wallet has no account.');
  const [networks, holdings, grants, asks, people] = await Promise.all([
    wallet.networks(),
    wallet.holdings(account.id),
    wallet.grants(account.id),
    wallet.asks(),
    wallet.people(),
  ]);
  return {
    networks,
    accounts,
    account,
    holdings,
    grants,
    asks: asks.filter(({ grant }) => grant.account === account.id),
    people,
    reach: reachOf(holdings, grants, networks),
  };
}

/** The wallet, and whether it's open. */
export function useDoor() {
  const door = useContext(DoorContext);
  if (!door) throw new Error('useDoor needs a PurseProvider around it');
  return door;
}

/** What is in the open purse, for the pages that only show while it's open. */
export function usePurse() {
  const door = useDoor();
  if (!door.contents) throw new Error('usePurse needs an open purse');
  return { ...door, ...door.contents };
}

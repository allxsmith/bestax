import { createContext, useContext } from 'react';
import type {
  Device,
  Emergency,
  ItemSummary,
  KeyCut,
  Person,
  SecretField,
  Share,
  VaultStore,
} from '../vault';

/** What the store held when it was last asked. Nothing in it is secret. */
export interface Snapshot {
  items: ItemSummary[];
  keys: KeyCut[];
  people: Person[];
  shares: Share[];
  emergency: Emergency;
  devices: Device[];
}

export interface Vault extends Snapshot {
  store: VaultStore;
  /**
   * Makes a change, and says so once the page shows it. Gives back whether it
   * worked; what went wrong is said too.
   */
  act(change: () => Promise<unknown>, done: string): Promise<boolean>;
  /** Opens a secret, asking for the passphrase first where the settings say. */
  reveal(
    id: string,
    field: SecretField,
    version?: string
  ): Promise<string | null>;
  /** Copies one, without showing it, and empties the clipboard later. */
  copySecret(
    name: string,
    id: string,
    field: SecretField,
    version?: string
  ): Promise<void>;
  /** Copies a password the page already shows. Gives back whether it did. */
  copyText(name: string, text: string): Promise<boolean>;
  /** A word at the foot of the page. */
  say(text: string, isBad?: boolean): void;
  /** Passwords made since the vault was opened, newest first. */
  made: readonly string[];
  setMade(made: readonly string[]): void;
  /** A made password on its way to the page that adds a login. */
  handOver(password: string): void;
  handed: string;
}

export const VaultContext = createContext<Vault | null>(null);

export function useVault(): Vault {
  const vault = useContext(VaultContext);
  if (!vault) throw new Error('useVault needs a VaultProvider around it');
  return vault;
}

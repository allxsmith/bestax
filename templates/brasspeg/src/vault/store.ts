/**
 * The vault, as the pages see it. This file is the whole contract: every page
 * goes through a `VaultStore` and nothing else knows what is behind it. The
 * demo's is `demo.ts`, which holds invented logins in memory. To put a real
 * one in, write another and hand it out from `index.ts`.
 */

/** What a secret field is called, for asking the store to open one. */
export type SecretField = 'password' | 'number' | 'code' | 'text';

/**
 * A password as the pages may know it: the key it is cut as, never the
 * password. `cut` is an id that says nothing but "the same" or "not the same":
 * two logins with one password have one `cut`.
 */
export interface KeyShape {
  cut: string;
  /** How hard it is to guess, from 1 to 9. */
  cuts: number;
}

/** A key with the logins that hang on it. */
export interface KeyCut extends KeyShape {
  /** The day the password was set, as `YYYY-MM-DD`. */
  since: string;
  /** The ids of the logins that use it. */
  items: string[];
}

interface ItemBase {
  id: string;
  name: string;
  folder: string;
  tags: string[];
  isFavorite: boolean;
  /** In the folder the household shares. */
  isHousehold: boolean;
  /** The day it last changed, as `YYYY-MM-DD`. */
  changed: string;
}

export interface LoginSummary extends ItemBase {
  kind: 'login';
  site: string;
  user: string;
  note: string;
  key: KeyShape;
  /** The day its password was set. */
  set: string;
}

export interface CardSummary extends ItemBase {
  kind: 'card';
  bank: string;
  /** The last four digits. The rest is a secret. */
  ending: string;
  holder: string;
  /** Whether its security code is kept. */
  hasCode: boolean;
  /** The last month it's good for, as `YYYY-MM`. */
  expires: string;
}

export interface NoteSummary extends ItemBase {
  kind: 'note';
  /** What it's about. The note itself is a secret. */
  about: string;
}

export interface PasskeySummary extends ItemBase {
  kind: 'passkey';
  site: string;
  user: string;
  madeOn: string;
}

/** An item as a list shows it, with nothing secret in it. */
export type ItemSummary =
  LoginSummary | CardSummary | NoteSummary | PasskeySummary;

export type ItemKind = ItemSummary['kind'];

interface DraftBase {
  /** Left out for a new item. */
  id?: string;
  name: string;
  folder: string;
  tags: string[];
  isFavorite: boolean;
  isHousehold: boolean;
}

/**
 * What a form hands over. A secret left out of an edit stays as it was. A
 * login given a new password keeps its old one in its history.
 */
export type ItemDraft = DraftBase &
  (
    | {
        kind: 'login';
        site: string;
        user: string;
        note: string;
        password?: string;
      }
    | {
        kind: 'card';
        bank: string;
        holder: string;
        expires: string;
        number?: string;
        code?: string;
      }
    | { kind: 'note'; about: string; text?: string }
  );

/** A password a login had before. `reveal` opens it by its `version`. */
export interface PastSecret {
  version: string;
  from: string;
  to: string;
  key: KeyShape;
}

export type Access = 'use' | 'change';

export interface Person {
  id: string;
  name: string;
  email: string;
  access: Access | 'owner';
  /** Asked, and not answered yet. */
  isInvited: boolean;
}

/** One item, given to one person or to whoever opens a link. */
export interface Share {
  id: string;
  itemId: string;
  to: { personId: string } | { link: 'once' };
  access: Access;
  since: string;
  /** When it ends by itself, in words the page shows, if it does. */
  ends?: string;
}

/** The person who may ask for the vault if something happens to its owner. */
export interface Emergency {
  person: { name: string; email: string };
  /** How long the owner has to say no. */
  days: number;
  /** The day they asked, while they wait. */
  asked?: string;
  /** The day the owner let them in, if they did. They can read and not change. */
  letIn?: string;
}

export interface Device {
  id: string;
  name: string;
  kind: 'laptop' | 'phone' | 'tablet';
  place: string;
  /** The day it was last used. */
  used: string;
  /** That, in the words the list shows. */
  usedWords: string;
  isThisOne: boolean;
}

/** The passphrase, or the passkey, that opens the vault. */
export type Proof = { passphrase: string } | { passkey: true };

/** What `unlock` throws when the proof doesn't open the vault. */
export class WrongProof extends Error {
  constructor() {
    super('That isn’t the passphrase');
    this.name = 'WrongProof';
  }
}

export interface VaultStore {
  state(): 'locked' | 'open';
  /** Calls `listener` after anything here changes. Gives back the way to stop. */
  subscribe(listener: () => void): () => void;
  /** Opens the vault, or throws `WrongProof`. */
  unlock(proof: Proof): Promise<void>;
  /** Shuts the vault, and forgets everything it has open. */
  lock(): Promise<void>;

  items(): Promise<ItemSummary[]>;
  /** Opens one secret, for showing or copying. */
  reveal(id: string, field: SecretField, version?: string): Promise<string>;
  /** Keeps a new item, an edit or a changed password. */
  save(draft: ItemDraft): Promise<ItemSummary>;
  remove(id: string): Promise<void>;
  /** The passwords a login had before, newest first. */
  history(id: string): Promise<PastSecret[]>;
  /**
   * Holds a password on its way to a login, until `save` puts one in. A site
   * may have it before the vault is told, so it has to outlive a lock.
   */
  holdNext(id: string, password: string): Promise<void>;
  /** The one held, if there is one. */
  next(id: string): Promise<string | undefined>;
  /** A key for each password, with the logins on it. */
  checkup(): Promise<KeyCut[]>;
  /** The key a password would be cut as, with the logins that use it already. */
  keyOf(password: string): Promise<KeyShape & { items: string[] }>;

  people: {
    list(): Promise<Person[]>;
    invite(who: {
      name: string;
      email: string;
      access: Access;
    }): Promise<Person>;
    setAccess(id: string, access: Access): Promise<void>;
    remove(id: string): Promise<void>;
  };
  shares: {
    list(): Promise<Share[]>;
    add(share: Pick<Share, 'itemId' | 'to' | 'access'>): Promise<Share>;
    stop(id: string): Promise<void>;
  };
  emergency: {
    get(): Promise<Emergency>;
    setDays(days: number): Promise<void>;
    /** Says no to the person who asked, or lets them in without the wait. No ends it later too. */
    answer(answer: 'no' | 'yes'): Promise<void>;
  };
  devices: {
    list(): Promise<Device[]>;
    signOut(ids: string[]): Promise<void>;
  };

  /** What only a demo can do. A real store leaves it out. */
  demo?: {
    /** Fills in the lock screen. */
    passphrase: string;
    /** The day it is in the demo, as `YYYY-MM-DD`. */
    today: string;
    /** Has the emergency contact ask for the spare key. */
    askForSpareKey(): Promise<void>;
  };
}

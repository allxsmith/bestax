/**
 * The demo's store: invented logins, in memory. It keeps nothing anywhere else,
 * so a reload puts the demo back, and nothing a visitor types outlives the page.
 *
 * It's a stand-in and no more. Nothing here is encrypted, and the passwords are
 * plain words in the page's memory. README.md ("A store of your own") says
 * what has to be there before a real password is.
 */
import {
  DEMO_PASSPHRASE,
  DEVICES,
  EMERGENCY,
  ITEMS,
  PEOPLE,
  SHARES,
  TODAY,
  type Seed,
} from './seed';
import { cutsOf } from './strength';
import {
  WrongProof,
  type ItemSummary,
  type KeyCut,
  type KeyShape,
  type VaultStore,
} from './store';

/**
 * An id that's the same for the same password, for drawing its key. It's no
 * lock: anyone could try words until one gives this id. A real store makes the
 * id from a random secret it draws at each unlock.
 */
function cutOf(password: string) {
  let hash = 2166136261;
  for (const letter of password)
    hash = Math.imul(hash ^ letter.codePointAt(0)!, 16777619) >>> 0;
  return `cut-${hash.toString(36)}`;
}

const keyFor = (password: string): KeyShape => ({
  cut: cutOf(password),
  cuts: cutsOf(password),
});

/** An item as the pages get it, its secrets left behind. */
function summaryOf({ secrets, past: _past, ...item }: Seed): ItemSummary {
  return item.kind === 'login'
    ? { ...item, key: keyFor(secrets.password ?? '') }
    : item;
}

const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z\d]+/g, '-')
    .replace(/^-|-$/g, '') || 'item';

export function createDemoStore(): VaultStore {
  let items = structuredClone(ITEMS);
  let people = structuredClone(PEOPLE);
  let shares = structuredClone(SHARES);
  let emergency = structuredClone(EMERGENCY);
  let devices = structuredClone(DEVICES);
  let isOpen = true;
  const held = new Map<string, string>();
  let count = 0;
  const listeners = new Set<() => void>();

  const changed = () => listeners.forEach(listener => listener());
  /** Everything but the lock needs an open vault, as a real store's does. */
  const needsOpen = () => {
    if (!isOpen) throw new Error('The vault is locked');
  };
  const find = (id: string) => {
    const item = items.find(each => each.id === id);
    if (!item) throw new Error('That isn’t in the vault any more');
    return item;
  };
  const idFor = (name: string) => {
    const slug = slugOf(name);
    // `new` is the page that adds one.
    const isTaken = (id: string) =>
      id === 'new' || items.some(each => each.id === id);
    if (!isTaken(slug)) return slug;
    let next = 2;
    while (isTaken(`${slug}-${next}`)) next += 1;
    return `${slug}-${next}`;
  };
  const withPassword = (password: string) =>
    items.filter(
      item => item.kind === 'login' && item.secrets.password === password
    );

  return {
    state: () => (isOpen ? 'open' : 'locked'),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async unlock(proof) {
      if ('passphrase' in proof && proof.passphrase.trim() !== DEMO_PASSPHRASE)
        throw new WrongProof();
      if (isOpen) return;
      isOpen = true;
      changed();
    },
    async lock() {
      if (!isOpen) return;
      isOpen = false;
      changed();
    },

    async items() {
      needsOpen();
      return items.map(summaryOf);
    },
    async reveal(id, field, version) {
      needsOpen();
      const item = find(id);
      const secret = version
        ? item.past?.find(each => each.version === version)?.password
        : item.secrets[field];
      if (secret === undefined)
        throw new Error('There’s nothing there to show');
      return secret;
    },
    async save(draft) {
      needsOpen();
      const old = draft.id === undefined ? undefined : find(draft.id);
      const id = old?.id ?? idFor(draft.name);
      const secrets = { ...old?.secrets };
      let item: Seed;
      if (draft.kind === 'login') {
        const { password, ...rest } = draft;
        const before = old?.kind === 'login' ? old : undefined;
        const was = before?.secrets.password;
        const isNew = password !== undefined && password !== was;
        if (isNew) {
          secrets.password = password;
          held.delete(id);
        }
        item = {
          ...rest,
          id,
          changed: TODAY,
          set: isNew ? TODAY : (before?.set ?? TODAY),
          secrets,
          past:
            isNew && before && was !== undefined
              ? [
                  {
                    version: `${id}-past-${(count += 1)}`,
                    from: before.set,
                    to: TODAY,
                    password: was,
                  },
                  ...(before.past ?? []),
                ]
              : before?.past,
        };
      } else if (draft.kind === 'card') {
        const { number, code, ...rest } = draft;
        if (number !== undefined) secrets.number = number;
        if (code !== undefined) secrets.code = code;
        item = {
          ...rest,
          id,
          hasCode: Boolean(secrets.code),
          ending: (secrets.number ?? '').replace(/\D/g, '').slice(-4),
          changed: TODAY,
          secrets,
        };
      } else {
        const { text, ...rest } = draft;
        if (text !== undefined) secrets.text = text;
        item = { ...rest, id, changed: TODAY, secrets };
      }
      items = old
        ? items.map(each => (each.id === id ? item : each))
        : [...items, item];
      changed();
      return summaryOf(item);
    },
    async remove(id) {
      needsOpen();
      find(id);
      items = items.filter(each => each.id !== id);
      shares = shares.filter(each => each.itemId !== id);
      held.delete(id);
      changed();
    },
    async history(id) {
      needsOpen();
      return (find(id).past ?? []).map(({ password, ...rest }) => ({
        ...rest,
        key: keyFor(password),
      }));
    },
    async holdNext(id, password) {
      needsOpen();
      find(id);
      held.set(id, password);
    },
    async next(id) {
      needsOpen();
      return held.get(id);
    },
    async checkup() {
      needsOpen();
      const keys = new Map<string, KeyCut>();
      for (const item of items) {
        if (item.kind !== 'login') continue;
        const password = item.secrets.password ?? '';
        const key = keys.get(password);
        if (!key)
          keys.set(password, {
            ...keyFor(password),
            since: item.set,
            items: [item.id],
          });
        else {
          key.items.push(item.id);
          if (item.set < key.since) key.since = item.set;
        }
      }
      return [...keys.values()];
    },
    async keyOf(password) {
      needsOpen();
      return {
        ...keyFor(password),
        items: withPassword(password).map(item => item.id),
      };
    },

    people: {
      async list() {
        needsOpen();
        return structuredClone(people);
      },
      async invite(who) {
        needsOpen();
        const person = {
          ...who,
          id: `person-${(count += 1)}`,
          isInvited: true,
        };
        people = [...people, person];
        changed();
        return { ...person };
      },
      async setAccess(id, access) {
        needsOpen();
        people = people.map(each =>
          each.id === id ? { ...each, access } : each
        );
        changed();
      },
      async remove(id) {
        needsOpen();
        people = people.filter(each => each.id !== id);
        shares = shares.filter(
          ({ to }) => !('personId' in to) || to.personId !== id
        );
        changed();
      },
    },
    shares: {
      async list() {
        needsOpen();
        return structuredClone(shares);
      },
      async add(share) {
        needsOpen();
        const added = {
          ...share,
          id: `share-new-${(count += 1)}`,
          since: TODAY,
          ...('link' in share.to && { ends: 'tomorrow, or once it’s opened' }),
        };
        shares = [...shares, added];
        changed();
        return { ...added };
      },
      async stop(id) {
        needsOpen();
        shares = shares.filter(each => each.id !== id);
        changed();
      },
    },
    emergency: {
      async get() {
        needsOpen();
        return structuredClone(emergency);
      },
      async setDays(days) {
        needsOpen();
        emergency = { ...emergency, days };
        changed();
      },
      async answer(answer) {
        needsOpen();
        const { asked: _asked, letIn: _letIn, ...rest } = emergency;
        emergency = answer === 'yes' ? { ...rest, letIn: TODAY } : rest;
        changed();
      },
    },
    devices: {
      async list() {
        needsOpen();
        return structuredClone(devices);
      },
      async signOut(ids) {
        needsOpen();
        devices = devices.filter(
          device => device.isThisOne || !ids.includes(device.id)
        );
        changed();
      },
    },

    demo: {
      passphrase: DEMO_PASSPHRASE,
      today: TODAY,
      async askForSpareKey() {
        needsOpen();
        emergency = { ...emergency, asked: TODAY };
        changed();
      },
    },
  };
}

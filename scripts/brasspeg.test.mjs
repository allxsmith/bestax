/**
 * Brasspeg's vault (templates/brasspeg/src/vault): what its store gives out and
 * when, which logins share a key, and the passwords its maker makes. Its
 * test/browser.mjs has what the pages do with them.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';
import { createDemoStore } from '../templates/brasspeg/src/vault/demo.ts';
import {
  flipsOf,
  LENGTHS,
  makePassword,
  RECIPES,
} from '../templates/brasspeg/src/vault/maker.ts';
import {
  DEMO_PASSPHRASE,
  ITEMS,
} from '../templates/brasspeg/src/vault/seed.ts';
import { WrongProof } from '../templates/brasspeg/src/vault/store.ts';
import { cutsOf, WEAK_CUTS } from '../templates/brasspeg/src/vault/strength.ts';
import { WORDS } from '../templates/brasspeg/src/vault/words.ts';

const secretsOf = item => [
  ...Object.values(item.secrets),
  ...(item.past ?? []).map(({ password }) => password),
];

describe('Brasspeg’s store', () => {
  it('gives out no secret in a list, a board or a history', async () => {
    const store = createDemoStore();
    const given = JSON.stringify([
      await store.items(),
      await store.checkup(),
      await store.history('thistlebrook'),
      await store.people.list(),
      await store.shares.list(),
      await store.emergency.get(),
      await store.devices.list(),
    ]);
    const secrets = ITEMS.flatMap(secretsOf);
    assert.ok(secrets.length > 20);
    // A card's short code can be part of an id, so only what's long enough.
    for (const secret of secrets.filter(each => each.length > 4))
      assert.ok(!given.includes(JSON.stringify(secret).slice(1, -1)), secret);
  });

  it('gives a secret only by name, and the older ones by version', async () => {
    const store = createDemoStore();
    assert.equal(
      await store.reveal('thistlebrook', 'password'),
      ITEMS.find(({ id }) => id === 'thistlebrook').secrets.password
    );
    const [newest] = await store.history('thistlebrook');
    assert.equal(
      await store.reveal('thistlebrook', 'password', newest.version),
      'hollow-Ferry-4-mint-oar'
    );
    await assert.rejects(store.reveal('thistlebrook', 'number'));
    await assert.rejects(store.reveal('nobody', 'password'));
  });

  it('answers nothing while it’s locked, and opens to its own passphrase only', async () => {
    const store = createDemoStore();
    await store.lock();
    assert.equal(store.state(), 'locked');
    for (const ask of [
      () => store.items(),
      () => store.checkup(),
      () => store.keyOf('x'),
      () => store.reveal('thistlebrook', 'password'),
      () => store.save({ id: 'thistlebrook', name: 'x' }),
      () => store.remove('thistlebrook'),
      () => store.history('thistlebrook'),
      () => store.people.list(),
      () => store.shares.list(),
      () => store.emergency.get(),
      () => store.devices.list(),
      () => store.demo.askForSpareKey(),
    ])
      await assert.rejects(ask(), /locked/, String(ask));
    await assert.rejects(store.unlock({ passphrase: 'password' }), WrongProof);
    assert.equal(store.state(), 'locked');
    await store.unlock({ passphrase: DEMO_PASSPHRASE });
    assert.equal(store.state(), 'open');
  });

  it('hangs logins with one password on one key, and nothing else', async () => {
    const keys = await createDemoStore().checkup();
    const logins = ITEMS.filter(({ kind }) => kind === 'login');
    assert.equal(logins.length, 18);
    assert.equal(keys.length, 14);
    assert.equal(new Set(keys.map(({ cut }) => cut)).size, keys.length);
    for (const key of keys) {
      const passwords = key.items.map(
        id => logins.find(each => each.id === id).secrets.password
      );
      assert.equal(new Set(passwords).size, 1);
    }
    assert.deepEqual(
      keys
        .filter(({ items }) => items.length > 1)
        .map(({ items }) => items.length)
        .sort(),
      [2, 4]
    );
  });

  it('holds a password on its way through a lock, until it goes in', async () => {
    const store = createDemoStore();
    assert.equal(await store.next('hemlark'), undefined);
    await store.holdNext('hemlark', 'amber-9-quill');
    await store.lock();
    await assert.rejects(store.next('hemlark'), /locked/);
    await store.unlock({ passkey: true });
    assert.equal(await store.next('hemlark'), 'amber-9-quill');
    const login = (await store.items()).find(({ id }) => id === 'hemlark');
    await store.save({ ...login, password: 'amber-9-quill' });
    assert.equal(await store.next('hemlark'), undefined);
  });

  it('says whether a card has its code', async () => {
    const store = createDemoStore();
    const card = { kind: 'card', name: 'Spare', folder: 'Money', tags: [] };
    const bare = await store.save({ ...card, number: '0000 0000 0000 0009' });
    assert.equal(bare.hasCode, false);
    const whole = await store.save({ ...card, number: '0009', code: '018' });
    assert.equal(whole.hasCode, true);
  });

  it('keeps the old password when a new one goes in, and no other time', async () => {
    const store = createDemoStore();
    const [login] = (await store.items()).filter(({ id }) => id === 'hemlark');
    const draft = { ...login };
    for (const made of ['key', 'set', 'changed']) delete draft[made];
    const old = await store.reveal('hemlark', 'password');

    await store.save({ ...draft, name: 'Hemlark too' });
    assert.equal((await store.history('hemlark')).length, 0);
    assert.equal(await store.reveal('hemlark', 'password'), old);

    const saved = await store.save({ ...draft, password: 'amber-9-quill' });
    assert.notEqual(saved.key.cut, login.key.cut);
    const [past] = await store.history('hemlark');
    assert.equal(past.key.cut, login.key.cut);
    assert.equal(await store.reveal('hemlark', 'password', past.version), old);
    const { items } = await store.keyOf(old);
    assert.deepEqual(items.length, 3);
    assert.ok(!items.includes('hemlark'));
  });

  it('gives each new item an address of its own', async () => {
    const store = createDemoStore();
    const draft = {
      kind: 'note',
      name: 'New',
      folder: 'Home',
      tags: [],
      isFavorite: false,
      isHousehold: false,
      about: '',
      text: 'x',
    };
    const first = await store.save(draft);
    const second = await store.save(draft);
    // `new` is the address of the page that adds one.
    assert.equal(first.id, 'new-2');
    assert.equal(second.id, 'new-3');
  });

  it('takes a person’s shares away with them, and an item’s with it', async () => {
    const store = createDemoStore();
    const before = await store.shares.list();
    const jules = before.find(({ to }) => 'personId' in to);
    await store.people.remove(jules.to.personId);
    assert.ok(
      !(await store.shares.list()).some(
        ({ to }) => to.personId === jules.to.personId
      )
    );
    const link = before.find(({ to }) => 'link' in to);
    await store.remove(link.itemId);
    assert.ok(
      !(await store.shares.list()).some(({ itemId }) => itemId === link.itemId)
    );
  });

  it('lends the spare key only after an answer, and takes it back', async () => {
    const store = createDemoStore();
    await store.demo.askForSpareKey();
    assert.ok((await store.emergency.get()).asked);
    await store.emergency.answer('no');
    const no = await store.emergency.get();
    assert.ok(!no.asked && !no.letIn);
    await store.demo.askForSpareKey();
    await store.emergency.answer('yes');
    const yes = await store.emergency.get();
    assert.ok(yes.letIn && !yes.asked);
  });

  it('never signs out the device it’s on', async () => {
    const store = createDemoStore();
    const all = await store.devices.list();
    await store.devices.signOut(all.map(({ id }) => id));
    const left = await store.devices.list();
    assert.deepEqual(
      left.map(({ isThisOne }) => isThisOne),
      [true]
    );
  });
});

describe('Brasspeg’s cuts', () => {
  it('goes from 1 to 9, the same each time', () => {
    for (const password of ['', 'a', 'password', '123456789', 'x'.repeat(40)])
      assert.ok(cutsOf(password) <= WEAK_CUTS, password);
    assert.equal(cutsOf('copper-Lantern-drift-7-acorn-quay'), 9);
  });
});

describe('Brasspeg’s maker', () => {
  it('has as many words as it says, each its own and easy to type', () => {
    assert.equal(WORDS.length, 1024);
    assert.equal(new Set(WORDS).size, WORDS.length);
    for (const word of WORDS) assert.match(word, /^[a-z]{3,}$/);
  });

  it('makes what the recipe asks for, at every length', () => {
    for (const recipe of Object.values(RECIPES)) {
      const { min, max } = LENGTHS[recipe.kind];
      for (let length = min; length <= max; length += 1) {
        const password = makePassword({ ...recipe, length });
        if (recipe.kind === 'words') {
          const parts = password.split('-');
          const words = parts.filter(part => /^[a-z]+$/i.test(part));
          assert.equal(words.length, length);
          assert.equal(parts.length, length + 1);
          assert.equal(words.filter(word => /^[A-Z]/.test(word)).length, 1);
          for (const word of words)
            assert.ok(WORDS.includes(word.toLowerCase()), word);
          // A digit first or last is where people put them.
          assert.match(password, /^[a-z].*[a-z]$/i);
        } else {
          assert.equal(password.length, length);
          if (recipe.kind === 'numbers') assert.match(password, /^\d+$/);
          else
            for (const has of [/[a-z]/, /[A-Z]/, /\d/, /[^a-z\d]/i])
              assert.match(password, has);
        }
      }
    }
  });

  it('leaves out what you turned off', () => {
    const plain = makePassword({
      ...RECIPES.words,
      hasCapital: false,
      hasNumber: false,
      hasHyphens: false,
    });
    assert.match(plain, /^[a-z]+$/);
    const letters = makePassword({
      ...RECIPES.letters,
      hasCapitals: false,
      hasNumbers: false,
      hasSymbols: false,
    });
    assert.match(letters, /^[a-km-np-z]+$/);
  });

  it('counts ten coin flips a word', () => {
    assert.equal(flipsOf(RECIPES.words), 50);
    assert.equal(flipsOf({ kind: 'numbers', length: 6 }), 20);
  });
});

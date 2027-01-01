/**
 * lib/demo-storage.mjs keeps two live demos on one host apart: what each
 * keeps goes by its own name, and its template's code can't tell. The browser
 * here is a stand-in with one store behind every page of a host, as a real
 * one has. The auth kit's `folder` browser test runs the script in Chromium.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { describe, it } from 'vitest';
import { separateStorage, withDemoStorage } from './lib/demo-storage.mjs';
import { trackedTemplates } from './lib/templates.mjs';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));

/** What a host keeps, for all its pages. */
const host = () => ({ kept: new Map(), databases: new Map(), asked: [] });

/** A page of `shared`, with the browser's own classes, unchanged. */
function pageOf(shared, { older = false } = {}) {
  class Storage {
    getItem(name) {
      return shared.kept.get(name) ?? null;
    }
    setItem(name, value) {
      shared.kept.set(name, String(value));
    }
    removeItem(name) {
      shared.kept.delete(name);
    }
    key(index) {
      return [...shared.kept.keys()][index] ?? null;
    }
    clear() {
      shared.kept.clear();
    }
    get length() {
      return shared.kept.size;
    }
  }
  class IDBFactory {
    open(name, ...version) {
      shared.databases.set(name, version[0] ?? 1);
      return [name, ...version];
    }
    deleteDatabase(name) {
      shared.databases.delete(name);
      return name;
    }
  }
  class BroadcastChannel {
    constructor(name) {
      this.name = name;
    }
  }
  class LockManager {
    request(name, ...rest) {
      shared.asked.push(name);
      return rest.at(-1)();
    }
  }
  if (!older) {
    IDBFactory.prototype.databases = async () =>
      [...shared.databases].map(([name, version]) => ({ name, version }));
  }
  class StorageEvent extends Event {
    constructor(type, change) {
      super(type);
      Object.assign(this, change);
    }
  }
  // A browser has each store behind a getter, which throws where the visitor
  // blocks storage.
  const stores = { localStorage: new Storage(), sessionStorage: new Storage() };
  class Window extends EventTarget {
    get sessionStorage() {
      if (shared.blocked) throw new Error('blocked');
      return stores.sessionStorage;
    }
  }
  const page = new Window();
  Object.defineProperty(page, 'localStorage', {
    configurable: true,
    get: () => stores.localStorage,
  });
  return Object.assign(page, {
    stores,
    Storage,
    IDBFactory,
    StorageEvent,
    ...(older ? {} : { BroadcastChannel, LockManager }),
    indexedDB: new IDBFactory(),
    locks: new LockManager(),
  });
}

const demo = (shared, slug, options) => {
  const page = pageOf(shared, options);
  separateStorage(page, `${slug}:`);
  return page;
};

describe("a demo's saved data", () => {
  it('is its own, by the names its template wrote', () => {
    const shared = host();
    const [crm, gym] = [demo(shared, 'crm'), demo(shared, 'gym')];
    crm.localStorage.setItem('theme', 'dark');
    crm.localStorage.setItem('draft', 'x');
    gym.localStorage.setItem('theme', 'light');
    assert.equal(crm.localStorage.getItem('theme'), 'dark');
    assert.equal(gym.localStorage.getItem('theme'), 'light');
    assert.equal(gym.localStorage.getItem('draft'), null);
    assert.equal(crm.localStorage.length, 2);
    assert.deepEqual(
      [0, 1, 2].map(i => crm.localStorage.key(i)),
      ['theme', 'draft', null]
    );
    assert.deepEqual(
      [...shared.kept.keys()],
      ['crm:theme', 'crm:draft', 'gym:theme']
    );
  });

  it("goes without another's", () => {
    const shared = host();
    const [crm, gym] = [demo(shared, 'crm'), demo(shared, 'gym')];
    for (const page of [crm, gym]) {
      page.localStorage.setItem('theme', 'dark');
      page.localStorage.setItem('draft', 'x');
    }
    crm.localStorage.removeItem('theme');
    assert.deepEqual(
      [...shared.kept.keys()],
      ['crm:draft', 'gym:theme', 'gym:draft']
    );
    gym.localStorage.clear();
    assert.deepEqual([...shared.kept.keys()], ['crm:draft']);
  });

  it('is its own in databases, channels and locks too', async () => {
    const shared = host();
    const [crm, gym] = [demo(shared, 'crm'), demo(shared, 'gym')];
    assert.deepEqual(crm.indexedDB.open('api', 3), ['crm:api', 3]);
    // No version is not the same as an undefined one, which a browser refuses.
    assert.deepEqual(gym.indexedDB.open('api'), ['gym:api']);
    assert.deepEqual(await crm.indexedDB.databases(), [
      { name: 'api', version: 3 },
    ]);
    crm.indexedDB.deleteDatabase('api');
    assert.deepEqual([...shared.databases.keys()], ['gym:api']);
    assert.equal(new crm.BroadcastChannel('mail').name, 'crm:mail');
    assert.equal(
      crm.locks.request('refresh', () => 'held'),
      'held'
    );
    assert.deepEqual(shared.asked, ['crm:refresh']);
  });

  it('works in a browser without the newer of those', () => {
    const page = demo(host(), 'crm', { older: true });
    assert.deepEqual(page.indexedDB.open('api'), ['crm:api']);
    assert.equal(page.indexedDB.databases, undefined);
    assert.equal(page.BroadcastChannel, undefined);
  });
});

describe("another tab's change", () => {
  // An event a script sends isn't trusted, so the browser's is stood in for
  // by a listener called with one that says it is.
  const hear = change => {
    const page = pageOf(host());
    let fromBrowser;
    const add = page.addEventListener.bind(page);
    page.addEventListener = (type, listener, capture) => {
      fromBrowser = listener;
      assert.equal(capture, true);
      add(type, listener, capture);
    };
    separateStorage(page, 'crm:');
    const heard = [];
    add('storage', ({ key, newValue }) => heard.push([key, newValue]));
    let stopped = false;
    fromBrowser({
      isTrusted: true,
      stopImmediatePropagation: () => (stopped = true),
      ...change,
    });
    assert.ok(stopped, "the browser's own event goes no further");
    return heard;
  };

  it("is heard by the template's own name for it", () => {
    assert.deepEqual(hear({ key: 'crm:theme', newValue: 'dark' }), [
      ['theme', 'dark'],
    ]);
  });

  it('names the store the page has', () => {
    const page = pageOf(host());
    let fromBrowser;
    const add = page.addEventListener.bind(page);
    page.addEventListener = (_, listener) => (fromBrowser = listener);
    separateStorage(page, 'crm:');
    let area;
    add('storage', event => (area = event.storageArea));
    fromBrowser({
      isTrusted: true,
      stopImmediatePropagation: () => {},
      key: 'crm:theme',
      storageArea: page.stores.localStorage,
    });
    assert.equal(area, page.localStorage);
  });

  it("isn't heard when it's another demo's, or the whole host's", () => {
    assert.deepEqual(hear({ key: 'gym:theme', newValue: 'dark' }), []);
    assert.deepEqual(hear({ key: null, newValue: null }), []);
  });
});

describe('a store read as an object', () => {
  it("has the demo's own names as properties, and no other's", () => {
    const shared = host();
    const [crm, gym] = [demo(shared, 'crm'), demo(shared, 'gym')];
    crm.localStorage.theme = 'dark';
    gym.localStorage.setItem('draft', 'x');
    assert.deepEqual([...shared.kept.keys()], ['crm:theme', 'gym:draft']);
    assert.equal(crm.localStorage.theme, 'dark');
    assert.equal(crm.localStorage.draft, undefined);
    assert.deepEqual({ ...crm.localStorage }, { theme: 'dark' });
    assert.deepEqual(Object.keys(gym.localStorage), ['draft']);
    assert.ok('theme' in crm.localStorage);
    assert.ok('getItem' in crm.localStorage);
    assert.ok(!('draft' in crm.localStorage));
    assert.ok(!Object.hasOwn(crm.localStorage, 'draft'));
    delete crm.localStorage.draft;
    delete crm.localStorage.theme;
    Object.defineProperty(gym.localStorage, 'theme', { value: 'light' });
    assert.deepEqual([...shared.kept.keys()], ['gym:draft', 'gym:theme']);
  });

  it('is still a Storage, and the same one each time', () => {
    const crm = demo(host(), 'crm');
    assert.ok(crm.localStorage instanceof crm.Storage);
    assert.equal(crm.localStorage, crm.localStorage);
    assert.equal(crm.localStorage[Symbol.toStringTag], undefined);
    crm.sessionStorage.setItem('step', '2');
    assert.equal(
      crm.Storage.prototype.getItem.call(crm.stores.sessionStorage, 'step'),
      '2'
    );
  });

  it('still throws where the visitor blocks storage', () => {
    const crm = demo({ ...host(), blocked: true }, 'crm');
    assert.throws(() => crm.sessionStorage, /blocked/);
    crm.localStorage.setItem('theme', 'dark');
  });
});

describe('the templates in this checkout', () => {
  /**
   * Whether a template's or a block's file can be code a page runs: anything
   * but its test/ folder and the build's config beside its package.json.
   */
  const readable = path =>
    /\.(?:html|[cm]?[jt]sx?)$/.test(path) &&
    !/^templates\/(?:_\w+\/)?[^/]+\/(?:test\/|[^/]+\.config\.\w+$)/.test(path);
  /** What `code` keeps where the script doesn't reach, comments aside. */
  const shares = code =>
    code
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
      .match(
        /\bnew (?:[\w$]+\.)*(?:Shared)?Worker\(|\bcaches\.\w+|\bdocument\.cookie\b|\bcookieStore\b|\bstorage\.getDirectory\b/g
      ) ?? [];

  it('would be caught at it, in a script of the page too', () => {
    assert.deepEqual(
      shares('<script>\n  // document.cookie\n  document.cookie = "a=1";'),
      ['document.cookie']
    );
    for (const code of [
      'new Worker(url)',
      'new SharedWorker(url)',
      'new window.Worker(url)',
      'new self.SharedWorker(url)',
      'await caches.open("x")',
      'cookieStore.get("x")',
      'navigator.storage.getDirectory()',
    ]) {
      assert.equal(shares(code).length, 1, code);
    }
  });

  it('are read wherever a page has code', () => {
    for (const path of ['index.html', 'src/theme.config.ts', 'src/test/a.ts']) {
      assert.ok(readable(`templates/crm/${path}`), path);
      assert.ok(readable(`templates/_blocks/waitlist/${path}`), path);
    }
    for (const path of ['crm/vite.config.ts', 'crm/test/browser.mjs']) {
      assert.ok(!readable(`templates/${path}`), path);
    }
    assert.ok(!readable('templates/_blocks/waitlist/test/browser.mjs'));
  });

  it('keep nothing the script leaves alone', () => {
    const found = trackedTemplates(REPO)
      .filter(readable)
      .flatMap(path =>
        shares(readFileSync(join(REPO, path), 'utf8')).map(
          use => `${path}: ${use}`
        )
      );
    assert.deepEqual(
      found,
      [],
      'a demo shares these with every other on its host: keep it in localStorage or IndexedDB, or teach lib/demo-storage.mjs to keep it apart'
    );
  });
});

describe("a demo's page", () => {
  const PAGE =
    '<!doctype html>\n<html>\n  <head lang="en">\n    <script>theme()</script>\n  </head>\n</html>';

  it('runs the script before anything of its own', () => {
    const html = withDemoStorage(PAGE, 'crm');
    const scripts = html
      .split('<script>')
      .slice(1)
      .map(rest => rest.slice(0, rest.indexOf('</script>')));
    assert.equal(scripts.length, 2);
    assert.equal(scripts[1], 'theme()');
    // As written into the page, with nothing of this module in reach.
    const shared = host();
    const window = pageOf(shared);
    vm.runInNewContext(scripts[0], { window });
    window.localStorage.setItem('theme', 'dark');
    assert.deepEqual([...shared.kept.keys()], ['crm:theme']);
  });

  it('is refused with no head, or a name that is no slug', () => {
    assert.throws(() => withDemoStorage('<p>hi</p>', 'crm'), /no <head>/);
    assert.throws(() => withDemoStorage(PAGE, "a'b"), /not a slug/);
  });
});

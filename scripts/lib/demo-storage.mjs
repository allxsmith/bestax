/**
 * Keeps the templates' live demos apart on one host. The demos are to be
 * folders of one address, and a browser gives every page of a host one
 * localStorage, one IndexedDB and the rest. Two demos would share an app's
 * color scheme, and signing in to one would sign a visitor out of another,
 * since the auth kit's mock API keeps its session there.
 *
 * So a demo's build gets this script, ahead of everything else its page runs.
 * It puts the demo's name in front of what the page keeps, and takes it off
 * again as the page reads it, so the template's own code sees the names it
 * wrote. It goes into the demo's build alone (withDemoStorage), never into
 * the project a visitor gets, which has a host, or a part of one, to itself.
 *
 * Passkeys are the one thing a page can't rename. The browser ties them to
 * the host, so the auth kit names the app on each one, and never tells the
 * browser to forget one it doesn't know (`isInFolder` in the kit's
 * address.ts).
 *
 * It imports nothing.
 */

/**
 * Puts `prefix` in front of the names `page`, a window, keeps things under.
 * It runs in a visitor's browser, written out as its own source, so it uses
 * nothing from this module.
 */
export function separateStorage(page, prefix) {
  const storage = page.Storage.prototype;
  const { getItem, setItem, removeItem, key: keyAt } = storage;
  const count = Object.getOwnPropertyDescriptor(storage, 'length').get;
  const stripped = name => name.slice(prefix.length);
  /** The names this demo keeps in `area`, as the template wrote them. */
  const own = area => {
    const names = [];
    for (let i = 0; i < count.call(area); i++) {
      const name = keyAt.call(area, i);
      if (name.startsWith(prefix)) names.push(stripped(name));
    }
    return names;
  };
  storage.getItem = function (name) {
    return getItem.call(this, prefix + name);
  };
  storage.setItem = function (name, value) {
    setItem.call(this, prefix + name, value);
  };
  storage.removeItem = function (name) {
    removeItem.call(this, prefix + name);
  };
  storage.key = function (index) {
    return own(this)[index] ?? null;
  };
  storage.clear = function () {
    for (const name of own(this)) removeItem.call(this, prefix + name);
  };
  Object.defineProperty(storage, 'length', {
    configurable: true,
    get() {
      return own(this).length;
    },
  });
  // Another tab's change reaches every page of the host. A page hears only
  // its own demo's, by the name the template wrote. This listener is the
  // first, so it stops the browser's event before the template's hear it.
  page.addEventListener(
    'storage',
    event => {
      if (!event.isTrusted) return;
      event.stopImmediatePropagation();
      if (!event.key?.startsWith(prefix)) return;
      page.dispatchEvent(
        new page.StorageEvent('storage', {
          key: stripped(event.key),
          oldValue: event.oldValue,
          newValue: event.newValue,
          storageArea: event.storageArea,
          url: event.url,
        })
      );
    },
    true
  );

  const databases = page.IDBFactory.prototype;
  const { open, deleteDatabase, databases: list } = databases;
  databases.open = function (name, ...version) {
    return open.call(this, prefix + name, ...version);
  };
  databases.deleteDatabase = function (name) {
    return deleteDatabase.call(this, prefix + name);
  };
  // Firefox was late to it, so an older one may lack it.
  if (list) {
    databases.databases = async function () {
      return (await list.call(this))
        .filter(({ name }) => name.startsWith(prefix))
        .map(({ name, version }) => ({ name: stripped(name), version }));
    };
  }

  const { BroadcastChannel, LockManager } = page;
  if (BroadcastChannel) {
    page.BroadcastChannel = class extends BroadcastChannel {
      constructor(name) {
        super(prefix + name);
      }
    };
  }
  if (LockManager) {
    const { request } = LockManager.prototype;
    LockManager.prototype.request = function (name, ...rest) {
      return request.call(this, prefix + name, ...rest);
    };
  }
}

/**
 * A demo's `index.html` with the script in it, first in its head, for the
 * template `slug`. A page with no `<head>` tag fails, since the script would
 * be missing without a word.
 */
export function withDemoStorage(html, slug) {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`"${slug}" is not a slug`);
  const head = /<head(?:\s[^>]*)?>/i;
  if (!head.test(html)) throw new Error(`${slug}'s index.html has no <head>`);
  const script = `<script>(${separateStorage})(window, '${slug}:');</script>`;
  return html.replace(head, tag => `${tag}\n    ${script}`);
}

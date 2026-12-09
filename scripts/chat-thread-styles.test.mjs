/**
 * What ChatThread's partial, `bestax-ai/src/scss/ai/_chatthread.scss`, has to
 * do in the stylesheets the AI kit ships, read from its builds: the plain
 * `bestax-ai.css` and the prefixed `versions/bestax-ai-prefixed.css`. The
 * component's own tests run in jsdom, which applies no stylesheet, so the
 * rules that keep the jump button usable are held here:
 *
 * - The part that scrolls stacks the messages on their own (`isolation`), so
 *   a message that sets a z-index of its own can't cover the jump button,
 *   which comes after it.
 * - The jump button sits over them, at its registered z-index.
 * - The focus ring the thread takes from ScrollArea is drawn just inside its
 *   edge, where a panel that clips its overflow can't cut it off.
 *
 * It needs the kit built, and asserts that rather than skipping.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'vitest';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const DIST = join(REPO, 'bestax-ai', 'dist');

const SHEETS = {
  plain: { file: 'bestax-ai.css', prefix: '' },
  prefixed: { file: 'versions/bestax-ai-prefixed.css', prefix: 'bestax-' },
};

/**
 * Each style rule in a built sheet, as its selector and its declarations,
 * whatever at-rule it sits in.
 *
 * @param {string} css
 * @returns {{ selector: string, declarations: Record<string, string> }[]}
 */
function rulesOf(css) {
  const rules = [];
  const body = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of body.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const declarations = {};
    for (const declaration of match[2].split(';')) {
      const at = declaration.indexOf(':');
      if (at < 0) continue;
      declarations[declaration.slice(0, at).trim()] = declaration
        .slice(at + 1)
        .trim();
    }
    rules.push({
      selector: match[1].trim().replace(/\s+/g, ' '),
      declarations,
    });
  }
  return rules;
}

/** The declarations of the rule whose selector is `selector`, merged. */
function declarationsOf(css, selector) {
  const found = rulesOf(css).filter(rule => rule.selector === selector);
  assert.ok(found.length > 0, `no rule for ${selector}`);
  return Object.assign({}, ...found.map(rule => rule.declarations));
}

describe("ChatThread's styles, in the kit's built sheets", () => {
  for (const [name, { file, prefix }] of Object.entries(SHEETS)) {
    const p = prefix;
    const read = () => {
      const path = join(DIST, file);
      assert.ok(
        existsSync(path),
        `${path} is absent. Build the kit first: ` +
          '`pnpm exec turbo run build --filter=@allxsmith/bestax-ai`, or the ' +
          'whole gate with `pnpm all`.'
      );
      return readFileSync(path, 'utf8');
    };

    it(`stacks the messages on their own, under the jump button (${name})`, () => {
      const css = read();
      const frame = declarationsOf(
        css,
        `.${p}chat-thread>.${p}scroll-area.${p}chat-thread-scroll`
      );
      assert.equal(frame.isolation, 'isolate');
      const jump = declarationsOf(css, `.${p}button.${p}chat-thread-jump`);
      assert.equal(jump.position, 'absolute');
      assert.equal(jump['z-index'], 'var(--bulma-chat-thread-jump-z-index)');
    });

    it(`draws the focus ring just inside the thread's edge (${name})`, () => {
      const ring = declarationsOf(
        read(),
        `.${p}chat-thread>.${p}scroll-area.${p}chat-thread-scroll:has(>.${p}scroll-area-viewport:focus-visible)`
      );
      assert.equal(ring['outline-offset'], '-2px');
    });
  }
});

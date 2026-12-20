/**
 * Holds the homepage half of the `listings-sync` conformance rule to which
 * API pages it asks a homepage card of. The rule reads the real docs tree, so
 * its predicate is tested on its own: a category it exempts by mistake lets
 * a new component miss the homepage with the check green.
 */
import { test } from 'vitest';
import assert from 'node:assert/strict';

import { needsHomepageCard } from './check-conformance.mjs';

test('a library component needs a homepage card', () => {
  for (const cat of ['elements', 'components', 'columns', 'grid', 'layout']) {
    assert.equal(needsHomepageCard(cat, 'Widget', `${cat}/widget.md`), true);
  }
});

test('a chart or an AI kit page needs one', () => {
  assert.equal(
    needsHomepageCard('charts', 'BarChart', 'charts/barchart.md'),
    true
  );
  assert.equal(needsHomepageCard('ai', 'Markdown', 'ai/markdown.md'), true);
  assert.equal(needsHomepageCard('ai', 'useChat', 'ai/usechat.md'), true);
});

test("the AI kit's overview, form controls and helpers need none", () => {
  // The overview documents no export, and the AI kit card stands for it.
  assert.equal(needsHomepageCard('ai', 'AI kit', 'ai/overview.md'), false);
  assert.equal(needsHomepageCard('form', 'Input', 'form/input.md'), false);
  assert.equal(
    needsHomepageCard('helpers', 'Theme', 'helpers/theme.md'),
    false
  );
});

test('the overview is exempt by its path, not its title', () => {
  assert.equal(
    needsHomepageCard('components', 'AI kit', 'components/aikit.md'),
    true
  );
});

test('a plural group container needs none, in any category', () => {
  assert.equal(
    needsHomepageCard('components', 'Avatars', 'components/avatars.md'),
    false
  );
  assert.equal(
    needsHomepageCard('components', 'Avatar', 'components/avatar.md'),
    true
  );
});

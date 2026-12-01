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
    assert.equal(needsHomepageCard(cat, 'Widget'), true, cat);
  }
});

test('charts, the AI kit, form controls and helpers need none', () => {
  // The charts and the AI kit are packages of their own, and the homepage
  // lists the library's components.
  assert.equal(needsHomepageCard('charts', 'BarChart'), false);
  assert.equal(needsHomepageCard('ai', 'AI kit'), false);
  assert.equal(needsHomepageCard('form', 'Input'), false);
  assert.equal(needsHomepageCard('helpers', 'Theme'), false);
});

test('a plural group container needs none, in any category', () => {
  assert.equal(needsHomepageCard('components', 'Avatars'), false);
  assert.equal(needsHomepageCard('components', 'Avatar'), true);
});

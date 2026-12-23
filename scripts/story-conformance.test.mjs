/**
 * Holds the story rules of `check:conformance` (`story-per-component`,
 * `autodocs-tag`, and the stories half of `inline-style`) to the packages they
 * read: every package in API_PACKAGES, the charts and the AI kit beside the
 * library. Each
 * runs on a temporary tree, so a rule that stops reading a package fails here
 * rather than passing with nothing checked.
 */
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'vitest';
import assert from 'node:assert/strict';

import {
  checkAutodocsTag,
  checkStoryPerComponent,
  countInlineStyles,
} from './check-conformance.mjs';

async function tree(files) {
  const root = await mkdtemp(join(tmpdir(), 'story-conformance-'));
  for (const [path, text] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), text);
  }
  return root;
}

const STORY = "export default { title: 'X', tags: ['autodocs'] };\n";

// The barrels, shaped as the real ones are: the charts export their
// components from `./charts/<Name>` and their shared types from `./types`,
// the AI kit's from `./ai/<Name>`, and the forms package's from
// `./forms/<Name>`, its hooks by name.
const BARRELS = {
  'bulma-ui/src/index.ts': [
    "export * from './elements/Button';",
    "export * from './form/InputBase';",
  ].join('\n'),
  'bestax-charts/src/index.ts': [
    "export * from './charts/BarChart';",
    "export * from './charts/LineChart';",
    "export type { ChartBaseProps } from './types';",
  ].join('\n'),
  'bestax-ai/src/index.ts': "export * from './ai/Markdown';",
  'bestax-forms/src/index.ts': [
    "export * from './forms/Form';",
    "export { useForm } from './forms/useForm';",
  ].join('\n'),
};

test('every component a barrel exports needs a story beside it, in each package', async () => {
  const root = await tree({
    ...BARRELS,
    'bulma-ui/src/elements/Button.tsx': '',
    'bestax-charts/src/charts/BarChart.tsx': '',
    'bestax-charts/src/charts/BarChart.stories.tsx': STORY,
    'bestax-charts/src/charts/LineChart.tsx': '',
    // Not in the barrel as components, so they need no story.
    'bestax-charts/src/internal/ChartFrame.tsx': '',
    'bestax-charts/src/types.ts': '',
    'bestax-ai/src/ai/Markdown.tsx': '',
    'bestax-forms/src/forms/Form.tsx': '',
    // A hook is a `.ts` module, and needs no story.
    'bestax-forms/src/forms/useForm.ts': '',
  });
  const violations = await checkStoryPerComponent(root);
  assert.equal(violations.length, 4, violations.join('\n'));
  assert.match(
    violations[0],
    /^bulma-ui\/src\/elements\/Button\.tsx has no story\. Add bulma-ui\/src\/elements\/Button\.stories\.tsx/
  );
  assert.match(
    violations[1],
    /^bestax-charts\/src\/charts\/LineChart\.tsx has no story\. Add bestax-charts\/src\/charts\/LineChart\.stories\.tsx/
  );
  assert.match(
    violations[2],
    /^bestax-ai\/src\/ai\/Markdown\.tsx has no story\. Add bestax-ai\/src\/ai\/Markdown\.stories\.tsx/
  );
  assert.match(
    violations[3],
    /^bestax-forms\/src\/forms\/Form\.tsx has no story\. Add bestax-forms\/src\/forms\/Form\.stories\.tsx/
  );
});

test('a story without autodocs fails in either package', async () => {
  const root = await tree({
    'bulma-ui/src/elements/Button.stories.tsx': STORY,
    'bulma-ui/src/elements/Box.stories.tsx':
      "export default { title: 'Box' };\n",
    'bestax-charts/src/charts/BarChart.stories.tsx': STORY,
    'bestax-charts/src/charts/LineChart.stories.tsx':
      "export default { title: 'Charts/LineChart', tags: ['test'] };\n",
  });
  const violations = await checkAutodocsTag(root);
  assert.deepEqual(
    violations.map(v => v.slice(0, v.indexOf(' '))),
    [
      'bulma-ui/src/elements/Box.stories.tsx',
      'bestax-charts/src/charts/LineChart.stories.tsx',
    ]
  );
  assert.match(violations[1], /is missing `tags: \['autodocs'\]`/);
});

test('inline styles are counted in every package and the docs', async () => {
  const root = await tree({
    'bulma-ui/src/elements/Button.stories.tsx': '<a style={{ x: 1 }} />\n',
    'bestax-charts/src/charts/BarChart.stories.tsx':
      '<a style={{ x: 1 }} /><b style={{ y: 2 }} />\n',
    'bestax-charts/src/charts/BarChart.tsx': '<a style={{ x: 1 }} />\n',
    'docs/docs/api/charts/barchart.md': '<a style={{ x: 1 }} />\n',
    'bestax-charts/src/charts/LineChart.stories.tsx': STORY,
  });
  assert.deepEqual(await countInlineStyles(root), {
    'bulma-ui/src/elements/Button.stories.tsx': 1,
    'bestax-charts/src/charts/BarChart.stories.tsx': 2,
    'docs/docs/api/charts/barchart.md': 1,
  });
});

test('a package with no source yet is read as having no stories', async () => {
  const root = await tree({
    'bulma-ui/src/elements/Button.stories.tsx': STORY,
  });
  assert.deepEqual(await checkAutodocsTag(root), []);
  assert.deepEqual(await countInlineStyles(root), {});
});

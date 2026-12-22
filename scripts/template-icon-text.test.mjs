/**
 * How a template or a part gives an IconText its icon (#2844). IconText wraps
 * its children in one span, so an `<Icon>` written as a child shares a line
 * box with the words: a wrapped line starts under the icon, no gap keeps the
 * two apart, and a line can break between them. `iconProps` draws the icon as
 * an item of its own beside the words.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, it } from 'vitest';
import { trackedTemplates } from './lib/templates.mjs';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));

/**
 * Files that still lead with a child icon because an open pull request holds
 * them. Convert one and its line goes: the test fails on a line with nothing
 * left to excuse.
 */
const PENDING = [
  'templates/_blocks/pricing/src/index.tsx', // #3058
  'templates/saas-launch/src/composites/FeatureVisuals.tsx', // #2986
  'templates/saas-launch/src/composites/ProductPreview.tsx', // #2986
];

/** The line of each IconText in `source` whose first child is an Icon. */
function childIcons(path, source) {
  const file = ts.createSourceFile(
    path,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  const lines = [];
  const visit = node => {
    if (
      ts.isJsxElement(node) &&
      node.openingElement.tagName.getText() === 'IconText'
    ) {
      const first = node.children.find(
        child => !(ts.isJsxText(child) && child.containsOnlyTriviaWhiteSpaces)
      );
      const tag = first && (first.openingElement ?? first).tagName?.getText();
      if (tag === 'Icon' || tag === 'IconText.Icon') {
        const { line } = file.getLineAndCharacterOfPosition(node.getStart());
        lines.push(line + 1);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return lines;
}

describe('IconText in the templates and parts', () => {
  it('takes its icon through iconProps, never as its first child', () => {
    const found = new Map(
      trackedTemplates(REPO)
        .filter(path => path.endsWith('.tsx'))
        .map(path => [path, readFileSync(join(REPO, path), 'utf8')])
        .filter(([, source]) => source.includes('IconText'))
        .map(([path, source]) => [path, childIcons(path, source)])
        .filter(([, lines]) => lines.length > 0)
    );
    const wrong = [...found]
      .filter(([path]) => !PENDING.includes(path))
      .flatMap(([path, lines]) => lines.map(line => `${path}:${line}`));
    assert.deepEqual(
      wrong,
      [],
      `${wrong.join(', ')} write an Icon as IconText's first child; ` +
        'pass it as iconProps, with display="inline-flex" and flexWrap="nowrap" so its words wrap beside it'
    );
    assert.deepEqual(
      PENDING.filter(path => !found.has(path)),
      [],
      'PENDING lists files with nothing left to convert'
    );
  });

  it('tells a leading icon from one after the words', () => {
    const lines = source => childIcons('a.tsx', source);
    assert.deepEqual(
      lines('<IconText>\n  <Icon name="x" /> words\n</IconText>'),
      [1]
    );
    assert.deepEqual(
      lines('<IconText><IconText.Icon name="x" />words</IconText>'),
      [1]
    );
    assert.deepEqual(
      lines('<IconText><span>More</span><Icon name="x" /></IconText>'),
      []
    );
    assert.deepEqual(
      lines("<IconText iconProps={{ name: 'x' }}>words</IconText>"),
      []
    );
  });
});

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

const contains = (node, test) =>
  test(node) || Boolean(ts.forEachChild(node, child => contains(child, test)));

const isIcon = node =>
  (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
  ['Icon', 'IconText.Icon'].includes(node.tagName.getText());

const isWords = node =>
  ts.isJsxText(node) && !node.containsOnlyTriviaWhiteSpaces;

/**
 * Whether a child draws an icon: an Icon, an expression with one in it, as
 * `on && <Icon />`, or an element that holds icons and no words, as a row of
 * stars. A badge with an icon and a word of its own is words.
 */
const drawsIcon = child =>
  contains(child, isIcon) &&
  (ts.isJsxExpression(child) || !contains(child, isWords));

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
      if (first && drawsIcon(first)) {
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
    const wrong = [...found].flatMap(([path, lines]) =>
      lines.map(line => `${path}:${line}`)
    );
    assert.deepEqual(
      wrong,
      [],
      `${wrong.join(', ')} write an Icon as IconText's first child; ` +
        'pass it as iconProps, with display="inline-flex" and flexWrap="nowrap" so its words wrap beside it'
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
      lines('<IconText>{on && <Icon name="x" />}<span>words</span></IconText>'),
      [1]
    );
    assert.deepEqual(
      lines(
        '<IconText><b>{all.map(n => <Icon key={n} name="x" />)}</b>words</IconText>'
      ),
      [1]
    );
    assert.deepEqual(
      lines('<IconText><Tag><Icon name="x" />New</Tag>words</IconText>'),
      []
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

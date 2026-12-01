import jscodeshift from 'jscodeshift';
import {
  attributesOf,
  buildJsxName,
  findAttr,
  isDetached,
  jsxNameParts,
  literalValueOf,
  makeAttr,
  plainElement,
  removeAttr,
  resolveBooleanish,
} from '../jsx-utils.js';

const j = jscodeshift.withParser('tsx');

function firstElement(source: string) {
  const root = j(source);
  return root.find(j.JSXElement).paths()[0].node;
}

describe('jsxNameParts / buildJsxName', () => {
  it('flattens identifiers and member chains', () => {
    expect(
      jsxNameParts(firstElement('<Button />;').openingElement.name)
    ).toEqual(['Button']);
    expect(
      jsxNameParts(firstElement('<Card.Footer.Item />;').openingElement.name)
    ).toEqual(['Card', 'Footer', 'Item']);
  });

  it('returns null for namespaced names', () => {
    expect(
      jsxNameParts(firstElement('<svg:rect />;').openingElement.name)
    ).toBeNull();
  });

  it('round-trips through buildJsxName', () => {
    const name = buildJsxName(j, 'Modal.Card.Head');
    expect(jsxNameParts(name)).toEqual(['Modal', 'Card', 'Head']);
  });
});

describe('attribute helpers', () => {
  it('reads literal attribute values of each kind', () => {
    const el = firstElement('<X a="s" b={4} c={true} d={cond} e />;');
    expect(literalValueOf(findAttr(el, 'a'))).toEqual({
      kind: 'string',
      value: 's',
    });
    expect(literalValueOf(findAttr(el, 'b'))).toEqual({
      kind: 'number',
      value: 4,
    });
    expect(literalValueOf(findAttr(el, 'c'))).toEqual({
      kind: 'boolean',
      value: true,
    });
    expect(literalValueOf(findAttr(el, 'd'))).toEqual({ kind: 'expression' });
    expect(literalValueOf(findAttr(el, 'e'))).toEqual({
      kind: 'boolean',
      value: true,
    });
  });

  it('treats string-in-braces as a string literal', () => {
    const el = firstElement('<X a={"s"} />;');
    expect(literalValueOf(findAttr(el, 'a'))).toEqual({
      kind: 'string',
      value: 's',
    });
  });

  it('ignores spread attributes and removes named ones', () => {
    const el = firstElement('<X {...rest} a="1" />;');
    expect(attributesOf(el)).toHaveLength(1);
    removeAttr(el, findAttr(el, 'a'));
    expect(findAttr(el, 'a')).toBeUndefined();
  });
});

describe('resolveBooleanish', () => {
  it("resolves every statically-known literal by truthiness, matching RBC's `!!value`", () => {
    const el = firstElement(
      '<X bare a={true} b={false} c="true" d="" e={1} f={0} g={cond} />;'
    );
    expect(resolveBooleanish(findAttr(el, 'bare'))).toBe('truthy');
    expect(resolveBooleanish(findAttr(el, 'a'))).toBe('truthy');
    expect(resolveBooleanish(findAttr(el, 'b'))).toBe('falsy');
    expect(resolveBooleanish(findAttr(el, 'c'))).toBe('truthy');
    expect(resolveBooleanish(findAttr(el, 'd'))).toBe('falsy');
    expect(resolveBooleanish(findAttr(el, 'e'))).toBe('truthy');
    expect(resolveBooleanish(findAttr(el, 'f'))).toBe('falsy');
    expect(resolveBooleanish(findAttr(el, 'g'))).toBe('expression');
  });
});

describe('plainElement / makeAttr', () => {
  it('builds a self-closing element with a className', () => {
    const el = plainElement(
      j,
      'p',
      'help is-danger',
      [makeAttr(j, 'id', 'x')],
      [],
      true
    );
    const printed = j(j.expressionStatement(el)).toSource();
    expect(printed).toContain('<p className="help is-danger" id="x" />');
  });

  it('builds a wrapping element around children', () => {
    const child = firstElement('<a href="/">x</a>;');
    const el = plainElement(j, 'li', 'is-active', [], [child]);
    const printed = j(j.expressionStatement(el)).toSource();
    expect(printed).toContain(
      '<li className="is-active"><a href="/">x</a></li>'
    );
  });
});

describe('isDetached', () => {
  // A walk in the value-reference passes' shape: every identifier collected
  // first, then a member chain rewritten with a plain `replace`, and the bare
  // name the chain ends in rewritten too. Nothing marks the old chain's names.
  const walk = (source: string) => {
    const root = j(source);
    const chain = () =>
      j.memberExpression(j.identifier('Pagination'), j.identifier('Ellipsis'));
    root.find(j.Identifier).forEach(path => {
      if (isDetached(path)) return;
      const parent = path.parent.node;
      if (path.node.name === 'B' && parent.object === path.node) {
        path.parent.replace(chain());
      } else if (
        path.node.name === 'PageEllipsis' &&
        !(parent.type === 'MemberExpression' && parent.property === path.node)
      ) {
        path.replace(chain());
      }
    });
    return root.toSource();
  };

  it('skips the names a rewritten chain took out, so each is written once', () => {
    // Without the check, the old chain's `PageEllipsis` read as the bare
    // name, its parent now the new chain: `Pagination.Pagination.Ellipsis`.
    expect(walk('[B.PageEllipsis, PageEllipsis];')).toBe(
      '[Pagination.Ellipsis, Pagination.Ellipsis];'
    );
  });

  it('keeps a name whose list lost an earlier entry attached', () => {
    // Taken out of the array itself, so no path learns its new index.
    const root = j('[gone, kept];');
    const [gone, kept] = root.find(j.Identifier).paths();
    kept.parent.node.elements.shift();
    expect(isDetached(gone)).toBe(true);
    expect(isDetached(kept)).toBe(false);
  });

  it('reads a removed path as detached, the last in its list too', () => {
    const root = j('[kept, last];');
    const [kept, last] = root.find(j.Identifier).paths();
    last.prune();
    expect(isDetached(last)).toBe(true);
    expect(isDetached(kept)).toBe(false);
    expect(root.toSource()).toBe('[kept];');
  });

  it('reads a node swapped out in place as detached, and repairs nothing', () => {
    const root = j('a.b;');
    const [, property] = root.find(j.Identifier).paths();
    property.parent.node.property = j.identifier('c');
    expect(isDetached(property)).toBe(true);
    expect(root.toSource()).toBe('a.c;');
  });
});

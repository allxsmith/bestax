/**
 * The icons the template library's sources name, held to the ones Font
 * Awesome draws. A name it doesn't have draws nothing: no error, no missing
 * file, just an empty space. The names come from the stylesheet every
 * template loads (`css/all.min.css` of the installed package), so a new
 * Font Awesome release needs no edit here.
 *
 * Read from the syntax, so a name is seen where it is written: `name` on an
 * `Icon` or `IconTile`, a prop or a field called `icon` (or `iconLeftName`,
 * `providerIcon` and the like), `iconProps={{ name }}`, a default for one of
 * those, a constant whose own name says it holds icons, such as `ROLE_ICONS`,
 * what a helper such as `iconOf` returns, the first of each pair in
 * `[['star', 'New']].map(([icon, text]) => ...)`, and a class written by hand,
 * `fas fa-star`. Both sides of a condition count. A name built at run time, or
 * passed through a prop called something else, is not seen.
 *
 * A style draws only its own names, so a brand's logo left in the solid style
 * is an empty space too. The style is read where it's written beside the
 * name: an `Icon` or `IconTile`, solid when it has no `variant`, and a class
 * written by hand. A name in a field or a table may get its style somewhere
 * else, so there only the name is checked.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

/** A prop or a field that takes an icon's name, not its size or color. */
const ICON_KEY = /^(icon|[a-z]+Icon)(Left|Right|Prev|Next)?(Name)?$/;
/** A constant that holds icons' names, under any keys. */
const ICON_CONST = /^([A-Z]+_)*ICONS?$|^icons?$|Icons?$/;
/** A function that returns an icon's name. */
const ICON_HELPER = /^icon(Of|For)$|Icon$/;
/** The class that picks a style, on an icon written by hand. */
const FA_CLASS = /^fa([srb]?|-(solid|regular|brands|classic))$/;
/** The styles that class picks. Any other, or none, is the solid one. */
const CLASS_STYLES = {
  b: 'brands',
  brands: 'brands',
  r: 'regular',
  regular: 'regular',
};
/** The components whose `name` is an icon's. */
const ICON_TAGS = new Set(['Icon', 'IconTile']);

/** Each glyph a Font Awesome stylesheet defines, by name, with its code. */
export function glyphsOf(css) {
  const glyphs = new Map();
  for (const [, selectors, code] of css.matchAll(
    /([^{}]+)\{\s*--fa:\s*"([^"]+)"/g
  )) {
    for (const [, name] of selectors.matchAll(/\.fa-([a-z0-9-]+)/g)) {
      glyphs.set(name, code);
    }
  }
  return glyphs;
}

/**
 * The names each style draws, from an installed package's folder: `all`, and
 * the `solid`, `regular` and `brands` ones, which are fonts of their own.
 */
export function readIcons(packageDir) {
  const css = file => readFileSync(join(packageDir, 'css', file), 'utf8');
  const all = glyphsOf(css('all.min.css'));
  const brands = new Set(glyphsOf(css('brands.min.css')).keys());
  // A style has an image for each of its glyphs, under one of its names.
  const drawnIn = style => {
    const codes = new Set(
      readdirSync(join(packageDir, 'svgs', style)).map(file =>
        all.get(file.replace(/\.svg$/, ''))
      )
    );
    return new Set(
      [...all].filter(([, code]) => codes.has(code)).map(([name]) => name)
    );
  };
  // `fa-fw`, `fa-spin` and the rest, which change an icon and draw none.
  const modifiers = new Set(
    [...css('all.min.css').matchAll(/\.fa-([a-z0-9-]+)/g)]
      .map(([, name]) => name)
      .filter(name => !all.has(name))
  );
  return {
    all: new Set(all.keys()),
    solid: drawnIn('solid'),
    regular: drawnIn('regular'),
    brands,
    modifiers,
  };
}

/** The strings an expression can come to, without running anything. */
function stringsIn(node, inside = false) {
  if (!node) return [];
  if (ts.isStringLiteralLike(node)) return [node];
  if (ts.isConditionalExpression(node)) {
    return [
      ...stringsIn(node.whenTrue, inside),
      ...stringsIn(node.whenFalse, inside),
    ];
  }
  if (ts.isBinaryExpression(node)) {
    const either = [
      ts.SyntaxKind.QuestionQuestionToken,
      ts.SyntaxKind.BarBarToken,
    ].includes(node.operatorToken.kind);
    return [
      ...(either ? stringsIn(node.left, inside) : []),
      ...(either ||
      node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken
        ? stringsIn(node.right, inside)
        : []),
    ];
  }
  if (inside && ts.isObjectLiteralExpression(node)) {
    return node.properties.flatMap(field =>
      ts.isPropertyAssignment(field) ? stringsIn(field.initializer) : []
    );
  }
  if (inside && ts.isArrayLiteralExpression(node)) {
    return node.elements.flatMap(item => stringsIn(item));
  }
  if (ts.isElementAccessExpression(node)) {
    return stringsIn(node.expression, true);
  }
  // Parentheses, `as const`, `satisfies` and a JSX prop's braces.
  if (
    ts.isParenthesizedExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isNonNullExpression(node) ||
    ts.isJsxExpression(node)
  ) {
    return stringsIn(node.expression, inside);
  }
  return [];
}

/** The rows of an array written out, or of a constant in the file that is one. */
function rowsOf(node, tree) {
  if (ts.isAsExpression(node) || ts.isParenthesizedExpression(node)) {
    return rowsOf(node.expression, tree);
  }
  if (ts.isArrayLiteralExpression(node)) return node.elements;
  if (!ts.isIdentifier(node)) return [];
  let rows = [];
  const visit = each => {
    if (
      ts.isVariableDeclaration(each) &&
      each.name.getText(tree) === node.text &&
      each.initializer &&
      !ts.isIdentifier(each.initializer)
    ) {
      rows = rowsOf(each.initializer, tree);
    }
    ts.forEachChild(each, visit);
  };
  visit(tree);
  return rows;
}

/** The names a function returns, its nested functions left out. */
function returnsOf(fn) {
  if (!fn.body) return [];
  if (!ts.isBlock(fn.body)) return stringsIn(fn.body);
  const found = [];
  const visit = node => {
    if (ts.isReturnStatement(node)) found.push(...stringsIn(node.expression));
    if (!ts.isFunctionLike(node)) ts.forEachChild(node, visit);
  };
  visit(fn.body);
  return found;
}

/** The style of an `Icon`, or undefined when it's settled at run time. */
function variantOf(tag, variant) {
  if (variant) return ts.isStringLiteral(variant) ? variant.text : undefined;
  return tag.attributes.properties.some(ts.isJsxSpreadAttribute)
    ? undefined
    : 'solid';
}

/**
 * Each icon a file names: `{ name, line, variant }`, with `variant` only where
 * the style is known.
 */
export function iconsIn(source, file = 'source.tsx') {
  const tree = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    false,
    file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  );
  const found = [];
  const add = (nodes, variant) => {
    for (const node of nodes) {
      // `fas fa-star` is read by its last word, and `fa-star` as `star`.
      const name = node.text.trim().split(/\s+/).pop().replace(/^fa-/, '');
      const { line } = tree.getLineAndCharacterOfPosition(node.getStart(tree));
      if (name) found.push({ name, line: line + 1, variant });
    }
  };
  const visit = node => {
    if (ts.isJsxOpeningLikeElement(node)) {
      const props = new Map(
        node.attributes.properties
          .filter(ts.isJsxAttribute)
          .map(prop => [prop.name.getText(tree), prop.initializer])
      );
      // Another library's icon isn't Font Awesome's to draw.
      if (!props.has('library')) {
        if (ICON_TAGS.has(node.tagName.getText(tree))) {
          add(
            stringsIn(props.get('name')),
            variantOf(node, props.get('variant'))
          );
        }
        for (const [name, value] of props) {
          if (ICON_KEY.test(name)) add(stringsIn(value));
        }
      }
      for (const node of stringsIn(props.get('className'))) {
        const classes = node.text.split(/\s+/);
        const styles = classes.filter(name => FA_CLASS.test(name));
        if (!styles.length) continue;
        const variant =
          styles
            .map(name => CLASS_STYLES[name.replace(/^fa-?/, '')])
            .find(Boolean) ?? 'solid';
        const { line } = tree.getLineAndCharacterOfPosition(
          node.getStart(tree)
        );
        for (const name of classes) {
          if (name.startsWith('fa-') && !FA_CLASS.test(name)) {
            found.push({
              name: name.slice(3),
              line: line + 1,
              variant,
              byHand: true,
            });
          }
        }
      }
      const inner = props.get('iconProps')?.expression;
      if (inner && ts.isObjectLiteralExpression(inner)) {
        for (const field of inner.properties) {
          if (
            ts.isPropertyAssignment(field) &&
            field.name.getText(tree) === 'name'
          ) {
            add(stringsIn(field.initializer));
          }
        }
      }
    } else if (
      (ts.isPropertyAssignment(node) ||
        ts.isBindingElement(node) ||
        ts.isParameter(node)) &&
      ICON_KEY.test(node.name.getText(tree))
    ) {
      add(stringsIn(node.initializer));
    } else if (
      ts.isVariableDeclaration(node) &&
      (ICON_CONST.test(node.name.getText(tree)) ||
        ICON_HELPER.test(node.name.getText(tree)))
    ) {
      add(stringsIn(node.initializer, true));
      if (node.initializer && ts.isFunctionLike(node.initializer)) {
        add(returnsOf(node.initializer));
      }
    } else if (
      ts.isFunctionDeclaration(node) &&
      ICON_HELPER.test(node.name?.text ?? '')
    ) {
      add(returnsOf(node));
    } else if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === 'map'
    ) {
      const pattern = node.arguments[0]?.parameters?.[0]?.name;
      if (pattern && ts.isArrayBindingPattern(pattern)) {
        const at = pattern.elements.findIndex(
          item => item.name && ICON_KEY.test(item.name.getText(tree))
        );
        for (const row of rowsOf(node.expression.expression, tree)) {
          const cells = ts.isAsExpression(row) ? row.expression : row;
          if (at >= 0 && ts.isArrayLiteralExpression(cells)) {
            add(stringsIn(cells.elements[at]));
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return found;
}

/** How many letters to add, drop or swap to turn one word into the other. */
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next[j] = Math.min(
        row[j] + 1,
        next[j - 1] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    row = next;
  }
  return row[b.length];
}

/** The real name nearest to one that isn't. */
export const closest = (name, names) =>
  [...names].reduce((best, other) =>
    distance(name, other) < distance(name, best) ? other : best
  );

/** What is wrong with a file's icons, a line for each. */
export function iconProblems(source, file, icons) {
  return iconsIn(source, file).flatMap(({ name, line, variant, byHand }) => {
    const at = `${file}:${line}`;
    if (byHand && icons.modifiers.has(name)) return [];
    if (!icons.all.has(name)) {
      return `${at}: Font Awesome Free has no "${name}" icon. The closest name is "${closest(name, icons.all)}".`;
    }
    if (variant === 'solid' && !icons.solid.has(name)) {
      return byHand
        ? `${at}: "${name}" is a brand's icon. Give it the class fa-brands.`
        : `${at}: "${name}" is a brand's icon. Add variant="brands".`;
    }
    if (variant === 'regular' && !icons.regular.has(name)) {
      return `${at}: "${name}" has no regular style in Font Awesome Free. Leave out variant="regular".`;
    }
    if (variant === 'brands' && !icons.brands.has(name)) {
      return `${at}: "${name}" is not a brand's icon. Leave out variant="brands".`;
    }
    return [];
  });
}

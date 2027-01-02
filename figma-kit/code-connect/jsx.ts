/**
 * What the templates in this folder write their code with. Code Connect puts it
 * into each of them when they are published.
 */
import figma from 'figma';

/** An expression that is written as it is. */
interface Raw {
  raw: string;
}
/** An element: its name, its props and its children. */
interface Element {
  tag: string;
  props: Record<string, unknown>;
  children: unknown[];
}
type Instance = typeof figma.selectedInstance;

/** A line longer than this is broken up. */
const WIDTH = 80;
/** How long a nested snippet is taken to be, as its text is not known here. */
const SNIPPET = 20;

export const raw = (source: string): Raw => ({ raw: source });
const TIMES: Record<string, number> = { '%': 0.01, K: 1e3, M: 1e6, B: 1e9 };
/** A text that is a number in code, such as `5`, `$1,249.50`, `12%` and `1.3M`. Any other text stays one. */
export function number(text: string) {
  const [, digits, unit] =
    /^[^\d.-]*(-?\d[\d,]*(?:\.\d+)?)\s*([%KMB])?/.exec(
      text.replace('\u2212', '-')
    ) ?? [];
  if (!digits) return text;
  const value = Number(digits.replace(/,/g, '')) * (TIMES[unit] ?? 1);
  return raw(String(Number(value.toPrecision(12))));
}

/** The dates and times in a text, as code: one of them, or a list. */
export function date(text: string, list = false): Raw {
  const all = text.split(/\s*(?:,| to )\s*/).map(part => {
    const [, day, time, half] =
      /^(\d{4}-\d{2}-\d{2})?\s*(\d{1,2}:\d{2})?\s*([AP]M)?$/.exec(
        part.trim()
      ) ?? [];
    const numbers = [
      ...(day ?? '2026-01-01').split('-'),
      ...(time ?? '').split(':'),
    ]
      .filter(Boolean)
      .map(Number);
    numbers[1] -= 1; // months count from 0
    if (time && half) numbers[3] = (numbers[3] % 12) + (half === 'PM' ? 12 : 0);
    return day || time ? `new Date(${numbers.join(', ')})` : undefined;
  });
  if (all.includes(undefined)) return raw('value');
  return raw(list || all.length > 1 ? `[${all.join(', ')}]` : all[0]!);
}

export const jsx = (
  tag: string,
  props: Record<string, unknown> = {},
  children: unknown[] = []
): Element => ({ tag, props, children });

export const isOneOf = (value: string | undefined, ...these: string[]) =>
  value !== undefined && these.includes(value);

/** The icon in an INSTANCE_SWAP property, as the props of Icon. */
export function glyph(instance: Instance, name: string) {
  const icon = instance.getInstanceSwap(name);
  if (!icon || icon.type !== 'INSTANCE') return {};
  return (icon.executeTemplate().metadata?.props ?? {}) as {
    name?: string;
    variant?: string;
  };
}
/** An icon for a prop that takes its name or an element: the name, if that says it. */
export const short = (icon: { name?: string; variant?: string }) =>
  icon.variant ? jsx('Icon', icon) : icon.name;

/** What is in a slot, as a link to it. */
export const slot = (instance: Instance, name: string) =>
  instance.getSlot(name);
/** The code of the components in a slot, or a link to it when there are none. */
export function parts(instance: Instance, name: string): unknown {
  const content = instance.getSlot(name);
  const inside = content?.connectedInstances ?? [];
  return inside.length
    ? jsx(
        '',
        {},
        inside.map(part => part.executeTemplate().example)
      )
    : content;
}

/** The import line for a package, without the names that are false. None for no names. */
export const from = (source: string, ...names: unknown[]) =>
  names.some(Boolean)
    ? [`import { ${names.filter(Boolean).join(', ')} } from '${source}';`]
    : [];

type Piece = string | object;
const isRaw = (x: unknown): x is Raw =>
  typeof x === 'object' && x !== null && 'raw' in x;
const isElement = (x: unknown): x is Element =>
  typeof x === 'object' && x !== null && 'tag' in x;
/** A snippet Figma made: another template's, or a slot. */
const isSnippet = (x: unknown): x is object =>
  Array.isArray(x) &&
  x.some(y => ['CODE', 'INSTANCE', 'SLOT', 'ERROR'].includes(y?.type));
const isNothing = (x: unknown): boolean =>
  x === undefined ||
  x === null ||
  x === false ||
  x === '' ||
  // an object whose every property is left out
  (Object.getPrototypeOf(x) === Object.prototype &&
    !isRaw(x) &&
    !isElement(x) &&
    Object.keys(x as object).length > 0 &&
    Object.values(x as object).every(isNothing));
const quote = (s: string) =>
  `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
const size = (pieces: Piece[]) =>
  pieces.reduce<number>(
    (n, p) => n + (typeof p === 'string' ? p.length : SNIPPET),
    0
  );
const isLong = (pieces: Piece[]) =>
  size(pieces) > WIDTH ||
  pieces.some(p => typeof p === 'string' && p.includes('\n'));

/** A value as an expression. */
function value(x: unknown, indent: string): Piece[] {
  if (typeof x === 'string') return [quote(x)];
  if (isRaw(x)) return [x.raw];
  if (isSnippet(x)) return ['<>', x, '</>'];
  if (isElement(x)) return element(x, indent);
  if (typeof x !== 'object' || x === null) return [String(x)];
  const list = Array.isArray(x);
  const items = Object.entries(x)
    .filter(([, v]) => !isNothing(v))
    .map(([k, v]) => [
      ...(list ? [] : [`${/^[\w$]+$/.test(k) ? k : quote(k)}: `]),
      ...value(v, indent),
    ]);
  const inside = items.flatMap((item, i) => (i ? [', ', ...item] : item));
  if (!isLong([indent, ...inside]))
    return list ? ['[', ...inside, ']'] : ['{ ', ...inside, ' }'];
  const rows = items.flatMap(item => [`\n${indent}  `, ...item, ',']);
  return [list ? '[' : '{', ...rows, `\n${indent}${list ? ']' : '}'}`];
}

function attribute(name: string, x: unknown, indent: string): Piece[] {
  if (x === true) return [name];
  if (isRaw(x) && x.raw === "''") return [`${name}=""`];
  if (typeof x === 'string' && !/["\n\\]|&\w+;/.test(x))
    return [`${name}="${x}"`];
  const inside = isElement(x) ? element(x, indent + '  ') : value(x, indent);
  return isElement(x) && isLong(inside)
    ? [`${name}={\n${indent}  `, ...inside, `\n${indent}}`]
    : [`${name}={`, ...inside, '}'];
}

function child(x: unknown, indent: string): Piece[] {
  if (isElement(x)) return element(x, indent);
  if (isSnippet(x)) return [x];
  if (isRaw(x)) return [`{${x.raw}}`];
  const text = String(x);
  return [/[{}<>\n]|&\w+;|^\s|\s$/.test(text) ? `{${quote(text)}}` : text];
}

/** An element, on one line where it fits. An element without a name is its children. */
function element({ tag, props, children }: Element, indent: string): Piece[] {
  const deeper = indent + '  ';
  const attributes = Object.entries(props)
    .filter(([, v]) => !isNothing(v))
    .map(([k, v]) => attribute(k, v, deeper));
  const flat = attributes.flatMap(a => [' ', ...a]);
  const long = isLong([`${indent}<${tag} />`, ...flat]);
  const open = long
    ? [...attributes.flatMap(a => [`\n${deeper}`, ...a]), `\n${indent}`]
    : flat;
  const content = children
    .flatMap(c => (isElement(c) && !c.tag ? c.children : [c]))
    .filter(c => !isNothing(c))
    .map(c => child(c, deeper));
  if (!content.length) return [`<${tag}`, ...open, long ? '/>' : ' />'];
  const line = content.flat();
  const inside =
    content.length > 1 ||
    isLong([`${indent}<${tag}></${tag}>`, ...flat, ...line])
      ? [...content.flatMap(c => [`\n${deeper}`, ...c]), `\n${indent}`]
      : line;
  return [`<${tag}`, ...open, '>', ...inside, `</${tag}>`];
}

/** The snippet of an element. */
export function code(root: Element | undefined) {
  const pieces: Piece[] = [];
  if (!root) return figma.code``;
  for (const p of element(root, ''))
    if (typeof p === 'string' && typeof pieces.at(-1) === 'string')
      pieces[pieces.length - 1] = `${pieces.at(-1)}${p}`;
    else pieces.push(p);
  return pieces.reduce<ReturnType<typeof figma.code>>(
    (all, p) => figma.code`${all}${p}`,
    figma.code``
  );
}

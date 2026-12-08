/**
 * Rendering for tool responses.
 *
 * Responses are markdown, not JSON. The consumer is a language model, and a
 * prop table it can read costs fewer tokens than the same data as nested
 * objects with repeated keys — and it does not tempt the model into echoing
 * JSON structure back into the code it writes.
 *
 * The other rule here is that nothing is dumped in full when a summary will do.
 * `get_component` returns a component's props; the 24 usage examples are a
 * separate call, because most questions do not need them.
 */
import type {
  CatalogEntry,
  ComponentRecord,
  CssVar,
  Example,
  NamedTypeDef,
  PackageInfo,
  Part,
  PropRow,
  Skill,
} from './data.js';
import { reflowTables } from './helper-props.js';

/** Escape a cell for a markdown table — the parser splits on pipes first. */
const cell = (text: string) =>
  String(text ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ')
    .trim();

/**
 * Tag an outbound link with `utm_source=bestax-mcp` so a docs or Storybook
 * visit that started here shows up as such in the site analytics. Render-time
 * only — the URLs in `data/` are generated and stay canonical. Idempotent, and
 * anything that is not an http(s) URL passes through unchanged.
 *
 * Two kinds of link go through here. The ones this server composes itself:
 * the Docs/Storybook footer on component responses and the version-drift
 * notice. And the bestax.io links inside index text, such as a summary, an
 * accessibility note or a prose page, which the generator made canonical and
 * `attributedLinks` tags at render time, one field at a time, leaving code
 * fences and code spans alone.
 *
 * Skill bodies and skill reference docs are not index text. `get_skill`, the
 * MCP prompts and the skill resources serve them verbatim from the bundled
 * markdown, untagged links included, and so do the skill-sourced sections
 * prepended to other answers. Do not "fix" that by running either function
 * over them, or over a whole response: examples are code, and a URL inside
 * one is part of the program.
 */
export function attributed(url: string): string {
  if (!/^https?:\/\//.test(url)) return url;
  // Split the fragment FIRST: the already-tagged check below must inspect
  // only the query. A `#utm_source=bestax-mcp` inside a fragment (or the
  // same text inside another parameter's value) is not attribution — the
  // analytics request never sees it — so matching it would skip tagging.
  // Do not use URL.searchParams: it re-encodes Storybook `path=/story/...`
  // as `%2F`.
  const hashIndex = url.indexOf('#');
  const hash = hashIndex === -1 ? '' : url.slice(hashIndex);
  const withoutHash = hashIndex === -1 ? url : url.slice(0, hashIndex);
  const queryIndex = withoutHash.indexOf('?');
  const query = queryIndex === -1 ? '' : withoutHash.slice(queryIndex + 1);
  if (query.split('&').includes('utm_source=bestax-mcp')) return url;
  const sep = queryIndex === -1 ? '?' : '&';
  return `${withoutHash}${sep}utm_source=bestax-mcp${hash}`;
}

/** `a`, `a and b`, `a, b and c`. */
export function inWords(items: string[]): string {
  return items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/**
 * The command that adds a package and the peers an app using the library
 * lacks. A peer that follows another package's major is pinned to the highest
 * one (`react-is@19`), and `installLine` names the others.
 */
export function installCommand(pkg: PackageInfo): string {
  return `npm install ${pkg.install
    .map(entry =>
      entry.majors?.length
        ? `${entry.name}@${entry.majors[entry.majors.length - 1]}`
        : entry.name
    )
    .join(' ')}`;
}

/**
 * The line `get_props` and `get_examples` open with for a component of a
 * package beside the library. Their tables and code carry no import, so an
 * agent that reaches a chart through them, and never calls `get_component`,
 * learns here where it comes from and what to install.
 */
export function packageLine(name: string, pkg: PackageInfo): string {
  return (
    `**Package:** \`${name}\` is imported from \`${pkg.name}\`, a package of ` +
    `its own (\`${installCommand(pkg)}\`); \`get_component\` has its peers' ` +
    `versions.`
  );
}

/**
 * What an app adds to use a component of a package beside the library: the
 * command, the range it takes each peer over, what each peer's own peer
 * follows, and the peers the app already has, with the ranges it needs them
 * at. A chart reads `import { BarChart } from '@allxsmith/bestax-charts'`,
 * and an agent that installs the package alone has a chart that cannot draw.
 */
export function installLine(pkg: PackageInfo): string {
  const code = (name: string) => `\`${name}\``;
  const out = [
    `**Install:** \`${pkg.name}\` is a package of its own: ` +
      `\`${installCommand(pkg)}\`.`,
  ];
  const peers = pkg.install.filter(entry => entry.range);
  if (peers.length) {
    out.push(
      `It takes ${inWords(
        peers.map(entry => `${code(entry.name)} ${entry.range}`)
      )} as ${peers.length === 1 ? 'a peer' : 'peers'}.`
    );
  }
  for (const entry of pkg.install.filter(entry => entry.peerOf)) {
    out.push(
      `${code(entry.name)} is a peer of ${code(entry.peerOf!)}` +
        (entry.follows
          ? `: install the one at your ${code(entry.follows)}'s major` +
            (entry.majors ?? [])
              .slice(0, -1)
              .map(
                major =>
                  `, ${code(`${entry.name}@${major}`)} with ` +
                  `${code(entry.follows!)} ${major}`
              )
              .join('') +
            '.'
          : '.')
    );
  }
  if (pkg.needs.length) {
    out.push(
      `It needs ${inWords(
        pkg.needs.map(need => `${code(need.name)} ${need.range}`)
      )}.`
    );
  }
  if (pkg.homepage) out.push(`Setup: ${attributed(pkg.homepage)}`);
  return out.join(' ');
}

/** Stands in for a code span or an escaped character in a block's shadow. */
const MASK = '\0';

/**
 * The site's origin, as a pattern rather than a substring test: the host, then
 * nothing that would make it part of a longer one. It is only the fast path out
 * of text with no site link in it, and `SITE_TARGET` decides what a target is,
 * so this may admit more after the host than that does, never less.
 */
const SITE_ORIGIN = /https:\/\/bestax\.io(?![\w.-])/;

/**
 * A link destination into bestax.io, read in a block's shadow: `](` then the
 * URL, bare or in angle brackets, and what may close a link after it (a title,
 * then `)`). A bare URL in prose has no `](` before it, and `bestax.io.other`
 * fails the character after the host. Neither class admits MASK, so a target
 * that runs into a code span is never read.
 */
const SITE_TARGET =
  /\]\([ \t]*\n?[ \t]*(<https:\/\/bestax\.io(?:[/?#][^<>\n\0]*)?>|https:\/\/bestax\.io(?:[/?#][^\s<>()\0]*)?)(?=(?:\s+(?:"[^"]*"|'[^']*'|\([^()]*\)))?\s*\))/g;

/**
 * A block as inline markdown reads it: code spans and backslash-escaped
 * characters replaced by MASK, the same length, so an offset in one is the
 * same place in the other. A run of backticks with no run of the same length
 * after it opens nothing, and stays.
 */
function shadowOf(block: string): string {
  let out = '';
  let i = 0;
  while (i < block.length) {
    if (block[i] === '\\' && /[!-/:-@[-`{-~]/.test(block[i + 1] ?? '')) {
      out += MASK + MASK;
      i += 2;
      continue;
    }
    if (block[i] !== '`') {
      out += block[i++];
      continue;
    }
    let run = 1;
    while (block[i + run] === '`') run++;
    let close = block.indexOf('`', i + run);
    while (close !== -1) {
      let length = 1;
      while (block[close + length] === '`') length++;
      if (length === run) break;
      close = block.indexOf('`', close + length);
    }
    const end = close === -1 ? i + run : close + run;
    out += close === -1 ? block.slice(i, end) : MASK.repeat(end - i);
    i = end;
  }
  return out;
}

/**
 * Whether the `]` at `close` ends a link's text: a `[` opens it, and no `!`
 * before that makes it an image.
 */
function closesLinkText(shadow: string, close: number): boolean {
  let depth = 0;
  for (let i = close - 1; i >= 0; i--) {
    if (shadow[i] === ']') depth++;
    else if (shadow[i] === '[' && depth-- === 0) return shadow[i - 1] !== '!';
  }
  return false;
}

/** One block of prose, with no fence or blank line in it, its site links tagged. */
function attributedBlock(block: string): string {
  if (!SITE_ORIGIN.test(block)) return block;
  const shadow = shadowOf(block);
  let out = '';
  let last = 0;
  for (const match of shadow.matchAll(SITE_TARGET)) {
    if (!closesLinkText(shadow, match.index)) continue;
    const target = match[1];
    const at = match.index + match[0].length - target.length;
    out +=
      block.slice(last, at) +
      (target.startsWith('<')
        ? `<${attributed(target.slice(1, -1))}>`
        : attributed(target));
    last = at + target.length;
  }
  return out + block.slice(last);
}

/**
 * `attributed` applied to the destination of every markdown link into
 * bestax.io in a piece of index text: `[text](https://bestax.io/…)`, in angle
 * brackets or not, with a title or without. Everything else is left as it is
 * written: fenced code (``` or ~~~, at any indent, as a fence in a list item
 * sits), code spans, images, a bare URL, a relative link, a link to another
 * host. Idempotent, like `attributed`.
 *
 * For one field of a record at a time, never a whole response: see
 * `attributed` for what must not go through here.
 */
export function attributedLinks(markdown: string): string {
  if (!SITE_ORIGIN.test(markdown)) return markdown;
  const out: string[] = [];
  let block: string[] = [];
  let fence: { char: string; length: number } | null = null;
  const flush = () => {
    if (block.length) out.push(attributedBlock(block.join('\n')));
    block = [];
  };
  for (const line of markdown.split('\n')) {
    if (fence) {
      const t = line.trim();
      if (t.length >= fence.length && t === fence.char.repeat(t.length)) {
        fence = null;
      }
      out.push(line);
      continue;
    }
    // A backtick fence's info string holds no backtick, so ```a``` is a code span.
    const open = /^[ \t]*(`{3,}|~{3,})(.*)$/.exec(line);
    if (open && !(open[1][0] === '`' && open[2].includes('`'))) {
      flush();
      fence = { char: open[1][0], length: open[1].length };
      out.push(line);
    } else if (!line.trim()) {
      flush();
      out.push(line);
    } else {
      block.push(line);
    }
  }
  flush();
  return out.join('\n');
}

export function table(headers: string[], rows: string[][]): string {
  if (!rows.length) return '';
  return [
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map(r => `| ${r.map(cell).join(' | ')} |`),
  ].join('\n');
}

function propRows(props: PropRow[]): string[][] {
  return props.map(p => {
    const notes = [
      // The API pages mark a prop a caller must pass the same way.
      p.required ? '**Required.**' : '',
      p.deprecated
        ? `**Deprecated.**${
            p.deprecationNote ? ` ${attributedLinks(p.deprecationNote)}` : ''
          }`
        : '',
      attributedLinks(p.description),
      // The valid-value unions are too large to inline in a cell; name the page
      // that lists them so the model can ask for it rather than guess.
      p.valuesRef ? `(values: ${p.valuesRef})` : '',
    ].filter(Boolean);
    return [
      `\`${p.name}\``,
      codeSpan(p.type),
      // A default written as prose can hold backticks of its own
      // (RadialBarChart's `max`), which a single-backtick span closes on.
      p.default ? codeSpan(p.default) : '—',
      notes.join(' '),
    ];
  });
}

export interface PartOptions {
  heading?: boolean;
  summary?: boolean;
  /** The record the part belongs to, which a standalone part is documented with. */
  owner?: string;
  /**
   * Whether a name has a catalog entry of its own. A sub exported standalone
   * that has none (`Thead`) is answered with this very table, so pointing at
   * `get_props` for it would only come back here.
   */
  hasEntry?: (name: string) => boolean;
}

/** What a standalone part is to the component it is documented with. */
export function standaloneLine(part: Part, owner: string): string {
  return (
    `\`${part.path}\` is exported on its own and documented with \`${owner}\`` +
    (part.standalone === 'base' ? ', which renders it.' : '.')
  );
}

export function renderPart(
  part: Part,
  {
    heading = true,
    summary = true,
    owner,
    hasEntry = () => true,
  }: PartOptions = {}
): string {
  const out: string[] = [];
  if (heading) out.push(`### ${part.path}`);
  if (summary && part.summary) out.push(attributedLinks(part.summary));
  if (part.standalone && owner) out.push(standaloneLine(part, owner));
  if (part.component) {
    out.push(
      hasEntry(part.component)
        ? `Also exported standalone as \`${part.component}\` — call \`get_props\` with that name for its full table.`
        : `Also exported standalone as \`${part.component}\`, the same component, so this is its table.`
    );
  }

  const rows = [...propRows(part.props), ...propRows(part.extraProps)];
  if (part.catchAll) {
    // Where the helper props go, when that is not the element the attributes
    // go to, which the catch-all alone cannot say (#1273).
    const notes = [
      part.helperPropsNote && attributedLinks(part.helperPropsNote),
      'See `get_helper_props`.',
    ];
    rows.push(['`...`', part.catchAll, '—', notes.filter(Boolean).join(' ')]);
  }
  if (rows.length) {
    out.push(table(['Prop', 'Type', 'Default', 'Notes'], rows));
  } else if (part.noProps) {
    out.push('Takes no props, not even the standard HTML attributes.');
  } else if (!part.component) {
    out.push('No props of its own beyond the standard HTML attributes.');
  }

  // The long unions, and the package types the table names by name alone
  // with their fields, in one list by name, as the API page footnotes them.
  const notes = [
    ...part.types.map(t => ({
      name: t.name,
      text: `- \`${t.name}\`: ${codeSpan(t.expansion)}${
        t.summary ? ` — ${attributedLinks(t.summary)}` : ''
      }`,
    })),
    ...(part.typeDefs ?? []).map(d => ({ name: d.name, text: typeDefNote(d) })),
  ].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  if (notes.length) {
    out.push(['**Types:**', '', ...notes.map(n => n.text)].join('\n'));
  }
  return out.join('\n\n');
}

/**
 * Text as a code span, fenced with more backticks than any run inside it, so
 * a template literal type such as `${number}%` stays one span.
 */
export function codeSpan(text: string): string {
  const runs = text.match(/`+/g) ?? [];
  const fence = '`'.repeat(Math.max(0, ...runs.map(r => r.length)) + 1);
  const pad = text.startsWith('`') || text.endsWith('`') ? ' ' : '';
  return `${fence}${pad}${text}${pad}${fence}`;
}

/**
 * The **Types:** entry for a package type a props table names by name alone:
 * an alias as its definition, an interface as its fields, one nested item
 * each, with the type, the description and the default a props row gives it,
 * as the API page writes it (#2573).
 */
export function typeDefNote(def: NamedTypeDef): string {
  if (def.kind === 'alias') {
    const about = [
      attributedLinks(def.summary),
      def.valuesRef ? `(values: ${def.valuesRef})` : '',
    ]
      .filter(Boolean)
      .join(' ');
    return `- \`${def.name}\`: ${codeSpan(def.definition)}${
      about ? ` — ${about}` : ''
    }`;
  }
  // A base outside the packages brings fields this list can't show, so the
  // list says where the rest come from.
  const beside = def.extends?.length
    ? `, beside those of ${def.extends.map(codeSpan).join(' and ')}`
    : '';
  const lead = def.summary
    ? `${attributedLinks(def.summary)} Its fields${beside}:`
    : `An object with these fields${beside}:`;
  const fields = def.fields.map(f => {
    // Some TSDoc says so itself, as the API page's list allows for: the mark
    // goes first either way, once.
    const description = attributedLinks(f.description).replace(
      /^\*\*Required\.\*\*\s*/,
      ''
    );
    const about = [
      f.required ? '**Required.**' : '',
      f.deprecated
        ? `**Deprecated.**${
            f.deprecationNote ? ` ${attributedLinks(f.deprecationNote)}` : ''
          }`
        : '',
      description,
      f.default ? `Default ${codeSpan(f.default)}.` : '',
      f.valuesRef ? `(values: ${f.valuesRef})` : '',
    ]
      .filter(Boolean)
      .join(' ');
    return `  - \`${f.name}\`: ${codeSpan(f.type)}${about ? ` — ${about}` : ''}`;
  });
  return [`- \`${def.name}\`: ${lead}`, ...fields].join('\n');
}

/**
 * The page `get_helper_props` reads: the helper props reference lives on this
 * hook's documentation, so it is the one helper whose answer names that tool.
 */
export const HELPER_PROPS_PAGE = 'useBulmaClasses';

/**
 * A prose page as it is served, its bestax.io links tagged. The size the
 * pointers quote is this text's, so it matches what the caller gets.
 */
export const referenceOf = (record: ComponentRecord): string =>
  attributedLinks(record.doc ?? '');

/**
 * What a hook or utility has instead of a props table: its `## API` signature
 * block, when the page has one, and where the rest of its documentation is.
 *
 * Both `get_component` and `get_props` answer with this. It used to point every
 * helper at `get_helper_props`, which describes the helper props and none of
 * these hooks, so `useFocusTrap` was sent somewhere that never mentions it
 * (#933). The pointers carry the page size because useBulmaClasses' page runs
 * to tens of thousands of characters, and a caller deciding whether to fetch
 * it should know that first.
 *
 * The signature block's tables lose their column padding, as a skill
 * section's do: `useChat`'s options and returns are a hook's prop table, and
 * the padding was half its answer.
 */
export function renderHelperApi(record: ComponentRecord): string {
  const out: string[] = [];
  if (record.api) {
    out.push('## API', attributedLinks(reflowTables(record.api)));
  }
  const next = [
    `pass \`include: ["reference"]\` to \`get_component\` for its whole ` +
      `documentation page (${referenceOf(record).length.toLocaleString(
        'en-US'
      )} characters)`,
  ];
  if (record.examples.length) {
    next.push(
      `call \`get_examples({ component: "${record.name}" })\` for its ` +
        `${record.examples.length} working example${
          record.examples.length === 1 ? '' : 's'
        }`
    );
  }
  out.push(
    `\`${record.name}\` is not a component, so it has no prop table. ` +
      `${record.api ? 'For more than the signature above' : 'For its API'}, ` +
      `${next.join(', or ')}.`
  );
  if (record.name === HELPER_PROPS_PAGE) {
    out.push(
      'The helper props it reads, with their accepted values, are in ' +
        '`get_helper_props()`, or `get_helper_props({ group })` for one area.'
    );
  }
  return out.join('\n\n');
}

/**
 * Where the rest of a component documented in prose is. Theme's page describes
 * far more than its table, and nothing else on a default answer led to it once
 * Theme stopped being answered as a helper (#933).
 */
export function referencePointer(record: ComponentRecord): string {
  return (
    `\`${record.name}\`'s documentation page has more than this table: ` +
    `\`get_component({ name: "${record.name}", include: ["reference"] })\` ` +
    `returns all of it (${referenceOf(record).length.toLocaleString(
      'en-US'
    )} characters).`
  );
}

/**
 * Where `get_component` lands for a dot-path: the part it names, or, for a path
 * that names none, the family with a line saying so. It used to answer
 * `Navbar.Brand` with Navbar's own table and no word about the switch (#935).
 */
export interface PartFocus {
  /** The dot-path, as the record it names a part of spells it. */
  wanted: string;
  /** The part it names, or null when it names none. */
  part: Part | null;
  /**
   * The dot-path as asked, when it ran through a static that is a component
   * of its own: `Stats.Stat.Label`, for `Stat.Label` (#1480).
   */
  asked?: string;
}

/**
 * What a dot-path that ran through a static that is a component of its own
 * names: `Stats.Stat` is `Stat`, so `Stats.Stat.Label` is `Stat.Label`. Each
 * step keeps the rest of the path, so the static is the path as asked less
 * the segments after the component's name.
 */
export function throughLine(asked: string, path: string): string {
  const [component, ...rest] = path.split('.');
  const segments = asked.split('.');
  const via = segments.slice(0, segments.length - rest.length).join('.');
  return `\`${via}\` is \`${component}\`, so \`${asked}\` is \`${path}\`.`;
}

/**
 * The import a part is used through: its record's, or one of its own for a
 * standalone export that import leaves out (`Input`'s names no `InputBase`).
 */
export function importOf(record: ComponentRecord, part: Part | null): string {
  if (!part?.standalone) return record.import;
  const named = (record.import.match(/\{([^}]*)\}/)?.[1] ?? '')
    .split(',')
    .map(name => name.trim());
  if (named.includes(part.path)) return record.import;
  const from = record.import.match(/\bfrom\s+(['"][^'"]+['"])/)![1];
  return `import { ${part.path} } from ${from};`;
}

/**
 * A record's parts past the root, as the lines that list them: its
 * sub-components, for a dot-path each, and the exports documented with it
 * (`InputBase`), for a name each.
 */
export function partLists(record: ComponentRecord): string[] {
  const rest = record.parts.slice(1);
  const subs = rest.filter(p => !p.standalone);
  const standalone = rest.filter(p => p.standalone);
  const out: string[] = [];
  if (subs.length) {
    out.push(
      `**Subcomponents:** ${subs.map(s => `\`${s.path}\``).join(', ')}. ` +
        `Call \`get_props\` with a dot-path for any of them.`
    );
  }
  if (standalone.length) {
    const names = standalone.map(p =>
      p.standalone === 'base'
        ? `\`${p.path}\`, which it renders`
        : `\`${p.path}\``
    );
    out.push(
      `**Documented here too:** ${names.join('; ')}. Call \`get_props\` with ` +
        `${standalone.length === 1 ? 'that name' : 'one of those names'} for its table.`
    );
  }
  return out;
}

/**
 * Where a name documented with a record but no part of it is (#1465): a hook,
 * function or constant the record's import line gives beside it, such as
 * `useDataTable`. It names the section of the page that documents it, when the
 * index has one, and the call that returns that section, or the page itself.
 */
export function documentedLine(
  name: string,
  section: string | undefined,
  record: ComponentRecord
): string {
  const inExamples =
    section !== undefined &&
    record.examples.some(
      e => e.title === section || e.title.startsWith(`${section} › `)
    );
  const call = inExamples
    ? `\`get_examples({ component: "${record.name}", query: ` +
      `${JSON.stringify(section)} })\``
    : record.doc
      ? `\`get_component({ name: "${record.name}", include: ["reference"] })\``
      : null;
  return (
    `\`${name}\` is documented with \`${record.name}\`` +
    (section ? `, in the section "${section}"` : '') +
    (call
      ? `, which ${call} returns.`
      : `, on its page: ${attributed(record.docsUrl)}.`)
  );
}

export function renderComponent(
  record: ComponentRecord,
  include: string[],
  focus?: PartFocus,
  {
    hasEntry,
    lead,
    install,
  }: Pick<PartOptions, 'hasEntry'> & {
    /** A line for under the heading: what the name asked for is to the record. */
    lead?: string;
    /** What an app adds to use the record's package, when that is not the library. */
    install?: string;
  } = {}
): string {
  const part =
    focus?.part && focus.part !== record.parts[0] ? focus.part : null;
  const out: string[] = [`# ${part ? part.path : record.name}`];
  if (lead) out.push(lead);
  if (focus?.asked) {
    out.push(throughLine(focus.asked, focus.part?.path ?? focus.wanted));
  }
  if (part?.standalone) {
    out.push(
      `${standaloneLine(part, record.name)} The props are its own; any ` +
        `examples, CSS variables and notes are \`${record.name}\`'s, and ` +
        `\`get_component({ name: "${record.name}" })\` has \`${record.name}\`'s ` +
        `own table.`
    );
    if (part.summary) out.push(attributedLinks(part.summary));
  } else if (part) {
    out.push(
      `\`${part.path}\` is a part of \`${record.name}\`, used through the import ` +
        `below. The props are the part's own; any examples, CSS variables and ` +
        `notes are the whole family's, and ` +
        `\`get_component({ name: "${record.name}" })\` has the family's table.`
    );
    if (part.summary) out.push(attributedLinks(part.summary));
  } else {
    if (focus && !focus.part) {
      out.push(
        `\`${record.name}\` has no part \`${focus.wanted}\`, so this is ` +
          `\`${record.name}\` itself. ` +
          (record.parts.length > 1
            ? `Its parts: ${record.parts
                .slice(1)
                .map(p => `\`${p.path}\``)
                .join(', ')}.`
            : 'It has no parts.')
      );
    }
    if (record.summary) out.push(attributedLinks(record.summary));
  }
  out.push(`\`\`\`tsx\n${importOf(record, part)}\n\`\`\``);
  if (install) out.push(install);

  // A page written as prose is opt-in, because useBulmaClasses' runs to tens of
  // thousands of characters. It used to be pushed unconditionally for every helper,
  // so the DEFAULT call returned all of it and no argument could ask for less.
  const reference = include.includes('reference') && referenceOf(record);
  if (record.kind === 'helper') {
    out.push(reference || renderHelperApi(record));
  } else {
    if (include.includes('props') && part) {
      out.push(renderPart(part, { heading: false, summary: false, hasEntry }));
    } else if (include.includes('props')) {
      const [root] = record.parts;
      // The root part's summary is the component's, already printed above; printed
      // again it doubled every answer's opening paragraph (#935).
      if (root) {
        out.push(
          renderPart(root, {
            heading: false,
            summary: root.summary !== record.summary,
          })
        );
      }
      out.push(...partLists(record));
    }
    // A component documented in prose (Theme) keeps its page alongside the table.
    // The pointer speaks of "this table", so it goes only where one was printed:
    // `include` replaces the default, and a call without `props` has none.
    if (reference) out.push('## Reference', reference);
    else if (record.doc && include.includes('props')) {
      out.push(referencePointer(record));
    }
  }

  if (include.includes('examples') && record.examples.length) {
    out.push('## Examples', renderExamples(record.examples.slice(0, 5)));
    if (record.examples.length > 5) {
      out.push(
        `_${record.examples.length - 5} more — call \`get_examples\` for the rest._`
      );
    }
  }
  // The variables of the component whose element this one renders. `include` can't
  // serve those on this call, so this one does point at get_css_variables.
  const from = cssVarsFromClause(record);
  if (include.includes('cssVars') && record.cssVars.length) {
    out.push('## CSS Variables', renderCssVars(record.cssVars));
    if (from) out.push(`${record.name} ${from}`);
  } else if (record.cssVars.length) {
    // Routing, not a second tool call: get_component can already serve this on the
    // call being made, so the fix is a pointer at `include`, not at get_css_variables.
    // A 20-run eval (issue #501) found get_css_variables reached 1/10 MCP-only builders
    // in an arm where every one themed the site by hand instead.
    out.push(
      `\`${record.name}\` has ${record.cssVars.length} CSS variable${
        record.cssVars.length === 1 ? '' : 's'
      } for theming — pass \`include: ["cssVars"]\` to see them.` +
        (from ? ` It ${from}` : '')
    );
  } else if (from) {
    out.push(noCssVarsOfItsOwn(record));
  } else if (record.theming) {
    out.push(
      ...(include.includes('cssVars')
        ? ['## Theming', attributedLinks(record.theming)]
        : [
            `\`${record.name}\`'s page says how to theme it, with the CSS ` +
              `variables it reads — pass \`include: ["cssVars"]\` to see that.`,
          ])
    );
  }
  if (include.includes('accessibility') && record.accessibility) {
    out.push('## Accessibility', attributedLinks(record.accessibility));
  }
  if (include.includes('related') && record.related.length) {
    out.push(`**Related:** ${record.related.map(r => `\`${r}\``).join(', ')}.`);
  }

  const links = [`Docs: ${attributed(record.docsUrl)}`];
  if (record.storybook) {
    links.push(`Storybook: ${attributed(record.storybook)}`);
  }
  out.push(links.join(' · '));
  return out.join('\n\n');
}

export function renderExamples(examples: Example[]): string {
  // Every line of a note is a comment, so the code stays code to paste.
  const comment = (note: string) =>
    note
      .split('\n')
      .map(line => `// ${line}\n`)
      .join('');
  return examples
    .map(
      e =>
        `### ${e.title}\n\n\`\`\`tsx\n${e.note ? comment(e.note) : ''}` +
        `${e.code}\n\`\`\``
    )
    .join('\n\n');
}

export function renderCssVars(vars: CssVar[]): string {
  const body = table(
    ['CSS Variable', 'Sass Variable', 'Default'],
    vars.map(v => [
      `\`${v.css}\``,
      v.sass ? `\`${v.sass}\`` : '—',
      `\`${v.default}\``,
    ])
  );
  // Where Bulma declares the default decides where an override has to go, and
  // getting that wrong is the single most common theming failure — including
  // by this function: collapsing compound-declared variables into the
  // override-via-className advice re-created #464 on the MCP surface.
  const scopes = new Set(vars.map(v => v.scope));
  const notes: string[] = [];
  if (scopes.has('root')) {
    notes.push(
      "Variables scoped `root` are declared on the component's own element — " +
        'override them there or via `className`; a value set on an ancestor ' +
        'is only inherited and loses to the component-level declaration.'
    );
  }
  if (scopes.has('root-and-element')) {
    notes.push(
      "Variables scoped `root-and-element` are declared on the component's " +
        'own element and again on one of its elements that takes nothing from ' +
        "it, such as Combobox's portaled `.combobox-menu.is-portal`. Override " +
        'them on the component with inline `style` or a `className` class ' +
        'loaded after the library styles, and on that element too, with a ' +
        'selector that matches it loaded after the library styles, or one ' +
        'that exceeds it.'
    );
  }
  if (scopes.has('compound')) {
    notes.push(
      'Variables scoped `compound` are declared on a compound selector ' +
        '(higher specificity than a single class): a lone class added via ' +
        '`className` loses — override with inline `style`, or a selector ' +
        'that exceeds that specificity (one that only matches it must ' +
        'load after the library styles to win by source order).'
    );
  }
  if (scopes.has('element')) {
    notes.push(
      'Variables scoped `element` are declared on a constituent element ' +
        '(e.g. `.tooltip-content`): values set via `className`, the `style` ' +
        'prop, or an ancestor are only inherited and lose — target the ' +
        'declaring element in your CSS.'
    );
  }
  if (scopes.has('global')) {
    notes.push(
      'Variables scoped `global` are declared on `:root` — override them ' +
        'there (or with the `Theme` component) to retheme every instance.'
    );
  }
  return `${body}\n\n${notes.join('\n\n')}`;
}

/**
 * get_css_variables' answer for one component, given the rows it asked for: all of
 * `record.cssVars`, or the ones matching `query`.
 *
 * A component that renders another component's element (`cssVarsFrom`) is styled by
 * that component's variables too, for the colors and modifiers it accepts, so the
 * answer names the call that lists them, under its own rows when it has some and in
 * their place when it has none. "Registers no CSS variables" on its own reads as "this
 * can't be themed", and sends an agent to custom CSS (#1045).
 */
export function renderCssVarsAnswer(
  record: ComponentRecord,
  vars: CssVar[],
  query?: string
): string {
  if (vars.length) {
    const rows = `# ${record.name} CSS variables\n\n${renderCssVars(vars)}`;
    // The query found its answer in these rows, so it stays behind: carried on, it
    // would ask the other component for this one's own names and find nothing.
    const whole = cssVarsFromClause(record);
    return whole ? `${rows}\n\n${record.name} ${whole}` : rows;
  }
  const from = cssVarsFromClause(record, query);
  if (!from && record.theming) {
    // A chart reads variables no stylesheet registers. "None" alone reads as
    // "can't be themed", so its page's own section answers instead.
    const mentions =
      query !== undefined &&
      record.theming.toLowerCase().includes(query.toLowerCase());
    return (
      `${record.name} registers no CSS variables in a stylesheet. It reads ` +
      `the ones its page lists` +
      (query
        ? mentions
          ? `, which mention "${query}"`
          : `, which do not mention "${query}"`
        : '') +
      `:\n\n${attributedLinks(record.theming)}`
    );
  }
  if (!from) {
    return `${record.name} registers no CSS variables${
      query ? ` matching "${query}"` : ''
    }.`;
  }
  // "Matching" only for a query that found none of its own rows, the way the plain
  // sentence above keys it on the query.
  return record.cssVars.length && query
    ? `${record.name} registers no CSS variables matching "${query}". It ${from}`
    : noCssVarsOfItsOwn(record, query);
}

/**
 * The clause naming the component whose element `record` renders and the call that
 * lists its variables, or null when it renders its own. It starts at the verb, for the
 * caller to put the component's name or "It" in front. `query` goes on into the call.
 */
function cssVarsFromClause(
  record: ComponentRecord,
  query?: string
): string | null {
  const from = record.cssVarsFrom;
  if (!from) return null;
  return (
    `renders ${from}'s element, so ${from}'s variables style it` +
    `${record.cssVars.length ? ' too' : ''}, for the colors and modifiers it ` +
    `accepts. They are in \`get_css_variables({ ` +
    `component: "${from}"${query ? `, query: ${JSON.stringify(query)}` : ''} })\`.`
  );
}

/** What both tools say for a component with `cssVarsFrom` and no rows of its own. */
function noCssVarsOfItsOwn(record: ComponentRecord, query?: string): string {
  return (
    `${record.name} registers no CSS variables of its own. ` +
    `It ${cssVarsFromClause(record, query)}`
  );
}

/**
 * The catalog by category. A category whose components all come from a
 * package beside the library says so under its heading, with the command that
 * adds it, since every name below it imports from there: an agent choosing a
 * chart from this list would otherwise reach for the library's package.
 */
export function renderCatalog(
  entries: CatalogEntry[],
  {
    library,
    packages = [],
  }: {
    /** The library's name, whose categories need no such line. */
    library?: string;
    /** The packages the index documents. */
    packages?: PackageInfo[];
  } = {}
): string {
  const byCategory = new Map<string, CatalogEntry[]>();
  for (const e of entries) {
    const list = byCategory.get(e.category) ?? [];
    list.push(e);
    byCategory.set(e.category, list);
  }
  const fromLine = (list: CatalogEntry[]) => {
    const [first] = list;
    const pkg = packages.find(p => p.name === first.package);
    if (!pkg || pkg.name === library) return [];
    if (list.some(e => e.package !== pkg.name)) return [];
    return [
      `From \`${pkg.name}\`, a package of its own ` +
        `(\`${installCommand(pkg)}\`); \`get_component\` has its peers' versions.`,
    ];
  };
  return [...byCategory]
    .map(([category, list]) =>
      [
        `## ${category}`,
        ...fromLine(list),
        ...list.map(
          e =>
            `- **${e.name}**${e.compound ? ' (compound)' : ''} — ${attributedLinks(
              e.purpose
            )}`
        ),
      ].join('\n')
    )
    .join('\n\n');
}

export function renderSkills(skills: Skill[]): string {
  return skills
    .map(s =>
      [
        `## ${s.name}`,
        s.description,
        s.references.length
          ? `References: ${s.references.map(r => `\`${r.id}\``).join(', ')} — ` +
            `call \`get_skill\` with \`reference\` to read one.`
          : null,
        `MCP prompt: \`${s.promptName}\`.`,
      ]
        .filter(Boolean)
        .join('\n\n')
    )
    .join('\n\n');
}

/** Wrap a body as an MCP text result, appending the version note when there is one. */
export function textResult(body: string, note: string | null) {
  return {
    content: [
      { type: 'text' as const, text: note ? `${body}\n\n${note}` : body },
    ],
  };
}

export function errorResult(message: string) {
  return {
    isError: true,
    content: [{ type: 'text' as const, text: message }],
  };
}

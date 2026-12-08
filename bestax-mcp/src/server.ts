/**
 * The bestax MCP server.
 *
 * The tools, the resource templates, and one prompt per Agent Skill — all
 * built from the generated index in `data/`, so nothing here carries a list
 * that can drift from the library.
 *
 * Two things shape the surface:
 *
 * 1. PROGRESSIVE DISCLOSURE. `search_bestax` and `list_components` are cheap
 *    and every result names the tool to call next; the expensive things (full
 *    prop tables, 24 usage examples, a 23 KB skill reference) are separate
 *    calls. A server that returns everything on the first call spends the
 *    context the client needs for the actual task.
 *
 * 2. MORE THAN A PROP LOOKUP. bestax is a component library with opinions —
 *    helper props instead of inline styles, `--bulma-*` overrides instead of
 *    hand-written CSS, Field/Control composition instead of bare inputs. Those
 *    live in the skills, so the skills ship as prompts and resources rather
 *    than being left to a separate install step.
 */
import {
  McpServer,
  ResourceTemplate,
} from '@modelcontextprotocol/sdk/server/mcp.js';
import { ErrorCode, McpError } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

import { classTokens, lookupClasses, renderLookup } from './bulma-classes.js';
import {
  documentedExport,
  dotPath,
  loadBulmaClasses,
  loadCatalog,
  loadComponent,
  loadServerVersion,
  loadSkills,
  loadSkillFile,
  resolveName,
  type ComponentRecord,
  type Part,
  type Skill,
} from './data.js';
import {
  documentedLine,
  errorResult,
  HELPER_PROPS_PAGE,
  installLine,
  packageLine,
  inWords,
  partLists,
  renderCatalog,
  renderComponent,
  renderCssVarsAnswer,
  renderExamples,
  renderHelperApi,
  renderPart,
  renderSkills,
  referenceOf,
  referencePointer,
  table,
  textResult,
  throughLine,
  type PartFocus,
} from './format.js';
import {
  GROUP_NAMES,
  reflowTables,
  renderHelperDefault,
  renderHelperGroup,
  resolveGroup,
} from './helper-props.js';
import {
  callsExport,
  searchAll,
  skillSections,
  suggest,
  usesExport,
  type HitKind,
  type SkillSection,
} from './search.js';
import {
  missingInstallNote,
  resolveVersions,
  versionNote,
  type VersionInfo,
} from './version.js';

const ALL_KINDS: HitKind[] = [
  'component',
  'prop',
  'example',
  'css-var',
  'skill',
];
/**
 * Bounds on the free-text arguments, because this is a single-threaded stdio process and
 * every one of them feeds a linear scan.
 *
 * Unbounded, `query` reached `new RegExp` per term per haystack over ~1,500 props and ~900
 * examples: 3,000 terms blocked the event loop for 5.8 s, and a single ~40 KB token threw
 * "Regular expression too large" and reflected the whole query back as the error text. An
 * unbounded `name` fed the not-found suggester's edit-distance scan — 1 MB blocked for 9.3 s.
 * Rejecting at the schema costs the model one retry with a readable message; the alternative
 * costs every other request on the connection.
 *
 * Both limits sit far above any real value: the longest component name is 20 characters and
 * a useful search query is a handful of words.
 */
const MAX_NAME = 100;
const MAX_QUERY = 200;
/** A class string, which runs longer than a query; each class is a table read. */
const MAX_CLASSES = 1000;
/** How many titles `get_examples` names of the examples its limit left out. */
const MAX_TITLES_LEFT = 10;

/**
 * Every tool here answers from a read-only index that ships inside this package: nothing
 * writes, nothing calls out to the network, and the same arguments always reach the same
 * committed files. Saying so is what lets a client stop asking the user to approve a
 * documentation lookup — without these hints, a well-behaved client must treat every call as
 * potentially destructive and prompt.
 */
const READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

const INCLUDES = [
  'props',
  'examples',
  'cssVars',
  'accessibility',
  'related',
  // The whole page, for one written as prose (helpers/: hooks, and the components
  // documented there, such as Theme). Opt-in because useBulmaClasses' runs to tens of
  // thousands of characters and it used to arrive on the default call whether asked for
  // or not.
  'reference',
] as const;

/**
 * What the `bestax://components/{name}` resource renders. Everything except `reference` —
 * a resource takes no arguments, so a caller has no way to decline it, and for
 * useBulmaClasses that one member is the difference between ~2.5 KB and 53 KB.
 */
const RESOURCE_INCLUDES = INCLUDES.filter(i => i !== 'reference');

/**
 * The component Theme exists to set Bulma's global variables, so it declares none of
 * its own, and "registers no CSS variables" read as if it had nothing to do with them.
 */
const THEME = 'Theme';

/**
 * A lookup that found nothing, as the protocol error a client can tell apart from a
 * crash. A plain throw from a resource callback reached the client as -32603, an
 * internal error, for what was only a name that does not exist (#935). InvalidParams
 * is what the SDK itself answers for a URI no template matches, so the two misses look
 * the same to a client.
 */
const notFoundError = (message: string) =>
  new McpError(ErrorCode.InvalidParams, message);

/**
 * The part a name asks for: one a dot-path names, or the one an export documented
 * with this record is (`InputBase`, `Thead` for `Table.Thead`). Null for the record
 * itself.
 */
async function wantedPath(input: string): Promise<string | null> {
  return dotPath(input) ?? (await documentedExport(input))?.entry.path ?? null;
}

/** The part a dot-path names in a record, as spelled there or in any letter case. */
function findPart(record: ComponentRecord, path: string): Part | undefined {
  return (
    record.parts.find(p => p.path === path) ??
    record.parts.find(p => p.path.toLowerCase() === path.toLowerCase())
  );
}

/**
 * The record a dot-path names a part of, and the path as that record spells it.
 * A static that is a component with an entry of its own hands the rest of the
 * path to that component's record: `Stats.Stat` is `Stat`, so `Stats.Stat.Label`
 * is `Stat.Label` (#1480). Only a part's `component` is followed, so the rest of
 * a path through `Combobox.Menu`, which is no export of its own, stays
 * Combobox's rather than going to `Menu`, another component. A path the record
 * names a part for as it stands (`Card.Header.Title`) is never followed.
 */
async function followPath(
  record: ComponentRecord,
  wanted: string
): Promise<{ record: ComponentRecord; wanted: string }> {
  if (findPart(record, wanted)) return { record, wanted };
  const { components } = await loadCatalog();
  const segments = wanted.split('.');
  // The longest prefix first, so a static inside another static wins. Each
  // step leaves a shorter path than it took, so the walk ends.
  for (let i = segments.length - 1; i >= 2; i--) {
    const via = findPart(record, segments.slice(0, i).join('.'))?.component;
    if (via && components.some(c => c.name === via)) {
      return followPath(
        await loadComponent(via),
        [via, ...segments.slice(i)].join('.')
      );
    }
  }
  return { record, wanted };
}

/**
 * What a name names: the record whose part it is, with that part, or the record
 * as resolved and no focus for a name that asks for none.
 */
async function focusOn(
  record: ComponentRecord,
  input: string
): Promise<{ record: ComponentRecord; focus?: PartFocus }> {
  const asked = await wantedPath(input);
  if (!asked) return { record };
  const followed = await followPath(record, asked);
  const focus: PartFocus = {
    wanted: followed.wanted,
    part: findPart(followed.record, followed.wanted) ?? null,
  };
  if (followed.wanted !== asked) focus.asked = asked;
  return { record: followed.record, focus };
}

/**
 * What an answer about a record opens with when the name asked for is
 * documented with it but is no part of it, such as the hook `useDataTable`
 * (#1465). Undefined for any other name.
 */
async function noPartLine(
  input: string,
  record: ComponentRecord
): Promise<string | undefined> {
  const documented = await documentedExport(input);
  if (!documented || documented.entry.path) return undefined;
  return documentedLine(documented.name, documented.entry.section, record);
}

/**
 * Load every component record. `search_bestax` needs this much, and so does a
 * `get_css_variables` search, for the Theming sections only records carry.
 */
async function allComponents(): Promise<ComponentRecord[]> {
  const catalog = await loadCatalog();
  return Promise.all(catalog.components.map(c => loadComponent(c.name)));
}

/**
 * Every section of every skill's SKILL.md and reference documents, which
 * `search_bestax` reads for a skill hit. The examples are code, which the
 * component examples already answer for. A document this build lacks
 * (`loadSkillFile` says how to sync them) costs its sections, not the search.
 */
async function allSkillSections(skills: Skill[]): Promise<SkillSection[]> {
  const docs = skills.flatMap(skill => [
    { skill, reference: undefined, file: undefined },
    ...skill.references.map(ref => ({
      skill,
      reference: ref.id,
      file: ref.file,
    })),
  ]);
  const read = await Promise.all(
    docs.map(({ skill, reference, file }) =>
      loadSkillFile(skill.dir, file).then(
        md => skillSections(skill.name, reference, md),
        () => []
      )
    )
  );
  return read.flat();
}

export interface CreateServerOptions {
  /** Directory to resolve the consumer's installed library from. */
  cwd?: string;
}

export async function createServer(
  options: CreateServerOptions = {}
): Promise<McpServer> {
  const catalog = await loadCatalog();
  const skills = await loadSkills();
  const entries = new Set(catalog.components.map(c => c.name));
  const hasEntry = (name: string) => entries.has(name);
  // The library, and the packages beside it that the index documents too, such
  // as the charts. A component of one of those imports from it, and an app adds
  // it and its peers on their own.
  const library = catalog.generatedFrom.package;
  const beside = catalog.packages.filter(p => p.name !== library);
  const catalogPackages = { library, packages: catalog.packages };
  const installFor = (record: ComponentRecord) => {
    const pkg = catalog.packages.find(p => p.name === record.package);
    return pkg && pkg.name !== library ? installLine(pkg) : undefined;
  };
  // The same, as one line atop get_props' and get_examples' answers, whose
  // tables and code name no package.
  const fromFor = (record: ComponentRecord) => {
    const pkg = catalog.packages.find(p => p.name === record.package);
    return pkg && pkg.name !== library
      ? `${packageLine(record.name, pkg)}\n\n`
      : '';
  };
  // The categories a package's components are listed under, by id.
  const categoriesOf = (pkg: string) =>
    catalog.categories
      .filter(c =>
        catalog.components.some(e => e.category === c.id && e.package === pkg)
      )
      .map(c => `"${c.id}"`);
  const versions: VersionInfo = await resolveVersions(
    catalog.generatedFrom.version,
    options.cwd
  );
  // The drift warning rides on every answer while it applies; the note that nothing
  // was found to check against is said once.
  let missingSaid = false;
  const note = () => {
    const drift = versionNote(versions);
    if (drift || missingSaid) return drift;
    const missing = missingInstallNote(versions);
    missingSaid = missing !== null;
    return missing;
  };

  // Skill names as get_skill takes them: the directory name, or the short prompt name.
  const findSkill = (name: string): Skill | undefined => {
    const lower = name.toLowerCase();
    const key = lower.replace(/^bestax-/, '');
    return skills.find(
      s => s.promptName.toLowerCase() === key || s.name.toLowerCase() === lower
    );
  };
  // A reference or an example: get_skill reads both under `reference`, and lists both.
  const skillDocs = (skill: Skill) => [...skill.references, ...skill.examples];
  // Read on the first search that wants skills, then kept: the documents are
  // part of the package and do not change while it runs.
  let sectionsRead: Promise<SkillSection[]> | undefined;
  const skillSectionsOnce = () => (sectionsRead ??= allSkillSections(skills));
  // Completion for a skill name, by either name, filtered by what has been typed.
  const completeSkill = (value: string) => {
    const typed = value.toLowerCase();
    return skills
      .filter(
        s =>
          s.name.toLowerCase().startsWith(typed) ||
          s.promptName.toLowerCase().startsWith(typed)
      )
      .map(s => s.name);
  };

  const server = new McpServer(
    // The server's own version, as the protocol defines serverInfo. It used to be the
    // library version the index documents, which left a client no way to tell which
    // server it was talking to (#935); that version is in the instructions below.
    { name: 'bestax', version: await loadServerVersion() },
    {
      // "Start with list_components" is measured, not assumed. Across twenty eval runs
      // (eval/agent-loop/runs-v2/aggregate.md) list_components was called by 10/10 builders
      // and search_bestax by 0/10 — despite this string previously naming search as the
      // entry point. A cold-start builder's first question is "what does this library
      // have?", which is enumeration; search answers "what is the thing called X?", which
      // only arises once you know what you are missing. The docs were wrong about the first
      // move, not the builders.
      instructions:
        `Documentation for @allxsmith/bestax-bulma ${catalog.generatedFrom.version} — ` +
        `React components for Bulma v1` +
        (beside.length
          ? ` — and for ${inWords(
              beside.map(
                p => `${p.name} (category ${categoriesOf(p.name).join(', ')})`
              )
            )}, which ${
              beside.length === 1
                ? 'is a package of its own'
                : 'are packages of their own'
            } ` +
            `beside it: a component's import names its package, and ` +
            `get_component says what to install for one`
          : '') +
        `. Start with list_components to see what exists; ` +
        `its output names the tool to call next. Use search_bestax when you need a ` +
        `component whose name you do not know. Before writing any styling by hand, call ` +
        `get_helper_props: this library expects spacing, colour and typography ` +
        `to go through helper props rather than inline styles, and theming to go ` +
        `through --bulma-* variables rather than custom CSS. Before writing a Bulma ` +
        `class, call lookup_bulma_classes: it names the component and props that ` +
        `render it.`,
    }
  );

  // Appended to every list_components answer, for the same reason the inline-style rule
  // moved into get_helper_props: put guidance where the traffic already is.
  //
  // The eval (eval/agent-loop/runs-v2/aggregate.md) measured which tools ten MCP-only
  // builders actually reached for. list_components: 10/10. search_bestax, which the server's
  // own instructions name as the entry point: 0/10 — every builder enumerated instead of
  // searching, and its results are what would otherwise have named the next tool.
  // get_css_variables: 1/10, in an arm where every single run themed the site.
  //
  // The skills line is the important one. Builders pulled bestax-theming 10/10 and
  // bestax-layout-scaffold 2/10, and layout-scaffold is the only place the no-inline-style
  // rule lives — the two runs that pulled it are the only two that wrote zero inline styles.
  // Nothing was telling them it existed at the moment they were choosing components.
  const NEXT_STEPS =
    `\n\n---\n\n` +
    `**Next:** \`get_component({ name })\` for props, examples and CSS variables · ` +
    `\`get_props\` for one table, including compound parts like \`Navbar.Brand\` · ` +
    `\`get_examples\` for working \`tsx\` · \`get_css_variables\` **before** theming a ` +
    `component by hand.\n\n` +
    `**Before writing layout or styling**, read the how-to guides — they carry rules the ` +
    `prop tables do not. \`get_skill({ name: "bestax-layout-scaffold" })\` has the ` +
    `inline-style → helper-prop mapping (this library expects props, not \`style={{}}\` ` +
    `and not hand-written Bulma classes); ` +
    `\`get_skill({ name: "bestax-custom-component" })\` has the spine every reusable ` +
    `component needs. \`list_skills\` has all seven.`;

  // A section of a skill, from its heading to the next, with its tables
  // reflowed, since no model reads their column padding. Null when the skill or
  // the heading is missing, which costs the caller its preamble and nothing else.
  const skillSection = async (
    skill: string,
    heading: string
  ): Promise<string | null> => {
    try {
      const md = await loadSkillFile(skill);
      const start = md.indexOf(heading);
      if (start < 0) return null;
      const end = md.indexOf('\n## ', start + 1);
      return reflowTables(md.slice(start, end < 0 ? undefined : end).trimEnd());
    } catch {
      return null;
    }
  };

  // The three components that lose to a core-Bulma near-miss, for the unfiltered
  // list_components answer only.
  //
  // Why it exists: eval/agent-loop/runs-v4 measured bestax-layout-scaffold reaching 4
  // builders in 10, and that arm came out a flat null against its control. The four it did
  // reach used LinkButton 4/4 where the other six went 1/6, and every miss shipped one of
  // the substitutions the table names. Guidance only counts where it is delivered, and
  // list_components is called by 10/10.
  //
  // Why unfiltered only: the footer is a fixed cost on a variable-size answer.
  // list_components({category:"grid"}) returns 241 characters of listing, and an
  // unconditional near-miss block made that response 86% boilerplate. On the unfiltered call
  // it is ~11%, and that is also the moment a builder is actually choosing components — a
  // category filter means they have already chosen.
  //
  // Sourced from the skill rather than paraphrased, for the same reason as inlineStyleRule
  // below: the hardcoded copy this replaces had already drifted from it, naming LinkButton
  // with no variant prop and dropping the controlled-component alternative. The provenance
  // paragraph is skipped — how our eval went is not something a builder needs in context.
  const nearMissRule = async (): Promise<string> => {
    const heading = '## Three components core Bulma will talk you out of';
    const section = await skillSection('bestax-layout-scaffold', heading);
    // Keep the heading and everything from the table onward; drop the prose between them.
    const table = section?.indexOf('\n| ') ?? -1;
    if (!section || table < 0) return '';
    return `\n\n${heading}\n${section.slice(table)}`;
  };

  // The single highest-leverage thing this server says, prepended to every
  // get_helper_props answer.
  //
  // Why here: a 20-run eval (eval/agent-loop/runs-v2/aggregate.md) found that all ten
  // MCP-only runs called get_helper_props, and eight of them still wrote 46-162 inline
  // styles — while all ten skills-channel runs wrote zero. The two MCP runs that wrote zero
  // were exactly the two that pulled bestax-layout-scaffold, which is the only place the
  // prohibition and its mapping table live. Skills auto-trigger on description match; an MCP
  // tool has to be asked for, and nobody asks for layout guidance when the task does not
  // sound like layout. So the rule is moved to the tool everyone already calls.
  //
  // Sourced from the skill rather than copied, so the two cannot drift. Failure is
  // non-fatal: a missing or restructured skill costs the preamble, never the reference.
  //
  // Its table goes without the column padding, as the reference after it has:
  // every call carried it, and it left no room under 10k for the version warning
  // after the answer.
  const inlineStyleRule = async (): Promise<string> => {
    const section = await skillSection(
      'bestax-layout-scaffold',
      '## Inline style → helper prop mapping'
    );
    if (!section) return '';
    return (
      `**Do not write inline \`style={{ … }}\`, and do not hand-write Bulma ` +
      `\`className\`s** (\`lookup_bulma_classes\` translates one you had in ` +
      `mind). Spacing, typography, flex and visibility are props on most ` +
      `components, and colour on many. Translate the declaration you were about to ` +
      `inline using the table below; if nothing matches (\`maxWidth\`, a ` +
      `one-off gradient), add a named class to the project stylesheet and pass ` +
      `it via \`className\` — still never inline \`style\`.\n\n${section}\n\n---\n\n`
    );
  };

  const notFound = async (name: string) => {
    const names = catalog.components.map(c => c.name);
    const near = suggest(name, names);
    return errorResult(
      `No component named "${name}". ` +
        (near.length
          ? `Did you mean ${near.map(n => `"${n}"`).join(', ')}? `
          : '') +
        `Call list_components to see all ${names.length}.`
    );
  };

  // -- Discovery ------------------------------------------------------------

  server.registerTool(
    'search_bestax',
    {
      title: 'Search bestax',
      annotations: READ_ONLY,
      description:
        'Search components, props, usage examples, CSS variables and agent ' +
        'skills at once. The entry point — each hit names the tool to call for ' +
        'the full thing. Use this before guessing a component name.',
      inputSchema: {
        query: z
          .string()
          .max(MAX_QUERY)
          .describe(
            'What you are looking for, e.g. "date picker" or "spacing"'
          ),
        kind: z
          .enum(['component', 'prop', 'example', 'css-var', 'skill', 'all'])
          .optional()
          .describe('Restrict to one kind of result. Defaults to all.'),
        limit: z.number().int().min(1).max(50).optional(),
      },
    },
    async ({ query, kind, limit }) => {
      if (!query.trim()) {
        return errorResult(
          'Pass something to search for, e.g. "date picker" or "spacing". ' +
            'Call list_components for the full catalog.'
        );
      }
      const kinds = !kind || kind === 'all' ? ALL_KINDS : [kind as HitKind];
      // Prop and example hits need every component record; the other kinds are
      // answerable from the catalog alone, so don't pay for them.
      const needsAll = kinds.includes('prop') || kinds.includes('example');
      const hits = searchAll(
        query,
        catalog,
        needsAll ? await allComponents() : [],
        skills,
        kinds,
        kinds.includes('skill') ? await skillSectionsOnce() : []
      ).slice(0, limit ?? 15);

      if (!hits.length) {
        return textResult(
          `No matches for "${query}". Call list_components for the full catalog, ` +
            `or list_skills for the how-to guides.`,
          note()
        );
      }
      return textResult(
        table(
          ['Kind', 'Name', 'Detail', 'Next'],
          hits.map(h => [h.kind, h.name, h.detail, `\`${h.next}\``])
        ),
        note()
      );
    }
  );

  server.registerTool(
    'list_components',
    {
      title: 'List components',
      annotations: READ_ONLY,
      description:
        `Every documented component of ${inWords(
          catalog.packages.map(p => p.name)
        )}, with a one-line purpose, grouped by category. Cheap — use it to ` +
        'find the right name before calling get_component.',
      inputSchema: {
        category: z
          .string()
          .optional()
          .describe(catalog.categories.map(c => c.id).join(', ')),
      },
    },
    async ({ category }) => {
      const entries = category
        ? catalog.components.filter(
            c => c.category.toLowerCase() === category.toLowerCase()
          )
        : catalog.components;
      if (!entries.length) {
        return errorResult(
          `No category "${category}". Available: ${catalog.categories
            .map(c => c.id)
            .join(', ')}.`
        );
      }
      const nearMiss = category ? '' : await nearMissRule();
      return textResult(
        renderCatalog(entries, catalogPackages) + NEXT_STEPS + nearMiss,
        note()
      );
    }
  );

  // -- Component detail -----------------------------------------------------

  server.registerTool(
    'get_component',
    {
      title: 'Get component documentation',
      annotations: READ_ONLY,
      description:
        'Import statement, summary and prop table for one component, and what ' +
        'to install for one from a package beside the library. Add ' +
        '`include` for examples, CSS variables, accessibility notes or related ' +
        'components. A dot-path like "Navbar.Brand" answers with that part.',
      inputSchema: {
        name: z
          .string()
          .max(MAX_NAME)
          .describe(
            'Component name or dot-path, e.g. "Button" or "Navbar.Brand"'
          ),
        include: z
          .array(z.enum(INCLUDES))
          .optional()
          .describe('Extra sections. Defaults to ["props"].'),
      },
    },
    async ({ name, include }) => {
      const resolved = await resolveName(name);
      if (!resolved) return notFound(name);
      const { record, focus } = await focusOn(
        await loadComponent(resolved),
        name
      );
      return textResult(
        renderComponent(record, include ?? ['props'], focus, {
          hasEntry,
          lead: await noPartLine(name, record),
          install: installFor(record),
        }),
        note()
      );
    }
  );

  server.registerTool(
    'get_props',
    {
      title: 'Get props',
      annotations: READ_ONLY,
      description:
        'The prop table for a component, or for one part of a compound family ' +
        '(pass a dot-path like "Navbar.Brand"). Cheaper than get_component when ' +
        'the props are all you need.',
      inputSchema: {
        component: z
          .string()
          .max(MAX_NAME)
          .describe('Component name, e.g. "Navbar"'),
        path: z
          .string()
          .max(MAX_NAME)
          .optional()
          .describe('Dot-path of a subcomponent, e.g. "Navbar.Brand"'),
      },
    },
    async ({ component, path }) => {
      const resolved = await resolveName(component);
      if (!resolved) return notFound(component);
      const named = await loadComponent(resolved);
      // A hook, function or constant documented with the record names its
      // section, and the answer is the record's (#1465).
      const documentedAs = await noPartLine(component, named);

      if (named.kind === 'helper') {
        // The signature itself rather than a pointer at a tool that has it, so the
        // question is answered on this call. A hook of a package beside the library
        // (the AI kit's `useChat`) names it first, since the signature names none.
        return textResult(
          `# ${named.name}\n\n${fromFor(named)}` +
            `${documentedAs ? `${documentedAs}\n\n` : ''}` +
            renderHelperApi(named),
          note()
        );
      }

      // A dot-path given as `path`, or folded into `component` ("Navbar.Brand"), or
      // the part an export documented with this record is ("InputBase").
      const asked =
        path ??
        (component.includes('.') ? component : await wantedPath(component));
      if (!asked) {
        const body = [
          ...(documentedAs
            ? [`${documentedAs} The props below are \`${named.name}\`'s.`]
            : []),
          renderPart(named.parts[0], { heading: false }),
          ...partLists(named),
        ];
        if (named.doc) body.push(referencePointer(named));
        return textResult(
          `# ${named.name}\n\n${fromFor(named)}${body.join('\n\n')}`,
          note()
        );
      }

      // A path through a static that is a component of its own names a part of
      // that component's record, and the answer says which (#1480).
      const { record, wanted } = await followPath(named, asked);
      const part = findPart(record, wanted);
      const through =
        wanted === asked ? '' : throughLine(asked, part?.path ?? wanted);
      const lead = through && `${through} `;
      if (!part) {
        // `path` reads like it could take a prop ("Button.isLoading"), and the old
        // answer listed the parts without saying a prop is the wrong thing to pass.
        const subs = record.parts.slice(1).map(p => p.path);
        const [nearPart] = suggest(wanted, subs, 1);
        // `Carousel.Item` for `CarouselItem`: no dot-path names a separate export.
        if (record.parts.find(p => p.path === nearPart)?.standalone) {
          return errorResult(
            `${lead}${record.name} has no "${wanted}". Did you mean "${nearPart}"? It is ` +
              `a separate export, not a dot-path, so it is written <${nearPart}>, ` +
              `and its props are in get_props({ component: "${nearPart}" }).`
          );
        }
        const tail = wanted.split('.').pop() ?? wanted;
        const [prop] = suggest(
          tail,
          [...new Set(record.parts.flatMap(p => p.props.map(r => r.name)))],
          1
        );
        return errorResult(
          `${lead}"${wanted}" is not a part of ${record.name}. ` +
            (nearPart ? `Did you mean "${nearPart}"? ` : '') +
            `\`path\` names a subcomponent, such as "Navbar.Brand", not a prop. ` +
            (subs.length
              ? `${record.name}'s are ${subs.map(p => `"${p}"`).join(', ')}. `
              : `${record.name} has none. `) +
            (prop
              ? `If you meant the prop \`${prop}\`, it is in ` +
                `get_props({ component: "${record.name}" }).`
              : `Its props are in get_props({ component: "${record.name}" }).`)
        );
      }
      return textResult(
        fromFor(record) +
          (through && `${through}\n\n`) +
          renderPart(part, { owner: record.name, hasEntry }),
        note()
      );
    }
  );

  server.registerTool(
    'get_examples',
    {
      title: 'Get usage examples',
      annotations: READ_ONLY,
      description:
        "Working examples from the component's documentation page. Every one " +
        'is executed on the docs site, so they compile against this version.',
      inputSchema: {
        component: z.string().max(MAX_NAME),
        query: z
          .string()
          .max(MAX_QUERY)
          .optional()
          .describe('Filter by example heading or code, e.g. "loading"'),
        limit: z.number().int().min(1).max(30).optional(),
      },
    },
    async ({ component, query, limit }) => {
      const resolved = await resolveName(component);
      if (!resolved) return notFound(component);
      // A dot-path names a part, through a static that is a component of its
      // own when it runs through one, as in get_props: `Stats.Stat.Label` is
      // `Stat.Label`, whose examples are Stat's (#1578).
      const loaded = await loadComponent(resolved);
      const { record, focus } = dotPath(component)
        ? await focusOn(loaded, component)
        : { record: loaded, focus: undefined };
      const part =
        focus?.part && focus.part !== record.parts[0] ? focus.part : null;
      // An export documented with this record has the page's examples that use
      // it, and none when no example does (`InputBase`, beside `Input`'s).
      const documented = await documentedExport(component);
      const name = documented?.name ?? part?.path ?? record.name;
      const path = documented?.entry.path;
      const using = documented
        ? record.examples.filter(e =>
            path
              ? usesExport(e.code, documented.name, path)
              : callsExport(e.code, documented.name)
          )
        : part
          ? // By its own export's name too (`<Thead>` for `Table.Thead`), as
            // the bare name is matched above.
            record.examples.filter(e =>
              usesExport(e.code, part.component ?? part.path, part.path)
            )
          : record.examples;
      if (path && !using.length) {
        return textResult(
          `\`${name}\` has no examples of its own. It is documented with ` +
            `\`${record.name}\`` +
            (documented?.entry.standalone === 'base'
              ? ', which renders it'
              : '') +
            `, and \`get_examples({ component: "${record.name}" })\` has ` +
            `${record.name}'s.`,
          note()
        );
      }
      // One that is no part of the record, a hook or a function, is answered by
      // the record it is documented with: the examples that call it, or all of
      // them when none does, so `notification` gets Notification's (#1465). A
      // part has the examples that use it, or all of its record's when none
      // does, since those are the family's.
      const examples = using.length ? using : record.examples;
      const where =
        documented && !path
          ? `${documentedLine(name, documented.entry.section, record)} `
          : '';
      const through = focus?.asked
        ? `${throughLine(focus.asked, part?.path ?? focus.wanted)} `
        : '';
      const which = part
        ? using.length
          ? `From \`${record.name}\`'s documentation page, the ones that use ` +
            `\`${part.path}\`.`
          : `No example on \`${record.name}\`'s documentation page uses ` +
            `\`${part.path}\`, so these are all of \`${record.name}\`'s.`
        : through &&
          `\`${record.name}\` has no part \`${focus?.wanted}\`, so these are ` +
            `all of its examples.`;
      const q = query?.toLowerCase();
      const matches = q
        ? examples.filter(
            e =>
              e.title.toLowerCase().includes(q) ||
              e.code.toLowerCase().includes(q)
          )
        : examples;

      if (!matches.length) {
        return textResult(
          query
            ? `No ${name} examples match "${query}". It has ` +
                `${examples.length}: ${examples.map(e => e.title).join(', ')}.`
            : `${where}${record.name} has no examples on its documentation page.`,
          note()
        );
      }
      const shown = matches.slice(0, limit ?? 8);
      // What the limit left out, by title, so a small limit can't hide a whole
      // way of writing the component: Modal's compound form comes after its
      // props form on the page (#1236).
      // A long page's list is cut short too, since every call would carry it.
      const left = [...new Set(matches.slice(shown.length).map(e => e.title))];
      const named = left
        .slice(0, MAX_TITLES_LEFT)
        .map(title => `"${title}"`)
        .join(', ');
      const unnamed = left.length - MAX_TITLES_LEFT;
      return textResult(
        `# ${name} examples\n\n` +
          fromFor(record) +
          (path
            ? `From \`${record.name}\`'s documentation page, the ones that use it.\n\n`
            : '') +
          (where &&
            `${where}${
              using.length
                ? 'These are the examples that call it.'
                : `No example calls it, so these are all of \`${record.name}\`'s.`
            }\n\n`) +
          (which ? `${through}${which}\n\n` : '') +
          renderExamples(shown) +
          (left.length > 0
            ? `\n\n**Not shown** under this limit, ${matches.length - shown.length} ` +
              `more: ${named}${unnamed > 0 ? `, and ${unnamed} other titles` : ''}. ` +
              `Pass a title as \`query\` in \`get_examples({ component: ` +
              `"${name}", query })\`, or raise \`limit\`.`
            : ''),
        note()
      );
    }
  );

  // -- Styling --------------------------------------------------------------

  server.registerTool(
    'get_css_variables',
    {
      title: 'Get CSS and Sass variables',
      annotations: READ_ONLY,
      description:
        'The --bulma-* custom properties a component reads, with their Sass ' +
        'names and defaults. This is how you restyle bestax — reach for these ' +
        'before writing custom CSS. Omit `component` to search across all of them.',
      inputSchema: {
        component: z.string().max(MAX_NAME).optional(),
        query: z
          .string()
          .max(MAX_QUERY)
          .optional()
          .describe('Substring of a variable name, e.g. "radius"'),
      },
    },
    async ({ component, query }) => {
      if (component) {
        const resolved = await resolveName(component);
        if (!resolved) return notFound(component);
        const named = await loadComponent(resolved);
        // A part that is a component of its own has that component's variables,
        // not its family's: `Buttons.Button` is `Button`, and `Stats.Stat.Label`
        // is a part of `Stat` (#1480).
        const { record: owner, focus } = await focusOn(named, component);
        const own = focus?.part?.component;
        const record = own && hasEntry(own) ? await loadComponent(own) : owner;
        const vars = query
          ? record.cssVars.filter(v =>
              v.css.toLowerCase().includes(query.toLowerCase())
            )
          : record.cssVars;
        // With a query too: Theme declares none of its own, so filtering them finds
        // nothing whatever is asked, and the plain "matching" sentence is the one
        // that misleads.
        if (!vars.length && record.name === THEME) {
          const theming = skills.find(s =>
            s.references.some(r => r.id === 'css-variables')
          );
          return textResult(
            `${THEME} declares no CSS variables of its own: its job is to set ` +
              `Bulma's global \`--bulma-*\` ones, through its props and ` +
              `\`bulmaVars\`, at \`:root\` with \`isRoot\` and on its wrapper ` +
              `otherwise.` +
              (theming
                ? ` The variables it can set are listed in ` +
                  `\`get_skill({ name: "${theming.name}", reference: "css-variables" })\`.`
                : '') +
              ` A component's own variables are in get_css_variables with that ` +
              `component.`,
            note()
          );
        }
        const documented = await documentedExport(component);
        const lead = [
          documented &&
            `\`${documented.name}\` is documented with \`${record.name}\`, ` +
              `whose variables these are.`,
          focus?.part && record !== owner
            ? `\`${focus.asked ?? focus.part.path}\` is \`${record.name}\`.`
            : focus?.asked &&
              throughLine(focus.asked, focus.part?.path ?? focus.wanted),
          record !== named &&
            named.cssVars.length > 0 &&
            `\`${named.name}\`'s own variables are in ` +
              `\`get_css_variables({ component: "${named.name}" })\`.`,
        ].filter(Boolean);
        return textResult(
          (lead.length ? `${lead.join(' ')}\n\n` : '') +
            renderCssVarsAnswer(record, vars, query),
          note()
        );
      }

      if (!query) {
        return errorResult(
          "Pass `component` for one component's variables, or `query` to " +
            'search all of them by name.'
        );
      }
      const q = query.toLowerCase();
      const rows = Object.entries(catalog.cssVarIndex)
        .filter(([css]) => css.toLowerCase().includes(q))
        .slice(0, 60)
        .map(([css, declarers]) => [`\`${css}\``, declarers.join(', ')]);
      // A component that reads variables no stylesheet registers (a chart's
      // `--bulma-chart-*`) lists them in its page's Theming section, which the
      // index above never holds, so a search names the ones that mention it.
      const readers = (await allComponents())
        .filter(record => record.theming?.toLowerCase().includes(q))
        .map(record => `\`${record.name}\``);
      if (!rows.length && !readers.length) {
        return textResult(`No CSS variable matches "${query}".`, note());
      }
      const one = readers.length === 1;
      const readLine =
        readers.length &&
        `${inWords(readers)} ${one ? 'reads' : 'read'} CSS variables that no ` +
          `stylesheet registers, from the Theming ` +
          `${one ? 'section on its page, which mentions' : 'sections on their pages, which mention'} ` +
          `"${query}". ${one ? 'Pass it' : 'Pass one'} as \`component\` to see ` +
          `${one ? 'that' : 'its'} section.`;
      return textResult(
        [rows.length && table(['CSS Variable', 'Declared by'], rows), readLine]
          .filter(Boolean)
          .join('\n\n'),
        note()
      );
    }
  );

  server.registerTool(
    'get_helper_props',
    {
      title: 'Get helper props',
      annotations: READ_ONLY,
      description:
        'The helper props bestax components accept (spacing, colour, ' +
        'typography, flexbox, visibility) and their valid values. Most ' +
        'components take them, so check one with get_props before passing a ' +
        'helper. Call this BEFORE writing an inline style or a utility class ' +
        'by hand; this library expects those to be props.',
      inputSchema: {
        group: z
          .string()
          .optional()
          .describe('Filter to one area, e.g. "spacing", "flex", "color"'),
      },
    },
    async ({ group }) => {
      // The helper reference lives on the hook's own docs page, which is prose
      // with signature blocks rather than a props table.
      const record = await loadComponent(HELPER_PROPS_PAGE);
      const doc = referenceOf(record);
      const rule = await inlineStyleRule();
      if (!group) return textResult(rule + renderHelperDefault(doc), note());

      const resolved = resolveGroup(group);
      if (!resolved) {
        // No rule preamble here: this answered nothing, and the prohibition on top
        // of a one-line "try again" was nearly all overhead. An error, as
        // list_components marks an unknown category.
        return errorResult(
          `No helper-prop group matches "${group}". Groups: ` +
            `${GROUP_NAMES.join(', ')}. Call get_helper_props with no argument ` +
            `for every prop at once.`
        );
      }
      return textResult(rule + renderHelperGroup(doc, resolved), note());
    }
  );

  // The issue this answers (#744): agents think in Bulma classes, and MCP-only eval runs
  // left far more raw classNames behind than skills runs, because nothing here said what a
  // class is in bestax. Like get_helper_props, the description has to catch the model at the
  // moment it is about to write one.
  server.registerTool(
    'lookup_bulma_classes',
    {
      title: 'Look up Bulma classes',
      annotations: READ_ONLY,
      description:
        'The bestax component and props for a Bulma class string, one row per ' +
        'class: "button is-primary", "columns is-mobile", "has-text-centered ' +
        'mt-4". Call this BEFORE writing a Bulma class by hand, and when ' +
        'converting existing Bulma markup. Pass the tag the classes sit on ' +
        'when there is one.',
      inputSchema: {
        classes: z
          .string()
          .max(MAX_CLASSES)
          .describe('The class string, e.g. "button is-primary is-large"'),
        tag: z
          .string()
          .max(20)
          .regex(/^[a-z][a-z0-9]*$/)
          .optional()
          .describe('The lowercase tag the classes are on, e.g. "a" or "h2"'),
      },
    },
    async ({ classes, tag }) => {
      if (!classTokens(classes).length) {
        return errorResult(
          'Pass the classes to look up, e.g. "button is-primary is-large".'
        );
      }
      const lookup = lookupClasses(await loadBulmaClasses(), classes, tag);
      return textResult(renderLookup(lookup, catalog.documentedWith), note());
    }
  );

  // -- Skills ---------------------------------------------------------------

  server.registerTool(
    'list_skills',
    {
      title: 'List agent skills',
      annotations: READ_ONLY,
      description:
        'The bestax Agent Skills — task-level guides for forms, theming, ' +
        'layout scaffolding, icons, custom components, migration and CSS size. ' +
        'Read one with get_skill when a task matches.',
    },
    async () => textResult(renderSkills(skills), note())
  );

  server.registerTool(
    'get_skill',
    {
      title: 'Get an agent skill',
      annotations: READ_ONLY,
      description:
        "A skill's instructions, or one of its reference documents. Load the " +
        'skill first; pull a reference only when you need that depth.',
      inputSchema: {
        name: z
          .string()
          .describe('Skill name, e.g. "bestax-theming" or "theming"'),
        reference: z
          .string()
          .optional()
          .describe('Reference id from list_skills, e.g. "css-variables"'),
      },
    },
    async ({ name, reference }) => {
      const skill = findSkill(name);
      if (!skill) {
        return errorResult(
          `No skill named "${name}". Available: ${skills
            .map(s => s.name)
            .join(', ')}.`
        );
      }
      if (!reference) {
        return textResult(await loadSkillFile(skill.dir), note());
      }
      const ref = skillDocs(skill).find(r => r.id === reference);
      if (!ref) {
        return errorResult(
          `${skill.name} has no reference "${reference}". Available: ${skillDocs(
            skill
          )
            .map(r => r.id)
            .join(', ')}.`
        );
      }
      return textResult(await loadSkillFile(skill.dir, ref.file), note());
    }
  );

  // -- Resources ------------------------------------------------------------

  server.registerResource(
    'catalog',
    'bestax://catalog',
    {
      title: 'Component catalog',
      description: 'Every bestax component with a one-line purpose.',
      mimeType: 'text/markdown',
    },
    async uri => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'text/markdown',
          text: renderCatalog(catalog.components, catalogPackages),
        },
      ],
    })
  );

  server.registerResource(
    'component',
    new ResourceTemplate('bestax://components/{name}', {
      list: undefined,
      complete: {
        name: value =>
          catalog.components
            .filter(c => c.name.toLowerCase().startsWith(value.toLowerCase()))
            .slice(0, 20)
            .map(c => c.name),
      },
    }),
    {
      title: 'Component documentation',
      description: 'Full documentation for one component.',
      mimeType: 'text/markdown',
    },
    async (uri, { name }) => {
      const resolved = await resolveName(String(name));
      if (!resolved) {
        const near = suggest(
          String(name),
          catalog.components.map(c => c.name)
        );
        throw notFoundError(
          `No component named "${String(name)}".` +
            (near.length
              ? ` Did you mean ${near.map(n => `"${n}"`).join(', ')}?`
              : '')
        );
      }
      const { record, focus } = await focusOn(
        await loadComponent(resolved),
        String(name)
      );
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'text/markdown',
            text: renderComponent(record, RESOURCE_INCLUDES, focus, {
              hasEntry,
              lead: await noPartLine(String(name), record),
              install: installFor(record),
            }),
          },
        ],
      };
    }
  );

  server.registerResource(
    'skill',
    new ResourceTemplate('bestax://skills/{name}', {
      list: undefined,
      complete: { name: completeSkill },
    }),
    {
      title: 'Agent skill',
      description: 'A bestax Agent Skill.',
      mimeType: 'text/markdown',
    },
    async (uri, { name }) => {
      // The names get_skill takes, the short one included (#935).
      const skill = findSkill(String(name));
      if (!skill) {
        throw notFoundError(
          `No skill named "${String(name)}". Available: ${skills
            .map(s => s.name)
            .join(', ')}.`
        );
      }
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'text/markdown',
            text: await loadSkillFile(skill.dir),
          },
        ],
      };
    }
  );

  server.registerResource(
    'skill-reference',
    new ResourceTemplate('bestax://skills/{name}/references/{ref}', {
      list: undefined,
      complete: {
        name: completeSkill,
        // The ids of the skill already named, or of every skill when none is yet.
        ref: (value, context) => {
          const named = context?.arguments?.name;
          const skill = named ? findSkill(named) : undefined;
          const ids = (skill ? [skill] : skills).flatMap(s =>
            skillDocs(s).map(r => r.id)
          );
          const typed = value.toLowerCase();
          return [...new Set(ids)].filter(id => id.startsWith(typed));
        },
      },
    }),
    {
      title: 'Agent skill reference',
      description: 'A reference document belonging to a bestax Agent Skill.',
      mimeType: 'text/markdown',
    },
    async (uri, { name, ref }) => {
      const skill = findSkill(String(name));
      if (!skill) {
        throw notFoundError(
          `No skill named "${String(name)}". Available: ${skills
            .map(s => s.name)
            .join(', ')}.`
        );
      }
      // Examples too: get_skill serves both under `reference` and lists both, so the
      // ids it offered (`dark-mode`) failed here (#935).
      const doc = skillDocs(skill).find(r => r.id === String(ref));
      if (!doc) {
        throw notFoundError(
          `${skill.name} has no reference "${String(ref)}". Available: ${skillDocs(
            skill
          )
            .map(r => r.id)
            .join(', ')}.`
        );
      }
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'text/markdown',
            text: await loadSkillFile(skill.dir, doc.file),
          },
        ],
      };
    }
  );

  // -- Prompts, one per skill ----------------------------------------------
  //
  // Generated from the manifest, never listed here. The roster is derived, not
  // hand-listed (#540); the prose copies that cannot be derived are held to the
  // directory by the skills-roster conformance check (`pnpm check:conformance
  // --only=skills-roster`). A list here would be one more copy for it to chase.
  for (const skill of skills) {
    server.registerPrompt(
      skill.promptName,
      {
        title: skill.name,
        description: skill.description,
        argsSchema: {
          task: z
            .string()
            .optional()
            .describe('What you want to build, in your own words'),
        },
      },
      async ({ task }) => ({
        messages: [
          {
            role: 'user' as const,
            content: {
              type: 'text' as const,
              text: [
                await loadSkillFile(skill.dir),
                '---',
                task
                  ? `Apply the guidance above to this task: ${task}`
                  : 'Apply the guidance above to the task at hand.',
                `Reference documents are available via ` +
                  `get_skill({ name: "${skill.name}", reference: "…" }); ` +
                  `component props via get_props.`,
              ].join('\n\n'),
            },
          },
        ],
      })
    );
  }

  return server;
}

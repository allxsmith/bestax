/**
 * The one reader of templates/: every tool that needs to know what a template
 * is reads it here, so the gallery, the mirror, the screenshots, the demos and
 * the checks all see the same thing (#2702, from the plan in #2700).
 *
 * A template is a folder `templates/<slug>/`, as git tracks it: a
 * create-bestax project that runs on its own, and a manifest, `template.json`,
 * saying what it is. templates/template.schema.json is the manifest's shape,
 * which editors read too, and templates/taxonomy.json holds every kind,
 * industry and facet value a manifest may name. templates/collections.json
 * holds the gallery's hand-picked sets of templates. templates/CLAUDE.md is
 * the guide to all of it.
 *
 * What it offers:
 *
 * - readTaxonomy and readTemplates read and check the taxonomy and the
 *   manifests, and return each template as a record: the manifest's fields,
 *   its slug, and its facets, with the ones a tool works out (GENERATED_FACETS)
 *   filled in where this module works them out. readTemplates reads the
 *   collections too (readCollections).
 * - listTemplateFiles, projectFiles and materializeTemplate give a template as
 *   the standalone project a visitor gets. Everything that builds, scans,
 *   screenshots, zips or publishes a template starts from that, so what a
 *   template ships is decided here and nowhere else.
 * - checkTemplates adds the checks on each folder's project files and its
 *   docs screenshot, for scripts/templates.test.mjs.
 *
 * A template is what git tracks under its folder, so an untracked file, such
 * as a local install's lockfile or an image not yet added, is neither read
 * here nor shipped. `root` must therefore be a git checkout. Every path is
 * derived from it, so the tests run the same code over a fixture tree.
 *
 * It imports node: builtins and local modules only, so the mirror's generator
 * runs it on the runner's Node with no install.
 */
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import {
  chmod,
  lstat,
  mkdir,
  readFile,
  readdir,
  writeFile,
} from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { builtinModules } from 'node:module';
import { dirname, join } from 'node:path';
import { stripGeneratedMarkers } from '../../docs/scripts/generated-markers-lib.mjs';
import { isLintPackage } from '../../docs/src/theme/CodeBlock/sandbox/projects.mjs';
import {
  fenceMask,
  fenceSpans,
  readRegions,
  replaceRegion,
} from './api-page.mjs';
import { checkValue, schemaProblems } from './json-schema-check.mjs';
import { DEP_SECTIONS } from './pack-time-protocols.mjs';
import { byCodePoint, trackedRepoPaths } from './skills.mjs';
import { compareVersions } from './version-regression.mjs';

export const LIBRARY = '@allxsmith/bestax-bulma';

/**
 * What a template folder holds: the project create-bestax scaffolds, less
 * its lint setup, plus the upstream's notice and a README crediting it.
 * `public/` holds the template's images and the favicon index.html names.
 */
export const REQUIRED_FILES = [
  'LICENSE',
  'README.md',
  'index.html',
  'package.json',
  'public/',
  'src/App.tsx',
  'src/main.tsx',
  'tsconfig.app.json',
  'tsconfig.json',
  'tsconfig.node.json',
  'vite.config.ts',
];

/** A project's Vite config, in any extension Vite reads. */
const VITE_CONFIG = /^vite\.config\.[cm]?[jt]s$/;

/** Whoever opens a template installs it, from its registry ranges alone. */
export const LOCKFILES = [
  'bun.lock',
  'bun.lockb',
  'npm-shrinkwrap.json',
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
];

/**
 * What a local install writes into a template's folder: the lockfile, and
 * for pnpm a pnpm-workspace.yaml holding its settings. None of it ships, so
 * the root .gitignore ignores each one (the test sibling holds it to this
 * list), and the check refuses one that is tracked anyway.
 */
export const LOCAL_INSTALL_FILES = [
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  'pnpm-workspace.yaml',
];

/**
 * `dev` is what the README tells a reader to run, `build` what
 * docs/scripts/screenshot-template.mjs runs, and `preview` how a reader
 * serves that build.
 */
export const REQUIRED_SCRIPTS = ['dev', 'build', 'preview'];

/**
 * The package each command a project's scripts may run comes from: a
 * template's, and a part's own project's, whose tests may have a runner. A
 * script that runs a command not listed here is refused until it is added,
 * so a new tool cannot ship without its package declared.
 */
export const SCRIPT_BINARIES = {
  vite: 'vite',
  tsc: 'typescript',
  vitest: 'vitest',
};

/** Where a template's code imports packages from: its sources and its Vite config. */
const SOURCE_FILE = /\.(?:[cm]?[jt]sx?)$/;

/** The folder that holds the templates, at the repo's root. */
export const TEMPLATES_DIR = 'templates';

/** A template's manifest, at the top of its folder. */
export const MANIFEST = 'template.json';

/**
 * A template's own tests, at the top of its folder, as a part keeps its
 * own: they test the template here, and stay out of the project a visitor
 * gets, as its manifest does.
 */
export const TEMPLATE_TESTS = 'test/';

/** The manifest's JSON Schema, which each manifest's `$schema` names. */
export const MANIFEST_SCHEMA = 'templates/template.schema.json';

/** Every kind, industry and facet value, with its label and description. */
export const TAXONOMY = 'templates/taxonomy.json';

/** The taxonomy's JSON Schema. */
export const TAXONOMY_SCHEMA = 'templates/taxonomy.schema.json';

/**
 * The gallery's collections: hand-picked sets of templates, each with a
 * page of its own. Optional: a checkout without the file has none.
 */
export const COLLECTIONS = 'templates/collections.json';

/** The collections' JSON Schema. */
export const COLLECTIONS_SCHEMA = 'templates/collections.schema.json';

/**
 * What every project shares (#2721): the files each one has at its root,
 * such as the tsconfigs and the Vite config, and the package.json that each
 * project's package.json starts from (BASE_PACKAGE). No template carries a
 * copy, so a fix here reaches every template at once.
 */
export const BASE_DIR = `${TEMPLATES_DIR}/_base`;

/** The base's package.json, in BASE_DIR, which mergePackage starts from. */
export const BASE_PACKAGE = 'package.json';

/**
 * The base's folder that only a block's or a scene's own project gets: a
 * page and an entry that render the part's preview/ (composeProject).
 */
export const BASE_SHELL = 'preview/';

/**
 * The base's folder a scene's own project takes as its src/ when the scene
 * has no preview/ of its own: a page that shows any scene (ScenePreview),
 * which an App.tsx the reader writes hands the scene (scenePreviewApp).
 */
export const BASE_SCENE_SHELL = 'scene-preview/';

/**
 * The scene that holds the scene kit, whose SceneButton a mascot's preview
 * puts the mascot in.
 */
export const SCENE_KIT = 'scene:scene-kit';

/** Whether the scene folder `name` is a kit, which draws nothing itself. */
export const isKit = name => name.endsWith('-kit');

/** A block's or a scene's manifest, at the top of its folder. */
export const BLOCK_MANIFEST = 'block.json';

/** The JSON Schema of a block's or a scene's manifest. */
export const BLOCK_SCHEMA = 'templates/block.schema.json';

/** The record of the images a folder holds (scripts/lib/template-images.mjs). */
export const PROVENANCE = 'image-provenance.json';

/**
 * What each project's CLAUDE.md is written from (#2700's rule 4): the
 * base's guide, which a template's own takes the place of, with its
 * regions (GUIDE_REGIONS) filled in, and a part's notes, which the guide
 * lists. It is never named CLAUDE.md here, so an agent working in this
 * repository doesn't read a project's guide as its own.
 */
export const PROJECT_GUIDE = 'CLAUDE.project.md';

/**
 * What a project's guide is called in the project: the name Claude Code
 * reads, as the create-bestax scaffolds name theirs.
 */
export const GUIDE_FILE = 'CLAUDE.md';

/**
 * The guides a coding agent loads from the folder it works in, which no
 * template, block or scene folder here may hold, at any depth and in any
 * case, as a disk that ignores case finds `claude.md` for `CLAUDE.md`: an
 * agent working in this repository would take one for its own instructions.
 */
export const AGENT_GUIDES = ['CLAUDE.md', 'AGENTS.md'];

/**
 * The problem with the file at `path` in the folder `at` when it is an
 * agent's guide (AGENT_GUIDES), or null.
 */
function agentGuideProblem(at, path) {
  const name = path.split('/').pop();
  const lower = name.toLowerCase();
  if (!AGENT_GUIDES.some(guide => guide.toLowerCase() === lower)) return null;
  return (
    `${at}${path}: an agent working in this repository loads any ${name} ` +
    'as its own instructions, so no template, block or scene folder holds ' +
    `one; a project's ${GUIDE_FILE} is written from ${PROJECT_GUIDE}, so ` +
    'give its notes that name'
  );
}

/** The regions of a project's guide that projectGuide writes. */
export const GUIDE_REGIONS = [
  'title',
  'about',
  'run',
  'pages',
  'layout',
  'parts',
];

/**
 * The parts a project is built from, by kind: blocks, the sections templates
 * share, and scenes, the drawings. A part is named by its kind and its
 * folder's name, `block:auth-kit` or `scene:shield` (partId), and its folder
 * is `<dir>/<name>`. A manifest lists the names it uses under `field`, and
 * the part's src/ lands in a project at `<into>/<name>/`.
 */
export const PART_KINDS = {
  block: {
    dir: `${TEMPLATES_DIR}/_blocks`,
    field: 'blocks',
    into: 'src/blocks',
  },
  scene: {
    dir: `${TEMPLATES_DIR}/_scenes`,
    field: 'scenes',
    into: 'src/scenes',
  },
};

/**
 * The block every template's project holds though no manifest names it: the
 * page viewer (#2726), the button on the right edge that lists the template's
 * pages, its demo accounts and the messages it would have sent. A template
 * turns it off in its own code, which starts it (PAGE_VIEWER_CALL), since a
 * visitor's copy has no manifest. A checkout without its folder, such as a
 * test's, composes projects without it.
 */
export const PAGE_VIEWER = 'block:page-viewer';

/**
 * What the reader writes into each project that holds the page viewer: the
 * template it sits in, from the manifest (pageViewerInfo).
 */
export const PAGE_VIEWER_INFO = 'src/blocks/page-viewer/template.ts';

/**
 * The block whose store a template keeps its color scheme in, which the
 * page viewer's scheme switch sets (pageViewerInfo's `schemeSwitch`).
 */
export const COLOR_SCHEME = 'block:color-scheme';

/** The call a template's own code starts the page viewer with. */
export const PAGE_VIEWER_CALL = 'showPageViewer(';

/**
 * What a browser keeps in localStorage to leave the page viewer out, as the
 * gallery's screenshots do so a capture shows the template alone (HIDE_KEY
 * in the viewer's src/index.ts).
 */
export const PAGE_VIEWER_HIDDEN = {
  key: 'bestax-page-viewer',
  value: 'hidden',
};

/**
 * What a part's folder holds at its top. src/ ships, to `<into>/<name>/`,
 * and root/ ships at the project's root; the rest is the part's own: its
 * manifest, its part of a template's CLAUDE.md, the record of the images its
 * tests and preview hold, the preview that shows it in a project of its own,
 * and its tests.
 */
export const PART_ENTRIES = [
  PROJECT_GUIDE,
  BLOCK_MANIFEST,
  PROVENANCE,
  'preview/',
  'root/',
  'src/',
  'test/',
];

/** The files a project's package.json and its overrides are written as. */
const PACKAGE_FILE = 'package.json';
const PNPM_WORKSPACE = 'pnpm-workspace.yaml';

/**
 * The facets no manifest types, with what works each one out. readTemplates
 * fills in the ones this module names; the rest come from their own module,
 * on demand, since they read the template's code. A generated facet in the
 * taxonomy that is not listed here fails, so every one has a source.
 */
export const GENERATED_FACETS = {
  pages: "scripts/lib/templates.mjs, from the manifest's pages",
  stack: "scripts/lib/templates.mjs, from the template's package.json",
  uses: "scripts/lib/template-imports.mjs, from the template's imports",
};

/**
 * The repository the templates are published to, which StackBlitz opens a
 * template from: a small mirror, because opening one from the monorepo
 * clones all of it. scripts/gen-templates-repo.mjs writes its tree, and
 * CONTRIBUTING.md ("The bestax-templates repository") says how it is kept.
 */
export const TEMPLATES_REPO = 'allxsmith/bestax-templates';

/** The template gallery, where each template has a page of its own by slug. */
export const GALLERY_PAGE = 'https://bestax.io/templates';

/** A template's folder in the mirror, as StackBlitz opens it. */
export const stackblitzFolder = slug =>
  `https://stackblitz.com/github/${TEMPLATES_REPO}/tree/main/${slug}`;

/** Where a template opens: its folder in the mirror, in StackBlitz, on App.tsx. */
export const stackblitzUrl = slug =>
  `${stackblitzFolder(slug)}?file=src/App.tsx`;

/** The template's folder in this repository, its source. */
export const sourceUrl = slug =>
  `https://github.com/allxsmith/bestax/tree/main/${TEMPLATES_DIR}/${slug}`;

/**
 * A page path resolved against a base ending in `/`, with `./` in front so
 * a path such as `/docs:api` stays a path rather than a scheme.
 */
const resolvePage = (root, path) => new URL(`./${path.slice(1)}`, root).href;

/**
 * The address of one of a template's pages, where the template is served at
 * `base`: a manifest's page `path` with its leading `/` resolved against the
 * base, so `/services` and a hash-routed `/#/fruits` both land under the
 * template's own folder of a demo host. The schema keeps a path from
 * leaving that folder, and this refuses one that would anyway, so a tool
 * never visits another template's page or another host.
 */
export function pageUrl(base, path) {
  const root = new URL(base.endsWith('/') ? base : `${base}/`).href;
  const href = resolvePage(root, path);
  if (!href.startsWith(root)) {
    throw new TemplateError([
      `the page ${JSON.stringify(path)} resolves to ${href}, outside ${root}`,
    ]);
  }
  return href;
}

/**
 * Templates in the gallery's first order: featured ones first, then by
 * title. The page and the mirror's README both list them so.
 */
export function featuredFirst(templates) {
  return [...templates].sort(
    (a, b) =>
      Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
      a.title.localeCompare(b.title, 'en')
  );
}

/** A template's problems, thrown together, as projectFiles throws them. */
export class TemplateError extends Error {
  constructor(problems) {
    super(problems.join('\n'));
    this.name = 'TemplateError';
    this.problems = problems;
  }
}

/** A template's or a part's folder name: lowercase words joined by hyphens. */
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const nonEmpty = value => typeof value === 'string' && value.trim() !== '';
const isObject = value =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** An absolute https URL. */
export function isHttpsUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname !== '';
  } catch {
    return false;
  }
}

/**
 * A specifier npm resolves from the registry: a range or a dist-tag. Any
 * protocol (`workspace:`, `catalog:`, `link:`, `file:`, `npm:`, `git+…`) has
 * a colon and any path or GitHub shorthand a slash, and none of those
 * resolves for a folder opened on its own.
 */
export const isRegistrySpecifier = spec =>
  nonEmpty(spec) && !spec.includes(':') && !spec.includes('/');

/**
 * Why a template's bestax range would not install a working release, given
 * `current`, bulma-ui's version in this checkout, or null when it would.
 *
 * The range is a caret range, and what StackBlitz needs is that npm finds a
 * published release in it. So its floor must not be newer than `current`,
 * which would ask for a release that does not exist yet. A floor one major
 * behind still installs that major's latest release, which works, so it
 * passes: semantic-release raises bulma-ui's version in a release commit no
 * PR gates, and failing on the first new major would turn every template red
 * on main and on every open PR at once. Two or more majors behind fails,
 * since by then the template is two breaking releases from the library its
 * docs describe.
 */
export function bestaxRangeProblem(range, current) {
  const floor = /^\^((\d+)\.\d+\.\d+)$/.exec(range ?? '');
  if (!floor) {
    return `is "${range}"; give it a caret range, ^${current}`;
  }
  if (compareVersions(floor[1], current) > 0) {
    return (
      `is "${range}", newer than ${current}, the release in this ` +
      `checkout, so npm would find nothing to install; give it ^${current}`
    );
  }
  const behind = Number(current.split('.')[0]) - Number(floor[2]);
  if (behind >= 2) {
    return (
      `is "${range}", two or more majors behind ${current}; give it ` +
      `^${current}`
    );
  }
  return null;
}

/**
 * The package a bare import specifier names (`@scope/name/sub` is
 * `@scope/name`, `name/sub` is `name`), or null for one npm installs
 * nothing for: a relative or absolute path, a protocol such as `node:` or
 * `virtual:`, or a Node builtin.
 */
export function importedPackage(specifier) {
  if (/^[./]/.test(specifier) || specifier.includes(':')) return null;
  const parts = specifier.split('/');
  const name = specifier.startsWith('@')
    ? parts.slice(0, 2).join('/')
    : parts[0];
  return builtinModules.includes(name) ? null : name;
}

/**
 * Every module specifier `source` imports: static imports, side-effect
 * imports such as a stylesheet's, re-exports and dynamic `import()`. Read
 * with patterns rather than a parser, so the generator's job needs no
 * install; block comments are dropped first so an example in one is not
 * read as an import.
 */
export function importSpecifiers(source) {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '');
  const found = [];
  for (const re of [
    /^\s*import\s+(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]/gm,
    /^\s*export\s+[^'";]*?\s+from\s+['"]([^'"]+)['"]/gm,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ]) {
    for (const match of code.matchAll(re)) found.push(match[1]);
  }
  return found;
}

/**
 * The commands a package.json script runs: the first word of each command
 * between `&&`, `||`, `;` and `|`, past any `NAME=value` assignment.
 */
export function scriptCommands(script) {
  return script
    .split(/&&|\|\||[;|]/)
    .map(part => part.trim().split(/\s+/).filter(Boolean))
    .map(words => words.find(word => !/^\w+=/.test(word)))
    .filter(Boolean);
}

/** The packages a manifest installs: what npm puts in node_modules. */
const INSTALLED_SECTIONS = [
  'dependencies',
  'devDependencies',
  'optionalDependencies',
];

/**
 * Problems with the packages a project needs and its package.json, `pkg`,
 * leaves out, each said as from `at`, the label of that package.json. A
 * project needs every package its scripts run (SCRIPT_BINARIES) and every
 * package its sources and its Vite config import, stylesheets included, and
 * StackBlitz installs only what the package.json declares. The monorepo's
 * gates cannot see a gap: the type-check resolves React and the library from
 * bulma-ui's install, and vite/client's `declare module '*.css'` stands in
 * for any stylesheet, so this is the check that reads the package.json.
 * `sources` are `[file, text]`, `file` the repo path a message names.
 */
export function undeclaredProblems(at, pkg, sources) {
  const declared = new Set(
    INSTALLED_SECTIONS.flatMap(section => Object.keys(pkg[section] ?? {}))
  );
  const problems = [];
  const needs = new Map();
  const need = (name, why) => {
    if (!needs.has(name)) needs.set(name, why);
  };
  for (const [name, script] of Object.entries(pkg.scripts ?? {})) {
    // The lint script is refused on its own, with its packages.
    if (name === 'lint' || typeof script !== 'string') continue;
    for (const command of scriptCommands(script)) {
      if (Object.hasOwn(SCRIPT_BINARIES, command)) {
        need(SCRIPT_BINARIES[command], `the "${name}" script runs ${command}`);
      } else {
        problems.push(
          `${at}: the "${name}" script runs ${command}, which no row in ` +
            'SCRIPT_BINARIES in scripts/lib/templates.mjs maps to a ' +
            'package; add one, so the check can hold the manifest to it'
        );
      }
    }
  }
  for (const [file, source] of sources) {
    for (const specifier of importSpecifiers(source)) {
      const name = importedPackage(specifier);
      if (name) need(name, `${file} imports '${specifier}'`);
    }
  }
  for (const [name, why] of needs) {
    if (!declared.has(name)) {
      problems.push(
        `${at} does not declare ${name}, and ${why}; StackBlitz installs ` +
          'from it alone, so name the package in the manifest beside that code'
      );
    }
  }
  return problems;
}

/**
 * The Vite option that keeps a build's CSS in one file, in the order the code
 * imports it, as templates/_base/vite.config.ts writes it. Without it a build
 * gives the parts it splits off stylesheets of their own, which can load ahead
 * of Bulma's.
 */
export const STYLES_GROUP =
  'rolldownOptions: { output: { codeSplitting: { ' +
  "groups: [{ name: 'styles', test: /\\.(css|less|sass|scss|styl|stylus|pcss|postcss|sss)$/ }";

/** Code without its comments, its whitespace or its trailing commas. */
const bareCode = source =>
  source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/[^\n]*/g, '$1')
    .replace(/\s+/g, '')
    .replace(/,(?=[}\]])/g, '');

/**
 * Problems with the order the project `label` loads its stylesheets in, which
 * must start with Bulma's, or Bulma's rules win over the project's own. Its
 * `src/main.tsx` imports the library's stylesheet ahead of any other and of
 * the project's own code, which brings its own, and its Vite config keeps
 * that order in a build (STYLES_GROUP). `sources` are `[path, file, text]`,
 * `path` in the project and `file` the repo path a message names. Read with
 * patterns, as importSpecifiers is, so it needs no install or build.
 */
export function stylesheetOrderProblems(label, sources) {
  const problems = [];
  for (const [path, file, text] of sources) {
    if (path === 'src/main.tsx') {
      const first = importSpecifiers(text).find(
        specifier => specifier.startsWith('.') || STYLE_FILE.test(specifier)
      );
      if (!first?.startsWith(`${LIBRARY}/`)) {
        problems.push(
          `${file} must import ${LIBRARY}/bestax.css ahead of any other ` +
            "stylesheet and of the project's own code, so its rules win " +
            "over Bulma's"
        );
      }
    } else if (
      VITE_CONFIG.test(path) &&
      !bareCode(text).includes(bareCode(STYLES_GROUP))
    ) {
      problems.push(
        `${file}, which ${label} ships, must keep a build's stylesheets in ` +
          "one file, or Bulma's can load after the project's own: give its " +
          `\`build\` the \`rolldownOptions\` ${BASE_DIR}/vite.config.ts has`
      );
    }
  }
  return problems;
}

/** lstat, or null for a path that is not there. */
function lstatOrNull(path) {
  try {
    return lstatSync(path);
  } catch {
    return null;
  }
}

/**
 * Problems with the files git tracks in a folder that ships into a project,
 * `dir` (relative to `root`), with `files` relative to it: `{ problems,
 * readable }`, `readable` the files that are regular files on disk, as
 * projectFiles reads them. No lockfile, pnpm workspace or ESLint config sits
 * at its top.
 */
function trackedFileProblems(root, dir, files, { tooling = true } = {}) {
  const problems = [];
  const readable = new Set();
  for (const file of files) {
    const info = lstatOrNull(join(root, dir, file));
    if (!info) problems.push(`${dir}/${file} is tracked but missing on disk`);
    else if (info.isSymbolicLink()) {
      problems.push(`${dir}/${file} is a symbolic link; commit a regular file`);
    } else if (!info.isFile()) {
      problems.push(`${dir}/${file} is tracked but not a regular file`);
    } else readable.add(file);
  }
  for (const name of files.filter(file => tooling && !file.includes('/'))) {
    const problem = toolingProblem(dir, name);
    if (problem) problems.push(problem);
  }
  return { problems, readable };
}

/**
 * Problems with one template folder's own files, read against its
 * manifest's credit. `files` are the paths git tracks in the folder, relative
 * to it; `manifest` is the parsed manifest, whatever its shape, or undefined.
 * The project it ships is checked by projectProblems.
 */
export function folderProblems(root, slug, manifest, files = []) {
  const at = `${TEMPLATES_DIR}/${slug}`;
  const { problems, readable } = trackedFileProblems(root, at, files);
  const read = file =>
    readable.has(file) ? readFileSync(join(root, at, file), 'utf8') : undefined;

  // A port's LICENSE and README repeat the credit its manifest gives.
  const origin = isObject(manifest?.origin) ? manifest.origin : {};
  const license = read('LICENSE');
  if (nonEmpty(origin.copyright) && license !== undefined) {
    if (!license.includes(origin.copyright)) {
      problems.push(
        `${at}/LICENSE does not carry the upstream notice's line ` +
          `"${origin.copyright}"; keep the upstream license notice verbatim`
      );
    }
  }
  const readme = read('README.md');
  if (readme !== undefined) {
    for (const [what, value] of [
      ['upstream repository', origin.source],
      ['upstream commit', origin.sourceSha],
    ]) {
      if (nonEmpty(value) && !readme.includes(value)) {
        problems.push(`${at}/README.md does not name the ${what} (${value})`);
      }
    }
    // The folder doesn't run on its own (#2789), so the README names the
    // command that writes it out and runs it, with its own slug whole and
    // wherever its lines break, and not the install a folder without a
    // package.json can't take.
    const command = devCommand(slug);
    const escaped = command.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!new RegExp(`${escaped}(?![\\w-])`).test(readme.replace(/\s+/g, ' '))) {
      problems.push(
        `${at}/README.md does not name \`${command}\`, which runs the ` +
          'template inside this repository'
      );
    }
    if (readme.includes('--ignore-workspace')) {
      problems.push(
        `${at}/README.md names --ignore-workspace, but the folder has no ` +
          `package.json to install; name \`${command}\` instead`
      );
    }
  }
  return problems;
}

/**
 * The command that runs a template inside this repository: it writes the
 * project out, installs it and starts its dev server
 * (docs/scripts/template-run.mjs).
 */
export const devCommand = slug =>
  `pnpm --filter @allxsmith/bestax-docs template dev ${slug}`;

/** A planned file's text, or undefined for one that is not a regular file. */
function planText(root, file) {
  return lstatOrNull(join(root, file.source))?.isFile()
    ? readFileSync(join(root, file.source), 'utf8')
    : undefined;
}

/**
 * Problems with the standalone project `label` ships, as composeProject
 * plans it (`project`): every file in `required` is there, and its
 * package.json is one StackBlitz installs and runs, declaring every package
 * its code imports, and Bulma's stylesheet loads first.
 */
export function projectProblems(
  root,
  label,
  project,
  bestaxVersion,
  required = REQUIRED_FILES
) {
  const problems = [];
  const paths = project.files.map(file => file.path);
  for (const file of required) {
    const ok = file.endsWith('/')
      ? paths.some(path => path.startsWith(file))
      : paths.includes(file);
    if (!ok) {
      problems.push(
        `${label} is missing ${file} in the project it ships, as git tracks it`
      );
    }
  }
  const pkg = project.pkg;
  if (!pkg) return problems;
  const at = `the package.json ${label} ships`;
  if (pkg.private !== true) problems.push(`${at} must set "private": true`);
  for (const script of REQUIRED_SCRIPTS) {
    if (!nonEmpty(pkg.scripts?.[script])) {
      problems.push(`${at} needs a "${script}" script`);
    }
  }
  if (pkg.scripts?.lint !== undefined) {
    problems.push(
      `${at} keeps the scaffold's "lint" script; drop it with the lint ` +
        'packages'
    );
  }
  for (const section of DEP_SECTIONS) {
    for (const [name, spec] of Object.entries(pkg[section] ?? {})) {
      if (!isRegistrySpecifier(spec)) {
        problems.push(
          `${at}: ${section}.${name} is "${spec}", which does not resolve ` +
            'for a folder opened on its own; give it a registry range'
        );
      }
      if (isLintPackage(name)) {
        problems.push(
          `${at} keeps the lint package ${name}; strip it as the docs ` +
            'StackBlitz builder does, so the sandbox installs quickly'
        );
      }
      if (name === 'bulma') {
        problems.push(
          `${at} still depends on bulma; the library ships it, so drop it`
        );
      }
    }
  }
  const range = pkg.dependencies?.[LIBRARY];
  if (range === undefined) {
    problems.push(`${at} must depend on ${LIBRARY}`);
  } else {
    const problem = bestaxRangeProblem(range, bestaxVersion);
    if (problem) problems.push(`${at}: ${LIBRARY} ${problem}`);
  }
  // What the reader writes for a project imports no package (the page
  // viewer's PAGE_VIEWER_INFO imports a type beside it), so the copied code
  // is what is read. A part's own project runs its tests too, which import
  // what they use.
  const sources = project.files
    .filter(
      file =>
        file.source !== undefined &&
        ((/^(?:src|test)\//.test(file.path) && SOURCE_FILE.test(file.path)) ||
          VITE_CONFIG.test(file.path))
    )
    .map(file => [file.path, file.source, planText(root, file)])
    .filter(([, , text]) => text !== undefined);
  problems.push(
    ...undeclaredProblems(
      at,
      pkg,
      sources.map(([, file, text]) => [file, text])
    ),
    ...stylesheetOrderProblems(label, sources)
  );
  return problems;
}

/**
 * The tracked files of each template, from a `git ls-files` listing of the
 * repo: `{ slugs, files }`, where `files` are `{ path, source }` with `path`
 * relative to templates/ (`<slug>/<rest>`) and `source` relative to the
 * repo. A file at the top of templates/, such as its CLAUDE.md or the
 * taxonomy, is not a template's, and nor is a folder whose name starts with
 * `_`, which holds what templates share. Every other folder is a template,
 * and readTemplates refuses one whose name is not a slug.
 */
export function templatePaths(tracked) {
  const slugs = new Set();
  const files = [];
  for (const source of tracked) {
    const match = /^templates\/([^/]+)\/(.+)$/.exec(source);
    if (!match || match[1].startsWith('_')) continue;
    slugs.add(match[1]);
    files.push({ path: `${match[1]}/${match[2]}`, source });
  }
  return {
    slugs: [...slugs].sort(byCodePoint),
    files: files.sort((a, b) => byCodePoint(a.path, b.path)),
  };
}

/** What git tracks under templates/ in the checkout at `root`. */
export function trackedTemplates(root) {
  return trackedRepoPaths(root, [TEMPLATES_DIR], { requireCheckout: true });
}

/**
 * A tracked JSON file under `root`, parsed: `{ value }`, or `{ problem }`
 * naming why it could not be read.
 */
function readJson(root, file, tracked) {
  if (!tracked.includes(file)) {
    return { problem: `${file} is not tracked by git; \`git add\` it` };
  }
  const info = lstatOrNull(join(root, file));
  if (!info?.isFile()) {
    return {
      problem: `${file} is tracked but ${info ? 'not a regular file' : 'missing on disk'}`,
    };
  }
  try {
    return { value: JSON.parse(readFileSync(join(root, file), 'utf8')) };
  } catch (err) {
    return { problem: `${file} is not valid JSON: ${err.message}` };
  }
}

/** A tracked JSON Schema, read and held to what json-schema-check reads. */
function readSchema(root, file, tracked) {
  const { value, problem } = readJson(root, file, tracked);
  if (problem) return { problems: [problem] };
  const problems = schemaProblems(value).map(p => `${file}: ${p}`);
  return problems.length ? { problems } : { schema: value, problems };
}

/** Problems with ids that repeat in `items`, each named by where it is. */
function duplicateIds(items, where) {
  const seen = new Set();
  const problems = [];
  for (const item of items) {
    if (seen.has(item.id)) {
      problems.push(`${TAXONOMY}: ${where} lists "${item.id}" twice`);
    }
    seen.add(item.id);
  }
  return problems;
}

/** Whether the manifest schema defines the dotted field `path`. */
function schemaHasField(schema, path) {
  let node = schema;
  for (const part of path.split('.')) {
    node = node?.properties?.[part];
    if (!node) return false;
  }
  return true;
}

/**
 * The taxonomy, read and checked: `{ taxonomy, problems }`, with `taxonomy`
 * null when it cannot be used. `tracked` is what git tracks under
 * templates/, as trackedTemplates lists it.
 */
export function readTaxonomy(root, { tracked = trackedTemplates(root) } = {}) {
  const schemas = readSchema(root, TAXONOMY_SCHEMA, tracked);
  const manifestSchema = readSchema(root, MANIFEST_SCHEMA, tracked);
  const read = readJson(root, TAXONOMY, tracked);
  const problems = [...schemas.problems, ...manifestSchema.problems];
  if (read.problem) problems.push(read.problem);
  if (problems.length) return { taxonomy: null, problems };
  const taxonomy = read.value;
  const shape = checkValue(taxonomy, schemas.schema).map(
    p => `${TAXONOMY}: ${p}`
  );
  if (shape.length) return { taxonomy: null, problems: shape };

  for (const axis of ['kinds', 'industries']) {
    problems.push(...duplicateIds(taxonomy[axis], axis));
    for (const group of taxonomy[axis]) {
      problems.push(
        ...duplicateIds(group.children, `${axis} "${group.id}"'s children`)
      );
    }
  }
  problems.push(...duplicateIds(taxonomy.facets, 'facets'));
  for (const facet of taxonomy.facets) {
    const at = `${TAXONOMY}: facet "${facet.id}"`;
    problems.push(...duplicateIds(facet.values, `facet "${facet.id}"`));
    if ((facet.field === undefined) === (facet.generated === undefined)) {
      problems.push(
        `${at} needs either \`field\`, the manifest field it reads, or ` +
          '`generated`, for one a tool works out, and not both'
      );
    } else if (facet.generated && !Object.hasOwn(GENERATED_FACETS, facet.id)) {
      problems.push(
        `${at} is generated, and no tool works it out; add the tool's ` +
          'module to GENERATED_FACETS in scripts/lib/templates.mjs'
      );
    } else if (
      facet.field !== undefined &&
      !schemaHasField(manifestSchema.schema, facet.field)
    ) {
      problems.push(
        `${at} reads \`${facet.field}\`, which ${MANIFEST_SCHEMA} does not ` +
          'define; add the field there first'
      );
    }
  }
  return { taxonomy: problems.length ? null : taxonomy, problems };
}

/**
 * The taxonomy's values by id, for lookups: `kinds` and `industries` hold
 * every value as a manifest names it (`store` and `store/storefront`), and
 * `facets` each facet with its values.
 */
export function taxonomyIndex(taxonomy) {
  const axis = groups => {
    const values = new Map();
    for (const group of groups) {
      values.set(group.id, group);
      for (const child of group.children) {
        values.set(`${group.id}/${child.id}`, child);
      }
    }
    return values;
  };
  return {
    kinds: axis(taxonomy.kinds),
    industries: axis(taxonomy.industries),
    facets: new Map(
      taxonomy.facets.map(facet => [
        facet.id,
        {
          facet,
          values: new Map(facet.values.map(value => [value.id, value])),
        },
      ])
    ),
  };
}

/** A base URL to resolve page paths against, to compare where they lead. */
const PAGE_BASE = 'https://template.invalid/slug/';

/** The value at a dotted `path` in `object`, or undefined. */
const fieldOf = (object, path) =>
  path.split('.').reduce((node, part) => node?.[part], object);

/** The Stack facet's values, from the package.json a template ships. */
function stackOf(pkg) {
  const has = name =>
    ['dependencies', 'devDependencies'].some(section =>
      Object.hasOwn(isObject(pkg?.[section]) ? pkg[section] : {}, name)
    );
  return [
    ...(has('vite') ? ['vite'] : []),
    ...(has('next') ? ['next'] : []),
    has('typescript') ? 'typescript' : 'javascript',
  ];
}

/**
 * Problems with a manifest's values against the taxonomy: a kind, industry
 * or facet value it names that the taxonomy lacks, and a page listed twice.
 */
function valueProblems(file, manifest, index) {
  const problems = [];
  const unknown = (what, value, known) =>
    problems.push(
      `${file}: ${what} is "${value}", which ${TAXONOMY} does not list. ` +
        `Use one it lists (${[...known.keys()].join(', ')}), or add the ` +
        'value there first, as templates/CLAUDE.md says'
    );
  if (!index.kinds.has(manifest.kind)) {
    unknown('`kind`', manifest.kind, index.kinds);
  }
  for (const industry of manifest.industries ?? []) {
    if (!index.industries.has(industry)) {
      unknown('an industry', industry, index.industries);
    }
  }
  for (const { facet, values } of index.facets.values()) {
    if (facet.field === undefined) continue;
    for (const value of [fieldOf(manifest, facet.field) ?? []].flat()) {
      if (!values.has(value)) {
        unknown(`\`${facet.field}\` (the ${facet.label} facet)`, value, values);
      }
    }
  }
  // Two paths are one page when they open the same address (`/` and `/.`).
  const opens = new Map();
  // The schema has already kept every path inside the template, so each is
  // resolved without pageUrl's check, only to compare them.
  for (const { path } of manifest.pages) {
    const href = resolvePage(PAGE_BASE, path);
    if (opens.has(href)) {
      const first = opens.get(href);
      problems.push(
        `${file}: \`pages\` lists "${path}", which opens the same page as ` +
          `"${first}"; list it once`
      );
    } else opens.set(href, path);
  }
  if (
    manifest.card !== undefined &&
    !manifest.pages.some(({ path }) => path === manifest.card)
  ) {
    problems.push(
      `${file}: \`card\` is "${manifest.card}", which \`pages\` does not ` +
        'list; name one of its paths, or leave it out for the home page'
    );
  }
  return problems;
}

/**
 * A template's record, from its checked manifest and the project it ships
 * (composeProject): its package.json and every part it holds.
 */
function recordOf(slug, manifest, project, index) {
  const pkg = project.pkg;
  // `$schema` points an editor at the schema and means nothing past it.
  const fields = Object.fromEntries(
    Object.entries(manifest).filter(([key]) => key !== '$schema')
  );
  const record = {
    slug,
    dir: `${TEMPLATES_DIR}/${slug}`,
    industries: [],
    accessibility: [],
    tags: [],
    featured: false,
    flagship: false,
    skips: {},
    blocks: [],
    scenes: [],
    ...fields,
    parts: project.parts,
  };
  // Every facet in the taxonomy's order, but those another module works out.
  const generated = {
    pages: () => [record.pages.length > 1 ? 'multi-page' : 'one-page'],
    stack: () => stackOf(pkg),
  };
  const facets = {};
  for (const { facet } of index.facets.values()) {
    if (facet.field !== undefined) {
      facets[facet.id] = [fieldOf(record, facet.field) ?? []].flat();
    } else if (Object.hasOwn(generated, facet.id)) {
      facets[facet.id] = generated[facet.id]();
    }
  }
  record.facets = facets;
  return record;
}

/**
 * The collections, read and checked: `{ collections, problems }`, with
 * `collections` empty when the file is missing or cannot be used. `slugs`
 * are the template folders there are, all of them by default; a collection
 * may list only those, and no id twice.
 */
export function readCollections(
  root,
  {
    tracked = trackedTemplates(root),
    slugs = templatePaths(tracked).slugs,
  } = {}
) {
  if (!tracked.includes(COLLECTIONS)) return { collections: [], problems: [] };
  const schema = readSchema(root, COLLECTIONS_SCHEMA, tracked);
  const read = readJson(root, COLLECTIONS, tracked);
  const problems = [...schema.problems];
  if (read.problem) problems.push(read.problem);
  if (problems.length) return { collections: [], problems };
  const shape = checkValue(read.value, schema.schema).map(
    p => `${COLLECTIONS}: ${p}`
  );
  if (shape.length) return { collections: [], problems: shape };
  const seen = new Set();
  for (const collection of read.value.collections) {
    if (seen.has(collection.id)) {
      problems.push(
        `${COLLECTIONS}: lists the collection "${collection.id}" twice`
      );
    }
    seen.add(collection.id);
    for (const slug of collection.templates) {
      if (!slugs.includes(slug)) {
        problems.push(
          `${COLLECTIONS}: "${collection.id}" lists ${slug}, which is no ` +
            `template under ${TEMPLATES_DIR}/; drop it or fix the slug`
        );
      }
    }
  }
  return {
    collections: problems.length ? [] : read.value.collections,
    problems,
  };
}

/** A part's name: its kind and its folder's name, `block:hero`. */
export const partId = (kind, name) => `${kind}:${name}`;

/** `{ kind, name }` from a part's name, or null for what is not one. */
export function parsePartId(id) {
  // Any character after the colon, so a folder name with a newline still
  // reaches the slug check that refuses it.
  const match = /^([a-z]+):([\s\S]+)$/.exec(id ?? '');
  return match && Object.hasOwn(PART_KINDS, match[1])
    ? { kind: match[1], name: match[2] }
    : null;
}

/** A part's folder in the repo, from its name: `templates/_blocks/hero`. */
export function partDir(id) {
  const { kind, name } = parsePartId(id);
  return `${PART_KINDS[kind].dir}/${name}`;
}

/**
 * The repo folders a template's project is written from: its own, the
 * base, and each part it holds (a record's `parts`). A change in any of
 * them is a change to what the template ships.
 */
export const projectDirs = record => [
  record.dir,
  BASE_DIR,
  ...(record.parts ?? []).map(partDir),
];

/**
 * The slug a part's own project goes by where templates are listed by slug,
 * such as the screenshot index: `block-hero` for `block:hero`. No template
 * takes a slug that starts with a kind and a hyphen (PART_SLUG_PREFIXES),
 * so the two never meet.
 */
export const partSlug = id => id.replace(':', '-');

/** The starts of a slug no template may take, being parts' (partSlug). */
export const PART_SLUG_PREFIXES = Object.keys(PART_KINDS).map(
  kind => `${kind}-`
);

/** The part a repo path belongs to, by its name, or null. */
export function partOfPath(path) {
  for (const [kind, { dir }] of Object.entries(PART_KINDS)) {
    if (!path.startsWith(`${dir}/`)) continue;
    const rest = path.slice(dir.length + 1);
    return rest.includes('/') ? partId(kind, rest.split('/')[0]) : null;
  }
  return null;
}

/**
 * The tracked files templates share, from a `git ls-files` listing of the
 * repo: `{ base, parts, stray }`. `base` are the paths under BASE_DIR,
 * relative to it; `parts` the files of each part's folder, relative to it,
 * by part name; `stray` every other path in a folder of templates/ whose name
 * starts with `_`, which no tool reads.
 */
export function sharedPaths(tracked) {
  const base = [];
  const parts = new Map();
  const stray = [];
  for (const source of tracked) {
    if (!source.startsWith(`${TEMPLATES_DIR}/_`)) continue;
    if (source.startsWith(`${BASE_DIR}/`)) {
      base.push(source.slice(BASE_DIR.length + 1));
      continue;
    }
    const id = partOfPath(source);
    if (!id) {
      stray.push(source);
      continue;
    }
    const { kind, name } = parsePartId(id);
    const files = parts.get(id) ?? [];
    files.push(source.slice(`${PART_KINDS[kind].dir}/${name}/`.length));
    parts.set(id, files);
  }
  for (const files of parts.values()) files.sort(byCodePoint);
  return {
    base: base.sort(byCodePoint),
    parts: new Map([...parts].sort(([a], [b]) => byCodePoint(a, b))),
    stray: stray.sort(byCodePoint),
  };
}

/**
 * The files a local install or a project's own tooling writes, which no
 * folder that ships into a project may carry, by the reason each is refused.
 */
function toolingProblem(at, name) {
  if (LOCKFILES.includes(name)) {
    return (
      `${at} carries ${name}; a project is installed from its ranges ` +
      'alone, so drop the lockfile'
    );
  }
  if (name === PNPM_WORKSPACE) {
    return (
      `${at} carries ${PNPM_WORKSPACE}, which a local pnpm install writes ` +
      "with that machine's settings; it would set them for everyone who " +
      'opens the mirror with pnpm, so drop it (a project whose packages ' +
      'have overrides gets one written, holding only those)'
    );
  }
  if (/^eslint\.config\.[cm]?[jt]s$/.test(name)) {
    return (
      `${at} carries ${name}; ESLint would read it in place of ` +
      "templates/eslint.config.js, so drop it with the scaffold's lint setup"
    );
  }
  return null;
}

/**
 * The base, read and checked: `{ files, shell, sceneShell, pkg, problems }`.
 * `files` are the paths every project gets at its root, `shell` the paths
 * under BASE_SHELL a part's own project gets as well, `sceneShell` those
 * under BASE_SCENE_SHELL a scene's project with no preview gets, each
 * relative to BASE_DIR, and `pkg` the parsed BASE_PACKAGE, or undefined
 * when it can't be used.
 */
function readBase(root, tracked, paths) {
  const { problems } = trackedFileProblems(root, BASE_DIR, paths);
  const files = [];
  const shell = [];
  const sceneShell = [];
  for (const path of paths) {
    if (path === BASE_PACKAGE) continue;
    const guide = agentGuideProblem(`${BASE_DIR}/`, path);
    if (guide) problems.push(guide);
    else if (path.startsWith(BASE_SHELL)) shell.push(path);
    else if (path.startsWith(BASE_SCENE_SHELL)) sceneShell.push(path);
    else if (!toolingProblem(BASE_DIR, path)) files.push(path);
  }
  let pkg;
  if (paths.length) {
    const read = readJson(root, `${BASE_DIR}/${BASE_PACKAGE}`, tracked);
    if (read.problem) problems.push(read.problem);
    else if (!isObject(read.value)) {
      problems.push(`${BASE_DIR}/${BASE_PACKAGE} is not a JSON object`);
    } else {
      pkg = read.value;
      problems.push(...bannedProblems(`${BASE_DIR}/${BASE_PACKAGE}`, pkg));
    }
  }
  return { files, shell, sceneShell, pkg, problems };
}

/** A Markdown heading's line: its `#`s, then a space. */
const HEADING = /^(#{1,6})(?=\s)/;

/**
 * A part's notes as a project's guide gives them, under a `##` of the
 * part's own: each heading outside a code fence taken down the levels that
 * put the highest at `###`, so the notes read as their own document in the
 * part's folder and as a section of the guide. A heading taken past `######`
 * stays at `######`.
 */
export function partNotes(text) {
  const lines = text.split('\n');
  const fenced = fenceMask(lines);
  const levels = lines
    .filter((line, i) => !fenced[i])
    .map(line => line.match(HEADING)?.[1].length)
    .filter(Boolean);
  const shift = Math.max(0, 3 - Math.min(...levels, 3));
  return lines
    .map((line, i) =>
      fenced[i]
        ? line
        : line.replace(HEADING, marks =>
            '#'.repeat(Math.min(6, marks.length + shift))
          )
    )
    .join('\n');
}

/**
 * Problems with a part's notes (`file`, PROJECT_GUIDE): a code fence left
 * open, which would turn the rest of a project's guide into code.
 */
function notesProblems(file, root) {
  const lines = (textOf(root, file) ?? '').split('\n');
  const problems = [];
  const last = fenceSpans(lines).at(-1);
  const closing = /^ {0,3}(?:`{3,}|~{3,})\s*$/;
  if (last && (last.close === last.open || !closing.test(lines[last.close]))) {
    problems.push(
      `${file} opens a code fence on line ${last.open + 1} and never closes ` +
        'it; close it, or the rest of the guide reads as code'
    );
  }
  return problems;
}

/** The base's problems for a root/ path of a part, or null. */
function rootFileProblem(at, path) {
  if (path === PACKAGE_FILE) {
    return (
      `${at}root/${PACKAGE_FILE}: a project's package.json is written from ` +
      `the manifests, so name its packages in ${BLOCK_MANIFEST}`
    );
  }
  if (path.startsWith('src/')) {
    return `${at}root/${path}: code that ships goes in src/, not root/src/`;
  }
  // The guide and the record of images are written for each project.
  if ([PROJECT_GUIDE, PROVENANCE].includes(path)) {
    return (
      `${at}root/${path}: a project's ${path} is written for it, so a part ` +
      `gives its notes in ${PROJECT_GUIDE} and its images' record in ` +
      `${PROVENANCE} at the top of its folder`
    );
  }
  // Only at the project's root is such a file the project's own tooling.
  return path.includes('/') ? null : toolingProblem(`${at}root/`, path);
}

/**
 * Problems with the fields of a manifest, `value`, at `file`, that only a
 * scene takes, for the part `name` of `kind`: a mascot's words, and the
 * kinds of a scene that draws a family of pictures. A kit says it's internal,
 * so a picture named like one is caught here rather than skipped unseen. A
 * scene's kinds are two or more, since one picture is what `description` already says, and the
 * first is its default, so its sentence is `description`.
 */
function sceneFieldProblems(file, kind, name, value) {
  const problems = [];
  for (const field of ['mascot', 'kinds']) {
    if (kind !== 'scene' && value[field]) {
      problems.push(
        `${file}: \`${field}\` is a scene's, and ${name} is a ${kind}; ` +
          'drop it, or make the picture a scene'
      );
    }
  }
  if (kind === 'scene' && isKit(name) && !value.internal) {
    problems.push(
      `${file}: a scene whose name ends in -kit is a kit, which has no ` +
        'picture to check or show; rename it if it draws one, or mark it ' +
        '`internal`'
    );
  }
  if (kind !== 'scene' || !value.kinds) return problems;
  const kinds = Object.entries(value.kinds);
  if (kinds.length < 2) {
    problems.push(
      `${file}: \`kinds\` needs two or more; a scene that draws one ` +
        'picture says what it shows in `description` alone'
    );
  } else if (kinds[0][1] !== value.description) {
    problems.push(
      `${file}: "${kinds[0][0]}", the first of \`kinds\`, is the scene's ` +
        "default, so its sentence is `description`'s, word for word"
    );
  }
  return problems;
}

/**
 * The pictures a scene draws, each `{ kind, path, depicts, props }`: the
 * kind (undefined for a scene without kinds), its reference picture's path
 * in the scene's folder, the sentence that says what it shows, and the props
 * that draw it. A scene without kinds draws one, `test/<name>.svg` at its
 * default props, described by its `description`. A scene with `kinds` draws
 * one for each: the first, its default, is `test/<name>.svg` at its default
 * props too, and each other `test/<name>-<kind>.svg`, drawn with `kind`.
 */
export function scenePictures(part) {
  const kinds = Object.entries(part.kinds ?? {});
  if (kinds.length === 0) {
    return [
      {
        kind: undefined,
        path: `test/${part.name}.svg`,
        depicts: part.description,
        props: {},
      },
    ];
  }
  return kinds.map(([kind, depicts], i) => ({
    kind,
    path: i === 0 ? `test/${part.name}.svg` : `test/${part.name}-${kind}.svg`,
    depicts,
    props: i === 0 ? {} : { kind },
  }));
}

/**
 * Every block and scene, read and checked: `{ parts, broken, problems }`.
 * `parts` holds the record of each part whose folder and manifest pass, by
 * part name, and `broken` the names of the parts whose folders are there
 * but fail. A part's record is its manifest's fields with the optional ones
 * filled in, plus `id`, `kind`, `name`, `dir`, `requires` (the parts it
 * names, by part name) and `files` (what git tracks in its folder).
 */
export function readParts(root, { tracked = trackedTemplates(root) } = {}) {
  const { parts: folders, stray } = sharedPaths(tracked);
  const problems = stray.map(
    source =>
      `${source} belongs to no template, block or scene: what templates ` +
      `share goes in ${BASE_DIR}/, ${PART_KINDS.block.dir}/<name>/ or ` +
      `${PART_KINDS.scene.dir}/<name>/`
  );
  const parts = new Map();
  const broken = new Set();
  if (folders.size === 0) return { parts, broken, problems };
  const schema = readSchema(root, BLOCK_SCHEMA, tracked);
  problems.push(...schema.problems);
  for (const [id, files] of folders) {
    const { kind, name } = parsePartId(id);
    const dir = `${PART_KINDS[kind].dir}/${name}`;
    const own = trackedFileProblems(root, dir, files, {
      tooling: false,
    }).problems;
    if (!SLUG.test(name)) {
      problems.push(
        `${dir}/ is not a ${kind}'s name: a folder's name is its name, ` +
          'lowercase words joined by hyphens, so rename it'
      );
      broken.add(id);
      continue;
    }
    for (const file of files) {
      const top = file.includes('/') ? `${file.split('/')[0]}/` : file;
      const guide = agentGuideProblem(`${dir}/`, file);
      if (guide) own.push(guide);
      else if (!PART_ENTRIES.includes(top)) {
        own.push(
          `${dir}/${file} is not part of a ${kind}'s folder, which holds ` +
            `${PART_ENTRIES.join(', ')}: code that ships goes in src/`
        );
      } else if (file.startsWith('root/')) {
        const problem = rootFileProblem(`${dir}/`, file.slice('root/'.length));
        if (problem) own.push(problem);
      }
    }
    if (files.includes(PROJECT_GUIDE)) {
      own.push(...notesProblems(`${dir}/${PROJECT_GUIDE}`, root));
    }
    if (!files.some(file => /^src\/index\.tsx?$/.test(file))) {
      own.push(
        `${dir} has no src/index.ts or src/index.tsx, the entry a project ` +
          `imports it by (./${PART_KINDS[kind].field}/${name})`
      );
    }
    const file = `${dir}/${BLOCK_MANIFEST}`;
    let manifest;
    if (!files.includes(BLOCK_MANIFEST)) {
      own.push(
        `${dir}/ has no ${BLOCK_MANIFEST} that git tracks; write one, ` +
          `checked against ${BLOCK_SCHEMA}, and \`git add\` it`
      );
    } else {
      const read = readJson(root, file, tracked);
      if (read.problem) own.push(read.problem);
      else if (schema.schema) {
        const shape = checkValue(read.value, schema.schema).map(
          p => `${file}: ${p}`
        );
        own.push(...shape);
        if (shape.length === 0) {
          own.push(
            ...bannedProblems(file, read.value),
            ...sceneFieldProblems(file, kind, name, read.value)
          );
          manifest = read.value;
        }
      }
    }
    problems.push(...own);
    if (own.length || !manifest) {
      broken.add(id);
      continue;
    }
    // `$schema` points an editor at the schema and means nothing past it.
    const fields = Object.fromEntries(
      Object.entries(manifest).filter(([key]) => key !== '$schema')
    );
    const preview = {
      dependencies: {},
      devDependencies: {},
      scripts: {},
      ...fields.preview,
    };
    parts.set(id, {
      id,
      kind,
      name,
      dir,
      blocks: [],
      scenes: [],
      dependencies: {},
      devDependencies: {},
      overrides: {},
      ...fields,
      preview,
      requires: requiresOf(fields),
      files,
    });
  }
  for (const part of parts.values()) {
    problems.push(
      ...partClosure(
        part.requires,
        parts,
        broken,
        `${part.dir}/${BLOCK_MANIFEST}`
      ).problems,
      ...previewBlockProblems(part, parts, broken)
    );
  }
  return { parts, broken, problems: [...new Set(problems)] };
}

/**
 * What is wrong with the blocks a part names for its preview alone
 * (`preview.blocks`): one that is the part itself, one its `blocks` give it
 * already, one it has no preview/ to use, and each problem partClosure
 * finds, such as a name with no folder or a loop. A block that needs the
 * part is no loop here: the preview imports both, and neither imports the
 * preview.
 */
function previewBlockProblems(part, parts, broken) {
  const at = `${part.dir}/${BLOCK_MANIFEST}: \`preview.blocks\``;
  const { blocks = [] } = part.preview;
  if (blocks.length === 0) return [];
  if (!part.files.some(file => file.startsWith('preview/'))) {
    return [
      `${at} names blocks for a preview, and ${part.dir}/ has no preview/ ` +
        'to use them; add one or drop the key',
    ];
  }
  return blocks.flatMap(name => {
    const id = partId('block', name);
    if (id === part.id) {
      return [
        `${at} names "${name}", the block itself, which its preview has ` +
          'already; drop it',
      ];
    }
    if (part.requires.includes(id)) {
      return [
        `${at} names "${name}", which \`blocks\` names too, so the preview ` +
          'has it already; keep it in one of them',
      ];
    }
    return partClosure([id], parts, broken, at).problems;
  });
}

/** The part names a manifest's `blocks` and `scenes` give. */
function requiresOf(manifest) {
  return Object.entries(PART_KINDS).flatMap(([kind, { field }]) =>
    (Array.isArray(manifest?.[field]) ? manifest[field] : []).map(name =>
      partId(kind, name)
    )
  );
}

/**
 * The parts `ids` need, themselves included, each once and sorted:
 * `{ ids, problems }`. The problems, said as from `at`, name a part that has
 * no folder, one whose folder fails its checks (`broken`), and a loop of
 * parts that need each other.
 */
export function partClosure(ids, parts, broken, at) {
  const problems = [];
  const seen = new Set();
  const missing = new Set();
  const visit = (id, chain) => {
    if (chain.includes(id)) {
      problems.push(
        `${at}: ${[...chain.slice(chain.indexOf(id)), id].join(' needs ')}, ` +
          'a loop; a part never needs itself, so drop one of them'
      );
      return;
    }
    if (seen.has(id)) return;
    const part = parts.get(id);
    if (!part) {
      if (missing.has(id)) return;
      missing.add(id);
      const { kind, name } = parsePartId(id);
      const { dir, field } = PART_KINDS[kind];
      const via = chain.length ? ` (${[...chain, id].join(' needs ')})` : '';
      problems.push(
        broken.has(id)
          ? `${at} uses ${id}${via}, whose folder fails its checks; fix ` +
              `${dir}/${name}/`
          : `${at} uses ${id}${via}, and ${dir}/ has no folder "${name}" ` +
              `for it; fix the name in \`${field}\` or add the ${kind}`
      );
      return;
    }
    seen.add(id);
    for (const next of part.requires) visit(next, [...chain, id]);
  };
  for (const id of ids) visit(id, []);
  return { ids: [...seen].sort(byCodePoint), problems };
}

/** The sections of package.json a layer's packages merge into. */
const DEP_FIELDS = ['dependencies', 'devDependencies'];

/**
 * The packages no template, block or scene may name (#2720's standing rule):
 * Tailwind CSS and its plugins, and shadcn with what its components are made
 * of (Radix, and the class helpers they compose Tailwind's classes with). A
 * project builds with bestax-bulma's components instead. A package the
 * project imports must be named in a manifest, so this keeps them out of the
 * code too.
 */
export const BANNED_PACKAGES = [
  /^tailwindcss(?:$|-)/,
  /^@tailwindcss\//,
  /^tailwind-merge$/,
  /^tw-animate-css$/,
  /^class-variance-authority$/,
  /^shadcn(?:-ui)?$/,
  /^@shadcn\//,
  /^@radix-ui\//,
];

/** A stylesheet, in any language a Vite project may write one in. */
export const STYLE_FILE = /\.(?:css|scss|sass|less|styl|pcss|postcss)$/;

/** A stylesheet in a language with `//` line comments. */
export const LINE_COMMENTS = /\.(?:scss|sass|less|styl)$/;

/**
 * A line comment, in a stylesheet that has them (LINE_COMMENTS): `//` at the
 * start of a line or after a space, so a URL's `//` stays.
 */
export const LINE_COMMENT = /(^|\s)\/\/[^\n]*/g;

/**
 * A Tailwind CSS directive: `@tailwind`, `@apply`, `@config`, and the
 * `@import` that loads Tailwind 4.
 */
const TAILWIND_DIRECTIVE =
  /@(?:tailwind|apply|config)\b|@import\s+(?:url\(\s*)?['"]tailwindcss(?:\/[^'"]*)?['"]/;

/**
 * Problems with the packages `manifest` names, as the file `at` gives them:
 * each one BANNED_PACKAGES lists, in its own sections and its preview's.
 */
export function bannedProblems(at, manifest) {
  const problems = [];
  const sections = [
    ...DEP_FIELDS.map(field => [field, manifest?.[field]]),
    ...DEP_FIELDS.map(field => [
      `preview.${field}`,
      manifest?.preview?.[field],
    ]),
  ];
  for (const [field, deps] of sections) {
    for (const dep of Object.keys(isObject(deps) ? deps : {})) {
      if (!BANNED_PACKAGES.some(pattern => pattern.test(dep))) continue;
      problems.push(
        `${at} names ${dep} in \`${field}\`; no template, block or scene ` +
          "uses Tailwind CSS or shadcn, so build it from bestax-bulma's " +
          'components, as templates/CLAUDE.md says'
      );
    }
  }
  return problems;
}

/**
 * Problems with the stylesheets among `paths` under `root`: each that uses
 * a Tailwind CSS directive outside a comment.
 */
export function styleProblems(root, paths) {
  const problems = [];
  for (const path of paths) {
    if (!STYLE_FILE.test(path)) continue;
    let css = (textOf(root, path) ?? '').replace(/\/\*[\s\S]*?\*\//g, '');
    if (LINE_COMMENTS.test(path)) css = css.replace(LINE_COMMENT, '$1');
    const found = css.match(TAILWIND_DIRECTIVE);
    if (found) {
      problems.push(
        `${path} uses \`${found[0]}\`, which only Tailwind CSS reads; no ` +
          'template, block or scene uses it, so write the rule in plain CSS ' +
          "on Bulma's variables, where no bestax component or helper prop " +
          'does the job, as templates/CLAUDE.md says'
      );
    }
  }
  return problems;
}

const CARET = /^\^(\d+)\.(\d+)\.(\d+)$/;

/**
 * What a caret range keeps fixed, the releases it calls compatible: the
 * major, or below 1.0.0 the minor too, and below 0.1.0 the patch too, as
 * semver's caret reads them. Null for a range that is no caret.
 */
function caretLine(range) {
  const match = CARET.exec(range);
  if (!match) return null;
  const [, major, minor, patch] = match;
  if (major !== '0') return major;
  return minor !== '0' ? `0.${minor}` : `0.0.${patch}`;
}

/**
 * The higher of two caret ranges on one line of compatible releases
 * (caretLine), as the merged range, or null when they are not, and so
 * can't merge: two majors, two minors below 1.0.0, or no caret.
 */
export function higherCaret(a, b) {
  const line = caretLine(a);
  if (line === null || line !== caretLine(b)) return null;
  return compareVersions(a.slice(1), b.slice(1)) >= 0 ? a : b;
}

const NODE_FLOOR = /^>=(\d+\.\d+\.\d+)$/;
const NODE_CLAUSE = /^(\^|>=)((\d+)\.\d+\.\d+)$/;

/**
 * The stricter of two Node ranges, `have` (the base's, or what a layer
 * before raised it to) and `want`, a part's `>=` floor, as the merged range:
 * what is left of each of `have`'s clauses (`^` or `>=` a release) above
 * the floor. A clause wholly below it goes, one that starts at or above it
 * stays, and a `>=` clause below it starts at the floor. Null when they
 * can't be compared that simply: a floor inside a `^` clause, which would
 * need a range of a new shape, a clause of another shape, or nothing left.
 */
export function stricterNode(have, want) {
  const floor = NODE_FLOOR.exec(want);
  if (!floor) return null;
  if (have === undefined || have === want) return want;
  const clauses = have
    .split('||')
    .map(clause => NODE_CLAUSE.exec(clause.trim()));
  if (clauses.some(clause => !clause)) return null;
  const left = [];
  for (const [clause, op, start, major] of clauses) {
    const above = compareVersions(start, floor[1]) >= 0;
    if (op === '>=') left.push(above ? clause.trim() : want);
    else if (above) left.push(clause.trim());
    else if (compareVersions(`${Number(major) + 1}.0.0`, floor[1]) > 0) {
      return null;
    }
  }
  return left.length ? [...new Set(left)].join(' || ') : null;
}

/** An object's entries sorted by key, as npm writes a package's sections. */
const sortedObject = object =>
  Object.fromEntries(
    Object.entries(object).sort(([a], [b]) => byCodePoint(a, b))
  );

/**
 * A project's package.json, as an object: `{ pkg, problems }`. It is
 * `base`, BASE_PACKAGE, named `name`, with each of `layers` merged in, in
 * order: `{ at, dependencies, devDependencies, overrides, scripts, engines }`,
 * `at` naming the file each comes from.
 *
 * A package two layers name merges when the two ranges are the same, or
 * carets on one major, to the higher floor. Anything else is refused,
 * naming both files: two majors, a range that is no caret, one package in
 * two sections, an override or a script given two values. `engines.node`
 * takes the stricter of the base's and each layer's floor (stricterNode). `overrides` is
 * written twice, as npm's `overrides` and yarn's `resolutions`; pnpm reads
 * it from the pnpm-workspace.yaml composeProject writes beside it
 * (pnpmWorkspace). Each section's packages are sorted, and the keys keep
 * the base's order, with `name` first and the overrides after
 * devDependencies; a section left empty is left out.
 */
export function mergePackage(base, name, layers) {
  const baseAt = `${BASE_DIR}/${BASE_PACKAGE}`;
  const problems = [];
  const pkg = {};
  for (const [key, value] of Object.entries(base)) {
    if (key !== 'name') pkg[key] = isObject(value) ? { ...value } : value;
  }
  const owners = new Map();
  for (const section of DEP_FIELDS) {
    pkg[section] = isObject(pkg[section]) ? pkg[section] : {};
    for (const dep of Object.keys(pkg[section])) {
      owners.set(dep, { section, at: baseAt });
    }
  }
  const overrides = { ...(isObject(base.overrides) ? base.overrides : {}) };
  const overrideAt = new Map(Object.keys(overrides).map(dep => [dep, baseAt]));
  pkg.scripts = isObject(pkg.scripts) ? pkg.scripts : {};
  // The layers' Node floors, met all at once by the highest of them, so the
  // order of the parts never changes the result.
  const floors = [];
  const scriptAt = new Map(
    Object.keys(pkg.scripts).map(script => [script, baseAt])
  );
  const entries = value => Object.entries(isObject(value) ? value : {});
  for (const layer of layers) {
    for (const section of DEP_FIELDS) {
      for (const [dep, range] of entries(layer[section])) {
        const owner = owners.get(dep);
        if (!owner) {
          pkg[section][dep] = range;
          owners.set(dep, { section, at: layer.at });
          continue;
        }
        if (owner.section !== section) {
          problems.push(
            `${layer.at} puts ${dep} in ${section}, and ${owner.at} in ` +
              `${owner.section}; a package sits in one section, so move one`
          );
          continue;
        }
        const have = pkg[section][dep];
        if (have === range) continue;
        const merged = higherCaret(have, range);
        if (!merged) {
          problems.push(
            `${layer.at} asks for ${dep} ${range}, and ${owner.at} for ` +
              `${have}; two ranges merge only as carets on one major (one ` +
              'minor below 1.0.0), so give both the same one'
          );
          continue;
        }
        if (merged !== have) {
          pkg[section][dep] = merged;
          owners.set(dep, { section, at: layer.at });
        }
      }
    }
    for (const [dep, version] of entries(layer.overrides)) {
      if (Object.hasOwn(overrides, dep) && overrides[dep] !== version) {
        problems.push(
          `${layer.at} overrides ${dep} with ${version}, and ` +
            `${overrideAt.get(dep)} with ${overrides[dep]}; give both one release`
        );
        continue;
      }
      overrides[dep] = version;
      if (!overrideAt.has(dep)) overrideAt.set(dep, layer.at);
    }
    const node = layer.engines?.node;
    if (node !== undefined && NODE_FLOOR.test(node)) {
      floors.push({ at: layer.at, node });
    } else if (node !== undefined) {
      problems.push(
        `${layer.at} asks for Node ${node}; a part gives its Node floor as ` +
          '`>=` a full release, so it compares with the others'
      );
    }
    for (const [script, command] of entries(layer.scripts)) {
      if (
        Object.hasOwn(pkg.scripts, script) &&
        pkg.scripts[script] !== command
      ) {
        problems.push(
          `${layer.at} gives the "${script}" script, which ` +
            `${scriptAt.get(script)} gives already; name it anew`
        );
        continue;
      }
      pkg.scripts[script] = command;
      scriptAt.set(script, layer.at);
    }
  }
  if (floors.length) {
    const highest = floors.reduce((top, floor) =>
      compareVersions(floor.node.slice(2), top.node.slice(2)) > 0 ? floor : top
    );
    const have = pkg.engines?.node;
    const merged = stricterNode(have, highest.node);
    if (merged === null) {
      problems.push(
        `${highest.at} asks for Node ${highest.node}, and ${baseAt} for ` +
          `${have}; a part gives a \`>=\` floor that sits above or below each ` +
          "of the base's ranges, so the two compare"
      );
    } else {
      pkg.engines = {
        ...(isObject(pkg.engines) ? pkg.engines : {}),
        node: merged,
      };
    }
  }
  // npm refuses an override of a package the project depends on directly
  // unless the two ranges match, so the override is the dependency's own.
  for (const [dep, version] of Object.entries(overrides)) {
    const section = DEP_FIELDS.find(field => Object.hasOwn(pkg[field], dep));
    if (section && pkg[section][dep] !== version) {
      problems.push(
        `${overrideAt.get(dep)} overrides ${dep}, which the project depends ` +
          `on directly (${section}, ${pkg[section][dep]} from ` +
          `${owners.get(dep).at}); npm refuses that, so set its range there ` +
          'and drop the override'
      );
    }
  }
  const out = { name };
  const placeOverrides = () => {
    if (Object.keys(overrides).length === 0 || out.overrides) return;
    out.overrides = sortedObject(overrides);
    out.resolutions = sortedObject(overrides);
  };
  for (const [key, value] of Object.entries(pkg)) {
    if (key === 'overrides' || key === 'resolutions') continue;
    if (DEP_FIELDS.includes(key)) {
      if (Object.keys(value).length) out[key] = sortedObject(value);
      if (key === 'devDependencies') placeOverrides();
    } else if (key !== 'scripts' || Object.keys(value).length) out[key] = value;
  }
  placeOverrides();
  return { pkg: out, problems };
}

/**
 * The pnpm-workspace.yaml a project with overrides gets, holding them
 * alone, since pnpm reads overrides from that file and not package.json.
 */
export function pnpmWorkspace(overrides) {
  const quote = value => `'${String(value).replaceAll("'", "''")}'`;
  return [
    '# The overrides in package.json, for pnpm, which reads them from here.',
    'overrides:',
    ...Object.entries(overrides).map(
      ([dep, version]) => `  ${quote(dep)}: ${quote(version)}`
    ),
    '',
  ].join('\n');
}

/**
 * The shared pieces every project is composed from, read once:
 * `{ tracked, templates, own, base, parts, broken, problems }`, `templates`
 * being templatePaths' listing and `own` each template's files from it, by
 * slug, as `{ path, source }` with `path` relative to its folder.
 */
export function readShared(root, tracked = trackedTemplates(root)) {
  const paths = sharedPaths(tracked);
  const base = readBase(root, tracked, paths.base);
  const parts = readParts(root, { tracked });
  const templates = templatePaths(tracked);
  const own = new Map(templates.slugs.map(slug => [slug, []]));
  for (const { path, source } of templates.files) {
    const slug = path.slice(0, path.indexOf('/'));
    own.get(slug).push({ path: path.slice(slug.length + 1), source });
  }
  return {
    tracked,
    templates,
    own,
    base,
    parts: parts.parts,
    broken: parts.broken,
    problems: [...base.problems, ...parts.problems],
  };
}

/**
 * The parts of a template's project that are its own design: those its
 * manifest names and what they need, but no part marked `internal` (the
 * scene kit, the page viewer every template holds) and nothing the template
 * holds only through one, such as the color-scheme block the viewer brings.
 * A template that names that block itself has it as its own. The usage scan
 * counts these parts and leaves the rest of the project out, and the page
 * viewer offers its scheme switch only where the color-scheme block is one
 * of them. A manifest that can't be read names none.
 */
export function designParts(root, slug, shared) {
  const read = readJson(
    root,
    `${TEMPLATES_DIR}/${slug}/${MANIFEST}`,
    shared.tracked
  );
  return ownDesign(read.value, shared.parts);
}

/** designParts for a manifest already read, over the parts `parts`. */
function ownDesign(manifest, parts) {
  const own = new Set();
  const visit = id => {
    const part = parts.get(id);
    if (own.has(id) || !part || part.internal) return;
    own.add(id);
    part.requires.forEach(visit);
  };
  requiresOf(manifest).forEach(visit);
  return own;
}

/** A map a manifest gives, read loosely, for composing a project. */
const mapOf = value => (isObject(value) ? value : {});

/**
 * One layer's files, as composeProject stacks them: `{ path, source }` each,
 * the path in the project and the repo path it comes from.
 */
const placed = (dir, files, from, to) =>
  files
    .filter(file => file.startsWith(from))
    .map(file => ({
      path: `${to}${file.slice(from.length)}`,
      source: `${dir}/${file}`,
    }));

/** The layers a part's files make in a project: its src/ and its root/. */
const partLayer = part => ({
  at: `${part.dir}/`,
  mayReplace: true,
  files: [
    ...placed(
      part.dir,
      part.files,
      'src/',
      `${PART_KINDS[part.kind].into}/${part.name}/`
    ),
    ...placed(part.dir, part.files, 'root/', ''),
  ],
});

/** A part's packages, as mergePackage takes a layer. */
const partPackages = part => ({
  at: `${part.dir}/${BLOCK_MANIFEST}`,
  dependencies: part.dependencies,
  devDependencies: part.devDependencies,
  overrides: part.overrides,
  engines: part.engines,
});

/** A repo file's text, or undefined for one that is not a regular file. */
function textOf(root, source) {
  return lstatOrNull(join(root, source))?.isFile()
    ? readFileSync(join(root, source), 'utf8')
    : undefined;
}

/** A part's folder in a project: `src/blocks/hero/`. */
const partFolder = part => `${PART_KINDS[part.kind].into}/${part.name}/`;

/**
 * What a project's CLAUDE.md adds to the line of a scene with kinds: the
 * names its `kind` prop takes, the default first. Empty for any other part.
 */
const kindsNote = part => {
  const [first, ...others] = Object.keys(part.kinds ?? {});
  if (!first) return '';
  const names = others.map(kind => `, \`${kind}\``).join('');
  return ` Its \`kind\` prop picks the picture: \`${first}\` (the default)${names}.`;
};

/**
 * A project's CLAUDE.md, from the guide at `source` (PROJECT_GUIDE, the
 * base's or the template's own): `{ text, problems }`. Each region in
 * GUIDE_REGIONS is written from the manifest, the parts the project holds
 * and the paths it ships, and the markers go. The parts region gives each
 * part's own notes (its PROJECT_GUIDE) under a `##` of its own, their
 * headings taken down beneath it (partNotes). A guide missing a region is a
 * problem; the guide is written all the same.
 */
export function projectGuide(root, source, { manifest, parts, paths }) {
  // A manifest that breaks its schema still writes a guide; the checks name it.
  const about = isObject(manifest) ? manifest : {};
  const problems = [];
  let text = textOf(root, source) ?? '';
  let regions;
  try {
    regions = readRegions(text, source);
  } catch (err) {
    return { text, problems: [err.message] };
  }
  const missing = GUIDE_REGIONS.filter(id => !regions.has(id));
  if (missing.length) {
    problems.push(
      `${source} has no region for ${missing.join(', ')}; keep every one ` +
        `of ${BASE_DIR}/${PROJECT_GUIDE}'s regions, which the project's ` +
        `${GUIDE_FILE} is written into`
    );
  }
  const pages = (Array.isArray(about.pages) ? about.pages : []).filter(
    isObject
  );
  const notes = [];
  for (const part of parts) {
    if (!part.files.includes(PROJECT_GUIDE)) continue;
    const file = `${part.dir}/${PROJECT_GUIDE}`;
    const body = partNotes((textOf(root, file) ?? '').trim());
    notes.push(`## ${part.title}\n\nIn \`${partFolder(part)}\`.\n\n${body}`);
  }
  const bodies = {
    title: `# ${about.title ?? ''}`,
    about: about.description ?? '',
    run: [
      '```bash',
      'npm install',
      'npm run dev',
      '```',
      '',
      '`npm run build` writes the site to `dist/`, and `npm run preview` ' +
        'serves that build.',
    ].join('\n'),
    pages: pages.map(({ path, title }) => `- \`${path}\`: ${title}`).join('\n'),
    layout: [
      '- `src/`: its own code. `src/main.tsx` starts it and `src/App.tsx` ' +
        'draws it.',
      ...parts.map(
        part =>
          `- \`${partFolder(part)}\`: ${part.description}${kindsNote(part)}`
      ),
      ...(paths.some(path => path.startsWith('public/'))
        ? [
            `- \`public/\`: its images, each drawn for it, and how in ` +
              `\`${PROVENANCE}\`.`,
          ]
        : []),
      ...(paths.some(path => path.startsWith('design/'))
        ? [
            '- `design/`: the SVG sources its PNG images are rendered from. ' +
              'Change a source, then render its PNG again at the width and ' +
              'height its root `<svg>` declares, times the `exportOf.scale` ' +
              `its PNG's entry in \`${PROVENANCE}\` gives.`,
          ]
        : []),
    ].join('\n'),
    parts: notes.join('\n\n'),
  };
  for (const id of GUIDE_REGIONS) {
    text = replaceRegion(text, id, bodies[id], source);
  }
  // An empty region leaves blank lines behind; one stays between blocks,
  // and every one inside a fence, which is a part's notes' code.
  const lines = stripGeneratedMarkers(text).trim().split('\n');
  const fenced = fenceMask(lines);
  const kept = lines.filter(
    (line, i) => fenced[i] || line !== '' || lines[i - 1] !== ''
  );
  return { text: `${kept.join('\n')}\n`, problems };
}

/**
 * What the code of a scene with kinds draws, as its entry in a template's
 * record says it: every kind, by the name its `kind` prop takes, with the
 * sentence that says what that picture shows, the default first.
 */
export const kindsDepicted = pictures =>
  [
    "Its kind prop picks one of these pictures, the first when it's given none.",
    ...pictures.map(({ kind, depicts }) => `${kind}: ${depicts}`),
  ].join(' ');

/**
 * The record of the images a template ships, with an entry for each scene
 * it holds that has one: `{ text, problems }`, `text` undefined when no
 * scene adds an entry and the template's own record, `own` (the planned
 * file, or undefined), ships as it is. A scene draws inline, so its entry
 * names the file that draws it, `src/scenes/<name>/index.tsx`, with that
 * file's hash, and takes the rest from the entry of its own record for its
 * reference drawing, `test/<name>.svg`. One file draws every kind of a scene
 * with kinds, so its one entry says what each kind shows (kindsDepicted),
 * dated when the newest of their pictures was made.
 */
export function sceneRecord(root, slug, own, parts) {
  const problems = [];
  const entries = [];
  for (const part of parts) {
    if (part.kind !== 'scene' || !part.files.includes(PROVENANCE)) continue;
    const at = `${part.dir}/${PROVENANCE}`;
    let record;
    try {
      record = JSON.parse(textOf(root, at) ?? '');
    } catch {
      // Not JSON: the image check names it.
      continue;
    }
    const images = Array.isArray(record?.images) ? record.images : [];
    const pictures = scenePictures(part).map(picture => ({
      ...picture,
      entry: images.find(image => image?.path === picture.path),
    }));
    const missing = pictures.filter(picture => !picture.entry);
    for (const { path } of missing) {
      problems.push(
        `${at} has no entry for ${path}, the drawing ${part.name}'s ` +
          'test holds it to, which the record of each template that draws ' +
          'it is written from'
      );
    }
    if (missing.length) continue;
    const code = part.files.find(file => /^src\/index\.tsx?$/.test(file));
    const bytes = readFileSync(join(root, part.dir, code));
    // Every field the default drawing's entry has, such as a third-party
    // image's credit, with the file that draws it in the project and its
    // hash. That file draws every kind of a scene with kinds, so the entry
    // names them all, and dates the newest.
    const [first] = pictures;
    entries.push({
      ...first.entry,
      path: `${partFolder(part)}${code.slice('src/'.length)}`,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      ...(first.kind === undefined
        ? {}
        : {
            made: pictures
              .map(p => p.entry.made)
              .filter(Boolean)
              .sort()
              .at(-1),
            depicts: kindsDepicted(pictures),
          }),
    });
  }
  if (entries.length === 0) return { text: undefined, problems };
  let record = { template: slug, images: [] };
  if (own) {
    try {
      record = JSON.parse(textOf(root, own.source) ?? '');
    } catch {
      return { text: undefined, problems };
    }
  }
  // A record that is no record ships as it is, for the image check to name.
  if (!isObject(record) || !Array.isArray(record.images)) {
    return { text: undefined, problems };
  }
  const images = record.images;
  return {
    text: `${JSON.stringify({ ...record, images: [...images, ...entries] }, null, 2)}\n`,
    problems,
  };
}

/** Whether a part is a scene that draws a picture, which a kit never does. */
const drawsPicture = ({ id, kind }) =>
  kind === 'scene' && !isKit(parsePartId(id).name);

/**
 * Whether a part has a project of its own: one with a preview/, and every
 * scene but a kit, whose preview is written when it has none.
 */
export const hasPreview = part =>
  part.files.some(file => file.startsWith('preview/')) || drawsPicture(part);

/**
 * The page of a scene's preview that shows the scene alone, at its first
 * seed, across the window: the picture the gallery's Blocks page shows for
 * the scene (`#card` in `_base/scene-preview/ScenePreview.tsx`). A preview a
 * scene writes itself answers it too.
 */
export const CARD_PAGE = '/#card';

/**
 * Each part with a project of its own, as a record the screenshot script
 * captures like a template's: a part with a preview/, and every scene, whose
 * preview is written when it has none. `{ slug, target, dir, title,
 * description, pages, scheme, viewports, parts }`, with `slug` its partSlug,
 * `target` its name, its page at `/` and, for a scene, its card's (CARD_PAGE),
 * both color schemes, and `parts` the parts it needs,
 * so projectDirs names every folder its project comes from.
 */
export function partPreviews(shared) {
  return [...shared.parts.values()].filter(hasPreview).map(part => ({
    slug: partSlug(part.id),
    target: part.id,
    dir: part.dir,
    title: part.title,
    description: part.description,
    pages: [
      { path: '/', title: part.title },
      ...(part.kind === 'scene'
        ? [{ path: CARD_PAGE, title: `${part.title}, alone` }]
        : []),
    ],
    scheme: 'both',
    // The Blocks page shows a part on a desktop, so that is all it needs.
    viewports: ['desktop'],
    parts: partClosure(
      [part.id, ...previewNeeds(part)],
      shared.parts,
      shared.broken,
      part.dir
    ).ids.filter(id => id !== part.id),
  }));
}

/** Whether a part's preview is the one the reader writes (scenePreviewApp). */
const writtenPreview = part =>
  drawsPicture(part) && !part.files.some(file => file.startsWith('preview/'));

/**
 * The parts a part's own project needs beyond its own, for its preview: the
 * blocks its manifest's `preview.blocks` names, and the scene kit, for a
 * mascot whose preview is written, which puts it in the kit's button. No
 * template that uses the part gets them.
 */
export const previewNeeds = part => [
  ...(part.preview.blocks ?? []).map(name => partId('block', name)),
  ...(writtenPreview(part) && part.mascot ? [SCENE_KIT] : []),
];

/** A part's name as its component is named: `key-shield` is KeyShield. */
export const pascalName = name =>
  name
    .split('-')
    .map(word => `${word[0].toUpperCase()}${word.slice(1)}`)
    .join('');

/**
 * The App.tsx of the project of a scene with no preview of its own: the
 * base's ScenePreview, handed the scene, which exports a component named
 * after its folder (pascalName), the names of its kinds when it has them,
 * and a mascot's words with the scene kit's SceneButton.
 */
export function scenePreviewApp(part) {
  const scene = pascalName(part.name);
  const kit = parsePartId(SCENE_KIT).name;
  const mascot = part.mascot
    ? [
        '      mascot={{',
        `        label: ${JSON.stringify(part.mascot.label)},`,
        `        says: ${JSON.stringify(part.mascot.says)},`,
        '        button: SceneButton,',
        '      }}',
      ]
    : [];
  return [
    `// ${part.title} on its own, written for a scene with no preview of its own.`,
    "import { ScenePreview } from './ScenePreview.tsx';",
    ...(part.mascot ? [`import { SceneButton } from './scenes/${kit}';`] : []),
    `import { ${scene} as Scene } from './scenes/${part.name}';`,
    '',
    'export default function App() {',
    '  return (',
    '    <ScenePreview',
    `      title={${JSON.stringify(part.title)}}`,
    '      scene={Scene}',
    ...(part.kinds
      ? [`      kinds={${JSON.stringify(Object.keys(part.kinds))}}`]
      : []),
    ...mascot,
    '    />',
    '  );',
    '}',
    '',
  ].join('\n');
}

/**
 * The page viewer's PAGE_VIEWER_INFO for a project: what the viewer knows of
 * the template it sits in, as a module. A template's comes from its
 * manifest: its title, its page in the gallery, its folder in the mirror as
 * StackBlitz opens it, its color schemes and its pages. A part's own project, the one its preview
 * runs in, has no manifest and nothing in the mirror, so it gets the part's
 * `title`, the gallery's Blocks page, both schemes, no StackBlitz link and no
 * pages, and its preview passes the viewer its own. `demo` says whether a part the project holds answers the
 * demo paths (its manifest's `demoApi`), so the viewer asks for them only
 * then, and `schemeSwitch` whether the viewer may set the scheme, through
 * the color-scheme block's store, which a template showing both schemes
 * keeps its scheme in.
 */
export function pageViewerInfo(
  slug,
  manifest,
  { title, demo = false, schemeSwitch = false } = {}
) {
  const about = isObject(manifest) ? manifest : {};
  const pages = (Array.isArray(about.pages) ? about.pages : [])
    .filter(
      page =>
        isObject(page) &&
        typeof page.path === 'string' &&
        typeof page.title === 'string'
    )
    .map(({ path, title: name }) => ({ path, title: name }));
  const info = slug
    ? {
        title: typeof about.title === 'string' ? about.title : slug,
        gallery: `${GALLERY_PAGE}/${slug}`,
        stackblitz: stackblitzFolder(slug),
        scheme: typeof about.scheme === 'string' ? about.scheme : 'both',
        pages,
        demo,
        schemeSwitch: schemeSwitch && (about.scheme ?? 'both') === 'both',
      }
    : {
        title,
        gallery: `${GALLERY_PAGE}/blocks`,
        stackblitz: null,
        scheme: 'both',
        pages: [],
        demo,
        schemeSwitch,
      };
  return [
    '// What the page viewer knows about the template this project was made',
    '// from: its name, its page on bestax.io, where its source opens in',
    '// StackBlitz, the color schemes it shows, its pages, whether its mock',
    '// API answers the demo paths, and whether the viewer may switch its',
    "// scheme. Written from the template's manifest when the project was made.",
    "import type { TemplateInfo } from './info.ts';",
    '',
    `export const template: TemplateInfo = ${JSON.stringify(info, null, 2)};`,
    '',
  ].join('\n');
}

/**
 * The standalone project `target` is, planned: `{ files, pkg, parts,
 * problems }`. `target` is a template's slug, with its parsed `manifest`,
 * or a part's name (`block:hero`), for the project its preview/ runs in.
 *
 * A project stacks layers: the base's files, then a part's project's shell
 * (BASE_SHELL), then each part it uses, then the template's own files less
 * its manifest and its tests (TEMPLATE_TESTS), or the part's preview/ as
 * src/. A part's root/ may replace
 * a base file, its preview a shell file, and a template's own guide
 * (PROJECT_GUIDE) the base's; any other path two layers both write is
 * refused, naming both, so no template keeps a copy of a part or of the
 * base. package.json is written by mergePackage, and pnpm-workspace.yaml
 * beside it when the packages have overrides. A template's CLAUDE.md is
 * written from its guide (projectGuide), and its image-provenance.json
 * with its scenes' entries (sceneRecord). `files` are `{ path, source }`
 * or, for those written, `{ path, content }`, sorted by path, and `parts`
 * every part the project holds, by name.
 */
export function composeProject(root, target, shared, manifest) {
  const problems = [];
  // Files written for the project rather than copied, beside package.json.
  const generated = [];
  const asPart = parsePartId(target);
  const layers = [
    {
      at: `${BASE_DIR}/`,
      replaceable: true,
      files: placed(BASE_DIR, shared.base.files, '', ''),
    },
  ];
  let label;
  let ownLayer;
  let ownPackages;
  let wanted;
  if (asPart) {
    const part = shared.parts.get(target);
    if (!part) {
      const { kind, name } = asPart;
      return {
        files: [],
        parts: [],
        problems: [
          shared.broken.has(target)
            ? `${PART_KINDS[kind].dir}/${name}/ fails its checks, so it has no project`
            : `${target} is no ${kind}: ${PART_KINDS[kind].dir}/${name}/ holds no file git tracks`,
        ],
      };
    }
    label = part.dir;
    wanted = [target, ...previewNeeds(part)];
    layers.push({
      at: `${BASE_DIR}/${BASE_SHELL}`,
      replaceable: true,
      files: placed(BASE_DIR, shared.base.shell, BASE_SHELL, ''),
    });
    ownLayer = {
      at: `${part.dir}/preview/`,
      mayReplace: true,
      files: placed(part.dir, part.files, 'preview/', 'src/'),
    };
    // Its own tests, which its `test` script runs, beside its preview.
    layers.push({
      at: `${part.dir}/test/`,
      files: placed(part.dir, part.files, 'test/', 'test/'),
    });
    if (writtenPreview(part)) {
      // A scene shows itself the way every scene does, unless it says how.
      ownLayer.files = placed(
        BASE_DIR,
        shared.base.sceneShell,
        BASE_SCENE_SHELL,
        'src/'
      );
      generated.push(['src/App.tsx', scenePreviewApp(part)]);
      if (!/^[a-z]/.test(part.name)) {
        problems.push(
          `${part.dir}/: a scene exports a component named after its folder ` +
            `(${pascalName(part.name)}), which can't start with a digit, so ` +
            'rename it or give it a preview/ of its own'
        );
      }
    } else if (ownLayer.files.length === 0) {
      problems.push(
        `${part.dir}/ has no preview/, so it has no project of its own; add ` +
          'a preview/App.tsx that shows it'
      );
    }
    ownPackages = { at: `${part.dir}/${BLOCK_MANIFEST}`, ...part.preview };
  } else {
    label = `${TEMPLATES_DIR}/${target}`;
    wanted = requiresOf(manifest);
    if (wanted.includes(PAGE_VIEWER)) {
      problems.push(
        `${label}/${MANIFEST} names the page viewer in \`blocks\`, which ` +
          "every template's project holds already; drop it from the list"
      );
    } else if (
      shared.parts.has(PAGE_VIEWER) ||
      shared.broken.has(PAGE_VIEWER)
    ) {
      wanted.push(PAGE_VIEWER);
    }
    const own = [];
    for (const { path, source } of shared.own.get(target) ?? []) {
      if (path === MANIFEST) continue;
      const guide = agentGuideProblem(`${label}/`, path);
      if (guide) {
        problems.push(guide);
        continue;
      }
      if (path.startsWith(TEMPLATE_TESTS)) continue;
      if (path === PACKAGE_FILE) {
        problems.push(
          `${label}/${PACKAGE_FILE}: a template's package.json is written ` +
            `from ${BASE_DIR}/${BASE_PACKAGE}, its parts' manifests and its ` +
            `own, so move its packages into ${MANIFEST}'s \`dependencies\` ` +
            'and `devDependencies`, and delete it'
        );
        continue;
      }
      const into = Object.values(PART_KINDS).find(kind =>
        path.startsWith(`${kind.into}/`)
      );
      if (into) {
        problems.push(
          `${label}/${path}: ${into.into}/ is written from ${into.dir}/, so ` +
            `name the ${into.field.slice(0, -1)} in ${MANIFEST}'s ` +
            `\`${into.field}\` and delete the template's copy`
        );
        continue;
      }
      own.push({ path, source });
    }
    ownLayer = { at: `${label}/`, own: true, files: own };
    ownPackages = {
      at: `${label}/${MANIFEST}`,
      dependencies: mapOf(manifest?.dependencies),
      devDependencies: mapOf(manifest?.devDependencies),
      overrides: mapOf(manifest?.overrides),
    };
  }
  const closure = partClosure(
    wanted,
    shared.parts,
    shared.broken,
    asPart ? `${label}/${BLOCK_MANIFEST}` : `${label}/${MANIFEST}`
  );
  problems.push(...closure.problems);
  const parts = closure.ids.map(id => shared.parts.get(id));
  layers.push(...parts.map(partLayer), ownLayer);
  if (closure.ids.includes(PAGE_VIEWER)) {
    const demo = parts.some(part => part.demoApi === true);
    // The viewer's scheme switch sets the color-scheme block's store, so it
    // shows where the template, or the part a project is the preview of,
    // keeps its scheme there itself. One that sets its scheme another way,
    // with a switch of its own, would fall out of step with it.
    const schemeSwitch = ownDesign(
      asPart ? shared.parts.get(target) : manifest,
      shared.parts
    ).has(COLOR_SCHEME);
    generated.push([
      PAGE_VIEWER_INFO,
      asPart
        ? pageViewerInfo(null, undefined, {
            title: shared.parts.get(target).title,
            demo,
            schemeSwitch,
          })
        : pageViewerInfo(target, manifest, { demo, schemeSwitch }),
    ]);
  }

  const files = new Map();
  for (const layer of layers) {
    for (const file of layer.files) {
      const prior = files.get(file.path);
      if (!prior) {
        files.set(file.path, { ...file, layer });
      } else if (
        prior.layer.replaceable &&
        (layer.mayReplace || (layer.own && file.path === PROJECT_GUIDE))
      ) {
        files.set(file.path, { ...file, layer });
      } else if (prior.layer.at === `${BASE_DIR}/` && !layer.mayReplace) {
        problems.push(
          `${file.source}: every template takes ${file.path} from ` +
            `${prior.source}, so delete the template's copy`
        );
      } else {
        problems.push(
          `${prior.source} and ${file.source} both land at ${file.path} in ` +
            `the project of ${label}; a project takes each file from one ` +
            'place, so keep one'
        );
      }
    }
  }
  // A base that has files but no package.json it can use writes no
  // project, so a run that writes one keeps its last copy. A checkout with
  // no base at all, such as a test's, composes projects without one, which
  // the project check names.
  if (!shared.base.pkg && shared.base.problems.length) {
    problems.push(...shared.base.problems);
  }
  const written = [];
  let pkg;
  if (shared.base.pkg) {
    const name = asPart ? `${asPart.kind}-${asPart.name}` : target;
    const merged = mergePackage(shared.base.pkg, name, [
      ...parts.map(partPackages),
      ownPackages,
    ]);
    problems.push(...merged.problems);
    pkg = merged.pkg;
    written.push([PACKAGE_FILE, `${JSON.stringify(pkg, null, 2)}\n`]);
    written.push(...generated);
    if (pkg.overrides) {
      written.push([PNPM_WORKSPACE, pnpmWorkspace(pkg.overrides)]);
    }
  }
  // A template's guide and its record of images are written, from its own
  // or the base's and from its scenes'; no part's project has either.
  const guide = files.get(PROJECT_GUIDE);
  files.delete(PROJECT_GUIDE);
  if (!asPart && guide) {
    const made = projectGuide(root, guide.source, {
      manifest,
      parts,
      paths: [...files.keys()],
    });
    problems.push(...made.problems);
    written.push([GUIDE_FILE, made.text]);
  }
  if (!asPart) {
    const record = sceneRecord(root, target, files.get(PROVENANCE), parts);
    problems.push(...record.problems);
    if (record.text !== undefined) {
      files.delete(PROVENANCE);
      written.push([PROVENANCE, record.text]);
    }
  }
  for (const [path] of written) {
    if (!files.has(path)) continue;
    problems.push(
      `${files.get(path).source}: ${path} is written for each project, so ` +
        'delete this one'
    );
    files.delete(path);
  }
  // Two paths that differ only in case are one file on a disk that ignores
  // case, as macOS's and Windows' do by default, so one would overwrite the
  // other there.
  const byCase = new Map();
  const named = ({ path, source }) =>
    `${path} (${source ? `from ${source}` : 'which the reader writes'})`;
  for (const file of [
    ...files.values(),
    ...written.map(([path]) => ({ path })),
  ]) {
    const key = file.path.toLowerCase();
    const other = byCase.get(key);
    if (!other) {
      byCase.set(key, file);
      continue;
    }
    problems.push(
      `In the project of ${label}, ${named(other)} and ${named(file)} ` +
        'differ only in case, so on a disk that ignores case, as macOS and ' +
        'Windows do by default, one overwrites the other; rename one'
    );
  }
  // A path can't be a file and a folder at once in the project, nor on a
  // disk that ignores case, where `src/Card` is the folder of `src/card/a`.
  const lower = new Map(
    [...files.values()].map(file => [file.path.toLowerCase(), file])
  );
  for (const [path, file] of files) {
    const parts = path.split('/');
    for (let i = 1; i < parts.length; i++) {
      const above = lower.get(parts.slice(0, i).join('/').toLowerCase());
      if (above) {
        const cased = path.startsWith(`${above.path}/`)
          ? ''
          : ' on a disk that ignores case, as macOS and Windows do by default';
        problems.push(
          `${above.source} is a file at ${above.path}, and ${file.source} ` +
            `puts ${path} inside it${cased} in the project of ${label}; ` +
            'rename one'
        );
      }
    }
  }
  return {
    files: [
      ...[...files.values()].map(({ path, source }) => ({ path, source })),
      ...written.map(([path, content]) => ({
        path,
        content: Buffer.from(content),
      })),
    ].sort((a, b) => byCodePoint(a.path, b.path)),
    pkg,
    parts: closure.ids,
    problems: [...new Set(problems)],
  };
}

/**
 * Every template folder, read: its tracked files, its manifest as parsed
 * (undefined when it has none that parses) and its problems, with the
 * taxonomy's own problems and those of values no template may leave out.
 */
function scan(root, tracked) {
  const { taxonomy, problems } = readTaxonomy(root, { tracked });
  const schema = readSchema(root, MANIFEST_SCHEMA, tracked).schema;
  const index = taxonomy ? taxonomyIndex(taxonomy) : null;
  const shared = readShared(root, tracked);
  problems.push(...shared.problems, ...styleProblems(root, tracked));
  const entries = [];
  for (const slug of shared.templates.slugs) {
    const at = `${TEMPLATES_DIR}/${slug}`;
    const own = shared.own.get(slug).map(file => file.path);
    if (!SLUG.test(slug)) {
      problems.push(
        `${at}/ is not a template's name: a folder's name is its slug, ` +
          'lowercase words joined by hyphens, so rename it (a folder whose ' +
          'name starts with `_` holds what templates share)'
      );
      continue;
    }
    const entry = { slug, files: own, manifest: undefined, problems: [] };
    entries.push(entry);
    const taken = PART_SLUG_PREFIXES.find(prefix => slug.startsWith(prefix));
    if (taken) {
      entry.problems.push(
        `${at}/ starts with "${taken}", which a part's own project goes by ` +
          '(partSlug in scripts/lib/templates.mjs), so rename it'
      );
      continue;
    }
    const file = `${at}/${MANIFEST}`;
    if (!own.includes(MANIFEST)) {
      entry.problems.push(
        `${at}/ has no ${MANIFEST} that git tracks; write one (templates/` +
          `CLAUDE.md says how), check it against ${MANIFEST_SCHEMA}, and ` +
          '`git add` it'
      );
      continue;
    }
    const read = readJson(root, file, tracked);
    if (read.problem) {
      entry.problems.push(read.problem);
      continue;
    }
    entry.manifest = read.value;
    if (!schema || !index) continue;
    const shape = checkValue(read.value, schema).map(p => `${file}: ${p}`);
    entry.problems.push(...shape);
    if (shape.length) continue;
    entry.problems.push(...valueProblems(file, read.value, index));
    entry.problems.push(...bannedProblems(file, read.value));
    entry.project = composeProject(root, slug, shared, read.value);
    entry.problems.push(...entry.project.problems);
    if (entry.problems.length === 0) {
      entry.record = recordOf(slug, read.value, entry.project, index);
    }
  }

  // A kind or industry a template carries has a landing page, which opens
  // with the value's intro. A template whose values the taxonomy cannot
  // show keeps no record, so no tool uses it until the taxonomy is fixed.
  if (index) {
    // Each passing template with its record, read before any is blocked.
    const withRecords = entries
      .filter(entry => entry.record)
      .map(entry => ({ entry, record: entry.record }));
    const block = (entry, problem) => {
      entry.record = undefined;
      return problem;
    };
    for (const [axis, field, values] of [
      ['kinds', 'kind', index.kinds],
      ['industries', 'industries', index.industries],
    ]) {
      const carried = new Map();
      for (const { entry, record } of withRecords) {
        for (const value of [record[field]].flat()) {
          for (const id of new Set([value.split('/')[0], value])) {
            carried.set(id, [...(carried.get(id) ?? []), entry]);
          }
        }
      }
      for (const [id, carriers] of carried) {
        if (nonEmpty(values.get(id)?.intro)) continue;
        const dirs = carriers.map(entry => `${TEMPLATES_DIR}/${entry.slug}`);
        problems.push(
          `${TAXONOMY}: ${axis} "${id}" has no \`intro\`, and ` +
            `${dirs.join(', ')} ${dirs.length > 1 ? 'carry' : 'carries'} it, ` +
            'so its landing page needs the paragraph it opens with; write ' +
            'one (templates/CLAUDE.md says what it covers)'
        );
        for (const entry of carriers) block(entry);
      }
    }
    for (const { entry, record } of withRecords) {
      for (const [facet, values] of Object.entries(record.facets)) {
        for (const value of values) {
          if (!index.facets.get(facet)?.values.has(value)) {
            problems.push(
              block(
                entry,
                `${TAXONOMY}: facet "${facet}" has no value "${value}", ` +
                  `which ${TEMPLATES_DIR}/${entry.slug} has; add it`
              )
            );
          }
        }
      }
    }
  }
  const collections = readCollections(root, {
    tracked,
    slugs: entries.map(entry => entry.slug),
  });
  problems.push(...collections.problems);
  return {
    taxonomy,
    problems,
    entries,
    shared,
    collections: collections.collections,
  };
}

/**
 * The taxonomy, every template and the collections, read and checked:
 * `{ taxonomy, templates, collections, problems, shared }`. `templates` holds
 * the record of each template whose manifest passed, by slug, and
 * `collections` each collection as templates/collections.json gives it;
 * `problems` names the file and the fix for everything that did not pass.
 * `shared` is what readShared read, for projectFiles to reuse across
 * templates. Pass `tracked` to reuse a listing already made.
 *
 * A template whose kind, industry or facet values the taxonomy cannot show
 * (a missing intro, a missing generated value) has no record either, and the
 * problem names it.
 *
 * A record is the manifest's fields, with the optional ones filled in
 * (`industries`, `accessibility`, `tags` empty, `featured` and `flagship`
 * false, `skips` empty), plus `slug`, `dir` (`templates/<slug>`) and
 * `facets`: every facet's values, by facet id, as arrays. The typed facets
 * come from the manifest, and `pages` and `stack` are worked out here; the
 * other generated facets come from their own modules (GENERATED_FACETS).
 */
export function readTemplates(root, { tracked = trackedTemplates(root) } = {}) {
  const { taxonomy, problems, entries, collections, shared } = scan(
    root,
    tracked
  );
  return {
    taxonomy,
    templates: entries.map(entry => entry.record).filter(Boolean),
    collections,
    problems: [...problems, ...entries.flatMap(entry => entry.problems)],
    shared,
  };
}

/**
 * The files of the standalone project `target` is, as composeProject plans
 * them: `{ path, source }` or `{ path, content }` each, sorted by path.
 * `target` is a template's slug, or a part's name (`block:hero`) for the
 * project its preview runs in. Throws a TemplateError naming every problem
 * that keeps the project from being written, or a target with nothing
 * tracked. Pass `shared` (readShared) to reuse it across targets.
 */
function projectPlan(
  root,
  target,
  tracked,
  shared = readShared(root, tracked)
) {
  let manifest;
  if (!parsePartId(target)) {
    if (!shared.own.has(target)) {
      throw new TemplateError([
        `${TEMPLATES_DIR}/${target}/ holds no file git tracks, so it is no template`,
      ]);
    }
    // A folder with no manifest uses no part and adds no package, which the
    // checks name; one that can't be read can't say which it uses.
    const file = `${TEMPLATES_DIR}/${target}/${MANIFEST}`;
    if (tracked.includes(file)) {
      const read = readJson(root, file, tracked);
      if (read.problem) throw new TemplateError([read.problem]);
      manifest = read.value;
    }
  }
  const project = composeProject(root, target, shared, manifest);
  if (project.problems.length) throw new TemplateError(project.problems);
  return project.files;
}

/** The paths of a standalone project, as projectFiles gives them. */
export function listTemplateFiles(
  root,
  target,
  { tracked = trackedTemplates(root), shared } = {}
) {
  return projectPlan(root, target, tracked, shared).map(file => file.path);
}

/**
 * A standalone project in memory: `{ path, content, mode }` for each file,
 * `content` a Buffer and `mode` 0o755 for a file executable on disk, which a
 * checkout takes from git, else 0o644. `target` is a template's slug, or a
 * part's name (`block:hero`) for the project its preview runs in, as
 * projectPlan takes it. Throws a TemplateError naming every file that is not
 * a regular file on disk, and every problem the plan has.
 */
export async function projectFiles(
  root,
  target,
  { tracked = trackedTemplates(root), shared } = {}
) {
  const plan = projectPlan(root, target, tracked, shared);
  const problems = [];
  const files = [];
  for (const { path, source, content } of plan) {
    if (content) {
      files.push({ path, content, mode: 0o644 });
      continue;
    }
    const full = join(root, source);
    const info = await lstat(full).catch(() => null);
    if (!info) problems.push(`${source} is tracked but missing on disk`);
    else if (info.isSymbolicLink()) {
      problems.push(`${source} is a symbolic link; commit a regular file`);
    } else if (!info.isFile()) {
      problems.push(`${source} is tracked but not a regular file`);
    } else {
      files.push({
        path,
        content: await readFile(full),
        mode: info.mode & 0o100 ? 0o755 : 0o644,
      });
    }
  }
  if (problems.length) throw new TemplateError(problems);
  return files;
}

/**
 * Writes a standalone project into `outDir`, which must be new or empty so
 * nothing else ends up in it, and returns the paths it wrote. For a
 * template's slug, this is the copy a visitor gets, and what builds,
 * screenshots and demos start from; for a part's name (`block:hero`), the
 * project its preview runs in.
 */
export async function materializeTemplate(
  root,
  target,
  outDir,
  { tracked = trackedTemplates(root), shared } = {}
) {
  const files = await projectFiles(root, target, { tracked, shared });
  const existing = await readdir(outDir).catch(err => {
    if (err?.code === 'ENOENT') return [];
    throw err;
  });
  if (existing.length) {
    throw new TemplateError([
      `${outDir} is not empty; give a new or empty directory`,
    ]);
  }
  for (const { path, content, mode } of files) {
    const file = join(outDir, ...path.split('/'));
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, content);
    // chmod rather than writeFile's mode, which the umask would trim.
    await chmod(file, mode);
  }
  return files.map(file => file.path);
}

/**
 * Whether a template's own code starts the page viewer: a source file of its
 * own, `own` as readShared lists them, makes the call (PAGE_VIEWER_CALL).
 */
function startsPageViewer(root, own) {
  return own.some(
    ({ path, source }) =>
      /^src\/.+\.[cm]?[jt]sx?$/.test(path) &&
      (textOf(root, source) ?? '').includes(PAGE_VIEWER_CALL)
  );
}

/** The screenshots under `docs/static/img/templates/`, by file name. */
function screenshots(root) {
  const dir = join(root, 'docs', 'static', 'img', 'templates');
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter(name => !name.startsWith('.'));
}

/** What a part's own project needs: a template's files but its credit. */
export const PART_PROJECT_FILES = REQUIRED_FILES.filter(
  file => !['LICENSE', 'README.md', 'public/'].includes(file)
);

/**
 * Every problem with the templates in the checkout at `root`: what
 * readTemplates finds, each folder's own files (folderProblems), a template
 * whose code never starts the page viewer, the project each template ships
 * and the one each part's preview runs in (projectProblems), and each
 * template's screenshot for the docs page, with any screenshot that belongs
 * to no template.
 */
export function checkTemplates(
  root,
  { tracked = trackedTemplates(root) } = {}
) {
  const { problems, entries, shared } = scan(root, tracked);
  const { version } = JSON.parse(
    readFileSync(join(root, 'bulma-ui', 'package.json'), 'utf8')
  );
  const all = [...problems];
  const shots = screenshots(root);
  const viewer =
    shared.parts.has(PAGE_VIEWER) || shared.broken.has(PAGE_VIEWER);
  for (const entry of entries) {
    const at = `${TEMPLATES_DIR}/${entry.slug}`;
    all.push(...entry.problems);
    all.push(...folderProblems(root, entry.slug, entry.manifest, entry.files));
    if (viewer && !startsPageViewer(root, shared.own.get(entry.slug) ?? [])) {
      all.push(
        `${at}/src/ never starts the page viewer, which every template ` +
          `ships: add the line ${partDir(PAGE_VIEWER)}/${PROJECT_GUIDE} ` +
          'gives to src/main.tsx, once the app has started'
      );
    }
    if (entry.project) {
      all.push(...projectProblems(root, at, entry.project, version));
    }
    if (!shots.includes(`${entry.slug}.jpg`)) {
      all.push(
        `${at} has no docs/static/img/templates/${entry.slug}.jpg; run ` +
          '`pnpm --filter @allxsmith/bestax-docs screenshot:template ' +
          `${entry.slug}\``
      );
    }
  }
  for (const shot of shots) {
    if (!entries.some(entry => shot === `${entry.slug}.jpg`)) {
      all.push(`docs/static/img/templates/${shot} belongs to no template`);
    }
  }
  for (const part of shared.parts.values()) {
    if (!part.files.some(file => file.startsWith('preview/'))) continue;
    const project = composeProject(root, part.id, shared);
    all.push(
      ...project.problems,
      ...projectProblems(root, part.dir, project, version, PART_PROJECT_FILES)
    );
  }
  return [...new Set(all)];
}

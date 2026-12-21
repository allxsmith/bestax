/**
 * Writes the whole allxsmith/bestax-templates repository into a directory.
 *
 *   node scripts/gen-templates-repo.mjs <empty or new directory>
 *
 * bestax-templates is where StackBlitz opens the ported Bulma templates from
 * (templates/CLAUDE.md). It is a repository of its own because StackBlitz's
 * GitHub import clones the whole repository it names, and on the monorepo
 * that took minutes for each new commit. Every file in it comes from this
 * script, and .github/workflows/templates-publish.yml replaces its tree with
 * this output on each change. Nobody edits it by hand, so a fix goes here or
 * in templates/.
 *
 * Everything it knows about a template comes from scripts/lib/templates.mjs,
 * the one reader of templates/, so the mirror, the docs gallery and the
 * checks never disagree about what a template is or holds.
 *
 * The tree:
 *
 * - `<slug>/...`: each template as the standalone project a visitor gets
 *   (`projectFiles`), with each file's executable bit. The files at the top
 *   of templates/ (its guide, lint config, taxonomy and schemas) serve the
 *   monorepo and stay out, as do each template's manifest and its tests.
 *   Each file must
 *   be a regular file git tracks, so a local install or build left in a
 *   template's folder publishes nothing.
 * - `README.md`, written here: what the repository is, and each template's
 *   credit and StackBlitz link, from its manifest (`readTemplates`, which
 *   refuses a manifest that breaks its schema or names a value the taxonomy
 *   lacks) and the reader's `stackblitzUrl`, the link the Templates page
 *   uses.
 * - `LICENSE` and `NOTICE`, the monorepo's, copied.
 *
 * What it reuses rather than copies: the tracked listing and the refusal
 * that names what to do (`trackedRepoPaths`, `failureText`)
 * from scripts/lib/skills.mjs, through the same gate gen-skills-repo.mjs
 * reads its inputs with, here always requiring a checkout, since the tree is
 * defined as what git tracks. The tree helpers (`writeTree`, `scanTree`,
 * `planMismatch`, `fileMode`, `nameProblem`, `TreeError`) come from
 * gen-skills-repo.mjs, and file-derived values in messages go through
 * consumer-sbom-meta.mjs's `forLog`.
 *
 * No version: nothing installs a release of this repository, so a publish
 * is its tree at a monorepo commit and nothing more.
 *
 * Pure apart from readSources, generate and main. It imports node: builtins
 * and local modules only, so the workflow's generate job runs it with the
 * runner's Node and no install.
 */
import { lstat, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forLog } from './consumer-sbom-meta.mjs';
import {
  SOURCE_REPOSITORY,
  TreeError,
  fileMode,
  nameProblem,
  planMismatch,
  scanTree,
  writeTree,
} from './gen-skills-repo.mjs';
import { isMainModule } from './lib/main-module.mjs';
import { byCodePoint, failureText, trackedRepoPaths } from './lib/skills.mjs';
import {
  TEMPLATES_DIR,
  TemplateError,
  featuredFirst,
  projectFiles,
  readTemplates,
  stackblitzUrl,
} from './lib/templates.mjs';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Repo-root files copied into the tree under the same name. */
export const COPIED = ['LICENSE', 'NOTICE'];

/** Every file the tree is built from outside templates/. */
export const INPUT_FILES = [...COPIED];

export const AWESOME = 'https://github.com/aldi/awesome-bulma-templates';
export const SITE_PAGE = 'https://bestax.io/templates';

/**
 * Everything a publish depends on: templates/, INPUT_FILES, every local
 * module the generator runs, and the workflow. This is the push paths filter
 * in .github/workflows/templates-publish.yml. The test sibling holds the list
 * to the generator's imports, and the two to each other once the workflow
 * exists. It takes all of templates/, wider than what ships, which costs at
 * most a run that publishes nothing: a run publishes only when the tree it
 * writes differs from the published one.
 */
export const PUBLISH_PATHS = [
  'templates/**',
  ...INPUT_FILES,
  'scripts/gen-templates-repo.mjs',
  'scripts/gen-skills-repo.mjs',
  'scripts/lib/templates.mjs',
  'scripts/lib/json-schema-check.mjs',
  'scripts/lib/skills.mjs',
  'scripts/lib/api-page.mjs',
  'scripts/lib/fetch-retry.mjs',
  'scripts/lib/main-module.mjs',
  'scripts/lib/version-regression.mjs',
  'scripts/lib/pack-time-protocols.mjs',
  'scripts/consumer-sbom-meta.mjs',
  'scripts/mcp-registry-publish.mjs',
  'scripts/npm-install-retry.mjs',
  'docs/scripts/generated-markers-lib.mjs',
  'docs/src/theme/CodeBlock/sandbox/projects.mjs',
  '.github/workflows/templates-publish.yml',
];

/** A repository URL as link text: owner/name on GitHub, the URL elsewhere. */
export function repoLabel(url) {
  return url.replace(/^https:\/\/github\.com\//, '').replace(/\/$/, '');
}

/** An author as Markdown: a link when the manifest gives one. */
const authorLink = ({ name, url }) => (url ? `[${name}](${url})` : name);

/** A template's credit line, from its manifest's `origin`. */
export function creditLine({ origin }) {
  if (origin.type === 'ported') {
    return (
      `- Ported from [${repoLabel(origin.source)}](${origin.source}) by ` +
      `${authorLink(origin.author)}, at commit ` +
      `\`${origin.sourceSha.slice(0, 7)}\``
    );
  }
  return `- By ${authorLink(origin.author)}`;
}

/** A template's license line: a port's license is its upstream's. */
export function licenseLine({ slug, license, origin }) {
  const whose = origin.type === 'ported' ? ", the upstream's," : '';
  return `- License: ${license}${whose} in [LICENSE](${slug}/LICENSE)`;
}

/** The README, from the templates' records in the gallery's order. */
export function renderReadme(templates) {
  const listed = templates.length
    ? templates.flatMap(t => [
        `### ${t.title}`,
        '',
        t.description,
        '',
        `- [Open in StackBlitz](${stackblitzUrl(t.slug)})`,
        creditLine(t),
        licenseLine(t),
        '',
      ])
    : [
        'None yet. Each one lands in allxsmith/bestax first, and this ' +
          'repository follows.',
        '',
      ];
  return [
    '# bestax templates',
    '',
    `Free Bulma templates from aldi's [awesome-bulma-templates](${AWESOME}), ` +
      'rebuilt with [bestax](https://bestax.io), the React component library ' +
      'for Bulma. Each folder is a complete Vite, React and TypeScript ' +
      'project that runs on its own and credits the template it was ported ' +
      'from.',
    '',
    `Browse them with screenshots and filters at [bestax.io/templates](${SITE_PAGE}).`,
    '',
    '## Templates',
    '',
    ...listed,
    '## Run one',
    '',
    'Each folder is its own project:',
    '',
    '```bash',
    'cd <folder>',
    'npm install',
    'npm run dev',
    '```',
    '',
    '## License',
    '',
    'Each template is under the license named with it above. A ported ' +
      "template's is its upstream's, and its LICENSE keeps the upstream " +
      "author's notice followed by the notice for the bestax port. This " +
      "repository's own LICENSE covers the rest, and NOTICE credits the " +
      'projects these build on.',
    '',
    '## Where this comes from',
    '',
    `This repository is generated from [\`templates/\`](${SOURCE_REPOSITORY}/tree/main/templates) ` +
      `in [allxsmith/bestax](${SOURCE_REPOSITORY}) and replaced on each ` +
      'change there, so it is never edited by hand. Open issues and pull ' +
      'requests in allxsmith/bestax.',
    '',
  ].join('\n');
}

/** A tree of `{ content, mode }` by path, sorted the way git lists it. */
export function buildTree({ readme, copied, templateFiles }) {
  const tree = new Map([
    ['README.md', { content: Buffer.from(readme), mode: 0o644 }],
  ]);
  for (const { path, content, mode } of [...copied, ...templateFiles]) {
    tree.set(path, { content, mode });
  }
  return new Map([...tree].sort(([a], [b]) => byCodePoint(a, b)));
}

/**
 * Everything wrong with a tree: a missing root file, a name Windows or
 * macOS refuses (nameProblem), a `.git` part in any case, a symbolic link,
 * or two paths that differ only by case. `entries` are `{ path, symlink }`,
 * as scanTree returns them. Every path in a message goes through forLog.
 */
export function treeProblems(entries) {
  const problems = [];
  const paths = new Set(entries.map(e => e.path));
  for (const file of ['README.md', ...COPIED]) {
    if (!paths.has(file)) problems.push(`${file}: missing.`);
  }
  const seen = new Map();
  for (const { path, symlink } of entries) {
    const at = forLog(path);
    if (symlink) problems.push(`${at}: is a symbolic link.`);
    const segments = path.split('/');
    if (segments.some(s => s.toLowerCase() === '.git')) {
      problems.push(`${at}: has a .git part.`);
    }
    for (const segment of segments) {
      const problem = nameProblem(segment);
      if (problem) problems.push(`${at}: ${problem}.`);
    }
    for (let i = 1; i <= segments.length; i++) {
      const prefix = segments.slice(0, i).join('/');
      const first = seen.get(prefix.toLowerCase());
      if (first === undefined) seen.set(prefix.toLowerCase(), prefix);
      else if (first !== prefix) {
        problems.push(
          `${forLog(prefix)}: differs from ${forLog(first)} only by case.`
        );
      }
    }
  }
  return [...new Set(problems)];
}

/** A tree entry for the file at `full`, refusing anything but a file. */
async function fileEntry(path, full, problems) {
  const info = await lstat(full).catch(() => null);
  if (!info) {
    problems.push(`${forLog(path)}: is tracked but missing on disk.`);
    return null;
  }
  if (info.isSymbolicLink()) {
    problems.push(
      `${forLog(path)}: is a symbolic link. Commit a regular file.`
    );
    return null;
  }
  if (!info.isFile()) {
    problems.push(`${forLog(path)}: is not a regular file.`);
    return null;
  }
  return { path, content: await readFile(full), mode: fileMode(info.mode) };
}

/**
 * Every input, read from `repo`, which must be a git checkout: the listing
 * of what git tracks under templates/ is what the tree holds. Throws a
 * TreeError naming every problem, from the inputs and from the reader.
 */
export async function readSources(repo = REPO) {
  const tracked = trackedRepoPaths(repo, [TEMPLATES_DIR, ...INPUT_FILES], {
    requireCheckout: true,
  });
  const problems = [];
  for (const file of INPUT_FILES) {
    if (!tracked.includes(file)) {
      problems.push(`${file}: is not tracked by git. \`git add\` it.`);
    }
  }
  const copied = [];
  for (const file of COPIED) {
    const entry = await fileEntry(file, join(repo, file), problems);
    if (entry) copied.push(entry);
  }
  const listing = tracked.filter(file => file.startsWith(`${TEMPLATES_DIR}/`));
  const read = readTemplates(repo, { tracked: listing });
  // The reader's messages quote what the files hold, so each goes through
  // forLog, as every file-derived value here does.
  problems.push(...read.problems.map(forLog));
  const templateFiles = [];
  for (const { slug } of read.templates) {
    try {
      for (const file of await projectFiles(repo, slug, {
        tracked: listing,
        shared: read.shared,
      })) {
        templateFiles.push({ ...file, path: `${slug}/${file.path}` });
      }
    } catch (err) {
      if (!(err instanceof TemplateError)) throw err;
      problems.push(...err.problems.map(forLog));
    }
  }
  if (problems.length) {
    if (read.problems.length) {
      problems.push(
        'Run `pnpm test:scripts`, whose templates test names the fix.'
      );
    }
    throw new TreeError(problems);
  }
  return {
    readme: renderReadme(featuredFirst(read.templates)),
    copied,
    templateFiles,
  };
}

/**
 * Reads, checks, writes and checks again. Returns the sorted file list, or
 * throws a TreeError listing every problem.
 */
export async function generate(outDir, repo = REPO) {
  const tree = buildTree(await readSources(repo));
  const before = treeProblems(
    [...tree.keys()].map(path => ({ path, symlink: false }))
  );
  if (before.length) throw new TreeError(before);
  await writeTree(outDir, tree);
  const written = await scanTree(outDir);
  const after = [...treeProblems(written), ...planMismatch(tree, written)];
  if (after.length) throw new TreeError(after);
  return [...tree.keys()];
}

/** The command line: `<output directory>`. `repo` is for tests. */
export async function main(
  argv = process.argv.slice(2),
  io = process,
  { repo = REPO } = {}
) {
  if (argv.length !== 1 || argv[0].startsWith('-')) {
    io.stderr.write(
      'usage: node scripts/gen-templates-repo.mjs <output directory>\n'
    );
    return 2;
  }
  const outDir = resolve(argv[0]);
  try {
    const files = await generate(outDir, repo);
    io.stdout.write(`Wrote the bestax-templates tree to ${outDir}:\n`);
    for (const file of files) io.stdout.write(`  ${file}\n`);
    return 0;
  } catch (err) {
    // A TreeError's problems are escaped where they are made. Anything else
    // goes through forLog, since it can quote a path.
    const problems =
      err instanceof TreeError ? err.problems : [forLog(failureText(err))];
    io.stderr.write(
      'gen-templates-repo: the bestax-templates tree failed its checks:\n'
    );
    for (const problem of problems) io.stderr.write(`  ${problem}\n`);
    return 1;
  }
}

if (isMainModule(import.meta.url)) {
  process.exitCode = await main();
}

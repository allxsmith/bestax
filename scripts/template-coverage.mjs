#!/usr/bin/env node
/**
 * How much of bestax the template gallery shows (#2706, from #2700's first
 * rule for templates and its decision 8).
 *
 *   node scripts/template-coverage.mjs          print the report
 *   node scripts/template-coverage.mjs --write  add what the gallery now uses
 *                                               to the baseline
 *
 * The report gives, for each template and for the gallery as a whole, the
 * components of `@allxsmith/bestax-bulma` it uses out of all of them, with
 * the components no template uses yet. What a template uses comes from
 * scripts/lib/template-imports.mjs, whose header says what counts. The docs
 * can build the same report with `coverageReport`.
 *
 * The check is the test sibling's run over the repo, in `pnpm test:scripts`.
 * It holds the gallery to its baseline, `scripts/template-coverage.json`, the
 * components it has used, and fails when:
 *
 * - the gallery as a whole stops using a component the baseline lists. `pnpm
 *   gen` never takes one out, so dropping one from the gallery on purpose is
 *   a hand edit of that file, with the reason in the PR;
 * - the gallery uses a component the baseline doesn't list yet, as the
 *   repo's other generated files fail when they are stale: `pnpm gen` adds
 *   it. Without this, a component taken up in one PR and dropped in a later
 *   one would never reach the baseline, and nothing would notice the drop;
 * - a template its manifest marks a flagship uses less of the library than
 *   FLAGSHIP_TARGET;
 * - a manifest gives a reason for leaving out something that is no
 *   component of the library, or a component the template uses, so a reason
 *   can't outlive its component;
 * - a Uses rule names a component or category no API page has.
 *
 * An ordinary template is never held to a share of the library, so one that
 * has no use for a component is never blocked for leaving it out. A
 * manifest's `skips` maps a component to the reason the template leaves it
 * out, which the report shows beside it.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { isMainModule } from './lib/main-module.mjs';
import { byCodePoint } from './lib/skills.mjs';
import {
  SOURCE_FILE,
  USES,
  readComponentIndex,
  scanSources,
  templateUsage,
  usesRuleProblems,
} from './lib/template-imports.mjs';
import { templatePaths, trackedTemplates } from './lib/templates.mjs';
import { LIBRARY } from './lib/api-packages.mjs';

const REPO = join(import.meta.dirname, '..');

/** The components the gallery has used, which it must keep using. */
export const BASELINE = join(REPO, 'scripts', 'template-coverage.json');

/** The share of the library a flagship template uses at least, in percent. */
export const FLAGSHIP_TARGET = 90;

const percent = (used, total) => (total ? Math.floor((100 * used) / total) : 0);

/**
 * The source files of the project a visitor gets for a template, as
 * `[path, source]` pairs, from `files`, the template's entries in a
 * templatePaths listing. Until the reader writes that project (#2702), they
 * are the files git tracks in the template's folder.
 */
export function templateSources(root, files) {
  return files
    .filter(file => SOURCE_FILE.test(file.path))
    .map(file => [
      file.path.slice(file.path.indexOf('/') + 1),
      readFileSync(join(root, file.source), 'utf8'),
    ]);
}

/**
 * Every template in the checkout at `root`, as `{ slug, manifest, sources }`.
 * A manifest's `flagship` and `skips` are what the check reads, and each
 * manifest is empty until the templates have them (#2702).
 */
export function galleryTemplates(root = REPO) {
  const { slugs, files } = templatePaths(trackedTemplates(root));
  const filesOf = Map.groupBy(files, file => file.path.split('/')[0]);
  return slugs.map(slug => ({
    slug,
    manifest: {},
    sources: templateSources(root, filesOf.get(slug)),
  }));
}

/**
 * The report's data for `templates` (galleryTemplates), against `index`
 * (readComponentIndex):
 *
 * - `library`: every component of the library, which each share is of;
 * - `templates`: each template's slug, whether it is a flagship, its usage
 *   (templateUsage), how many of the library's components it uses, that as
 *   a whole percent, and its skips;
 * - `gallery`: every component any template uses, from any package, how
 *   many of the library's that is, the percent, and the library's
 *   components no template uses.
 */
export function coverageReport(templates, index, rules = USES) {
  const library = index.pages
    .filter(page => page.kind === 'component' && page.package === LIBRARY.name)
    .map(page => page.name)
    .sort(byCodePoint);
  const inLibrary = new Set(library);
  const used = new Set();
  const rows = templates.map(({ slug, manifest = {}, sources }) => {
    const usage = templateUsage(scanSources(sources), index, rules);
    for (const name of usage.components) used.add(name);
    const count = usage.components.filter(name => inLibrary.has(name)).length;
    return {
      slug,
      flagship: manifest.flagship === true,
      usage,
      used: count,
      percent: percent(count, library.length),
      skips: manifest.skips ?? {},
    };
  });
  const components = [...used].sort(byCodePoint);
  const count = components.filter(name => inLibrary.has(name)).length;
  return {
    library,
    templates: rows,
    gallery: {
      components,
      used: count,
      percent: percent(count, library.length),
      unused: library.filter(name => !used.has(name)),
    },
  };
}

/**
 * Every problem the check fails on (see the header), from a `report`
 * (coverageReport), the `baseline`'s component names, and the `index`.
 */
export function coverageProblems(report, baseline, index, rules = USES) {
  const at = relative(REPO, BASELINE);
  const components = new Set(
    index.pages.filter(page => page.kind === 'component').map(p => p.name)
  );
  const used = new Set(report.gallery.components);
  const listed = new Set(baseline);
  const library = new Set(report.library);
  const problems = [];
  for (const name of report.gallery.components) {
    if (!listed.has(name)) {
      problems.push(
        `the gallery uses ${name}, which ${at} does not list yet; run ` +
          '`pnpm gen:template-coverage` and commit what it writes'
      );
    }
  }
  for (const name of baseline) {
    if (!components.has(name)) {
      problems.push(
        `${at} lists ${name}, which no API page documents as a component ` +
          'now; take it out of that file'
      );
    } else if (!used.has(name)) {
      problems.push(
        `no template uses ${name} now, and the gallery did (${at}); use it ` +
          'in a template again, or, to drop it on purpose, take it out of ' +
          'that file and say why in the PR'
      );
    }
  }
  const total = report.library.length;
  for (const row of report.templates) {
    const manifest = `templates/${row.slug}/template.json`;
    if (row.flagship && row.used * 100 < FLAGSHIP_TARGET * total) {
      problems.push(
        `templates/${row.slug} is a flagship and uses ${row.used} of the ` +
          `library's ${total} components (${row.percent}%), under the ` +
          `${FLAGSHIP_TARGET}% a flagship aims for; ` +
          '`node scripts/template-coverage.mjs` lists the ones it leaves out'
      );
    }
    for (const [name, reason] of Object.entries(row.skips)) {
      if (!library.has(name)) {
        problems.push(
          `${manifest} gives a reason for leaving out ${name}, which is no ` +
            `component of ${LIBRARY.name}; name one as its API page is titled`
        );
      } else if (row.usage.components.includes(name)) {
        problems.push(
          `${manifest} gives a reason for leaving out ${name}, which the ` +
            'template uses; drop the reason'
        );
      }
      if (typeof reason !== 'string' || reason.trim() === '') {
        problems.push(
          `${manifest} leaves out ${name} with no reason; say why in a ` +
            'sentence'
        );
      }
    }
  }
  return [...problems, ...usesRuleProblems(rules, index)];
}

/** The baseline with every component the gallery uses now added, sorted. */
export function raiseBaseline(baseline, report) {
  return [...new Set([...baseline, ...report.gallery.components])].sort(
    byCodePoint
  );
}

/** The baseline at `path`: a JSON array of component names. */
export function readBaseline(path = BASELINE) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

/** The baseline as it is written, one name to a line. */
export const baselineText = names => `${JSON.stringify(names, null, 2)}\n`;

const list = names => (names.length ? names.join(', ') : 'none');

/** The report as Markdown. */
export function renderReport(report) {
  const total = report.library.length;
  const lines = [
    '# Template coverage',
    '',
    `The gallery uses ${report.gallery.used} of the ${total} components in ` +
      `\`${LIBRARY.name}\` (${report.gallery.percent}%).`,
    '',
    '| Template | Components | Share | Uses |',
    '| --- | --- | --- | --- |',
    ...report.templates.map(
      row =>
        `| ${row.slug}${row.flagship ? ' (flagship)' : ''} | ${row.used} | ` +
        `${row.percent}% | ${list(row.usage.uses)} |`
    ),
    '',
    '## Components no template uses',
    '',
    list(report.gallery.unused),
  ];
  for (const row of report.templates) {
    const skipped = Object.entries(row.skips).map(
      ([name, reason]) => `${name} (${reason})`
    );
    lines.push(
      '',
      `## ${row.slug}`,
      '',
      `- Components: ${list(row.usage.components)}`,
      `- Helpers: ${list(row.usage.helpers)}`,
      `- Left out on purpose: ${list(skipped)}`
    );
  }
  return `${lines.join('\n')}\n`;
}

export function main(argv = process.argv.slice(2), options = {}) {
  const {
    root = REPO,
    baseline = BASELINE,
    index = readComponentIndex(),
    out = process.stdout,
  } = options;
  const report = coverageReport(galleryTemplates(root), index);
  if (!argv.includes('--write')) {
    out.write(renderReport(report));
    return report;
  }
  const names = raiseBaseline(readBaseline(baseline), report);
  writeFileSync(baseline, baselineText(names));
  out.write(
    `Wrote ${relative(REPO, baseline)} (${names.length} components the ` +
      'gallery uses)\n'
  );
  return report;
}

if (isMainModule(import.meta.url)) main();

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
 * the components no template uses yet, and each template's custom pieces
 * (customOf in template-imports.mjs), so each can be reviewed for whether a
 * bestax component would do. What a template uses comes from
 * scripts/lib/template-imports.mjs, whose header says what counts. The docs
 * can build the same report with galleryUsage and coverageReport.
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
 * - a template whose manifest sets `flagship` uses less of the library than
 *   FLAGSHIP_TARGET;
 * - a manifest's `skips` gives a reason for leaving out something that is no
 *   component of the library, or a component the template uses, so a reason
 *   can't outlive its component;
 * - EXCEPTIONS, the components no template is expected to use, names one a
 *   template does use, or something that is no component of the library, or
 *   gives no reason;
 * - a Uses rule in templates/taxonomy.json would never match
 *   (usesRuleProblems);
 * - the reader cannot read every template, since the share of the ones it
 *   can read would mislead; scripts/templates.test.mjs names what to fix,
 *   and the script refuses to print a report or write the baseline until
 *   then.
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
  CUSTOM_CATEGORIES,
  controlLabel,
  readComponentIndex,
  templateUsage,
  usesRuleProblems,
  usesRules,
} from './lib/template-imports.mjs';
import {
  TemplateError,
  readTemplates,
  trackedTemplates,
} from './lib/templates.mjs';
import { LIBRARY } from './lib/api-packages.mjs';

const REPO = join(import.meta.dirname, '..');

/** The components the gallery has used, which it must keep using. */
export const BASELINE = join(REPO, 'scripts', 'template-coverage.json');

/**
 * The components no template is expected to use, each with the reason. For
 * one that belongs on no page a template would have, never for one that is
 * waiting for its template: the report lists those as unused.
 */
export const EXCEPTIONS = {
  Portal:
    "It is for building an overlay of your own. The templates' overlays are " +
    "the library's, such as Modal and Popover, which portal through their " +
    'own props.',
};

/** The share of the library a flagship template uses at least, in percent. */
export const FLAGSHIP_TARGET = 90;

const percent = (used, total) => (total ? Math.floor((100 * used) / total) : 0);

/** What a report run, or the check, says when the reader has problems. */
export const UNREAD =
  'the template reader reports problems, so the coverage of the templates ' +
  'it could read would mislead; scripts/templates.test.mjs names each one ' +
  'to fix';

/**
 * What each template in the checkout at `root` uses, read through the
 * reader: `{ rules, templates, problems }`, with `rules` the Uses facet's
 * (usesRules), `templates` each template as `{ slug, flagship, skips, usage
 * }` (usage from templateUsage), and `problems` what kept the reader from
 * reading every template, in which case `templates` is empty.
 */
export async function galleryUsage(root = REPO, { index } = {}) {
  const tracked = trackedTemplates(root);
  const { taxonomy, templates, problems, shared } = readTemplates(root, {
    tracked,
  });
  const rules = usesRules(taxonomy);
  if (problems.length) return { rules, templates: [], problems };
  const options = {
    tracked,
    taxonomy,
    index: index ?? readComponentIndex(),
    shared,
  };
  const rows = [];
  for (const { slug, flagship, skips } of templates) {
    try {
      const usage = await templateUsage(root, slug, options);
      rows.push({ slug, flagship, skips, usage });
    } catch (err) {
      if (!(err instanceof TemplateError)) throw err;
      problems.push(...err.problems);
    }
  }
  return { rules, templates: problems.length ? [] : rows, problems };
}

/**
 * The report's data for `templates` (galleryUsage's), against `index`
 * (readComponentIndex):
 *
 * - `library`: every component of the library, which each share is of;
 * - `templates`: each template's slug, whether it is a flagship, its usage,
 *   its skips, how many of the library's components it uses, and that as a
 *   whole percent;
 * - `gallery`: every component any template uses, from any package, how
 *   many of the library's that is, the percent, and the library's
 *   components no template uses.
 */
export function coverageReport(templates, index) {
  const library = index.pages
    .filter(page => page.kind === 'component' && page.package === LIBRARY.name)
    .map(page => page.name)
    .sort(byCodePoint);
  const inLibrary = new Set(library);
  const used = new Set();
  const rows = templates.map(({ slug, flagship, skips, usage }) => {
    const names = usage.components.map(component => component.name);
    for (const name of names) used.add(name);
    const count = names.filter(name => inLibrary.has(name)).length;
    return {
      slug,
      flagship,
      skips,
      usage,
      used: count,
      percent: percent(count, library.length),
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
 * (coverageReport), the `baseline`'s component names, the `index`, the Uses
 * facet's `rules`, and the `exceptions`, shaped as EXCEPTIONS is.
 */
export function coverageProblems(
  report,
  baseline,
  index,
  rules,
  exceptions = {}
) {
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
  for (const [name, reason] of Object.entries(exceptions)) {
    const listing = `EXCEPTIONS in scripts/template-coverage.mjs lists ${name}`;
    if (!library.has(name)) {
      problems.push(
        `${listing}, which is no component of ${LIBRARY.name}; name one as ` +
          'its API page is titled'
      );
    } else if (used.has(name)) {
      problems.push(`${listing}, which a template uses; take it out`);
    }
    if (typeof reason !== 'string' || reason.trim() === '') {
      problems.push(`${listing} with no reason; say why in a sentence`);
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
    const names = row.usage.components.map(component => component.name);
    for (const [name, reason] of Object.entries(row.skips)) {
      if (!library.has(name)) {
        problems.push(
          `${manifest} gives a reason for leaving out ${name}, which is no ` +
            `component of ${LIBRARY.name}; name one as its API page is titled`
        );
      } else if (names.includes(name)) {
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

/**
 * Every problem with the gallery in the checkout at `root` against the
 * baseline at `baseline`: the reader's, summed up in one line, or else
 * coverageProblems'.
 */
export async function checkCoverage(
  root = REPO,
  {
    baseline = BASELINE,
    index = readComponentIndex(),
    exceptions = EXCEPTIONS,
  } = {}
) {
  const gallery = await galleryUsage(root, { index });
  if (gallery.problems.length) return [UNREAD];
  return coverageProblems(
    coverageReport(gallery.templates, index),
    readBaseline(baseline),
    index,
    gallery.rules,
    exceptions
  );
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

/** One category of a template's custom pieces (customOf), as the report lists it. */
function customLine(key, pieces) {
  if (key === 'styles') {
    return list(
      pieces.map(
        ({ path, rules }) => `${path} (${rules} rule${rules === 1 ? '' : 's'})`
      )
    );
  }
  if (key === 'controls') {
    return list(
      pieces.map(
        ({ element, count, files }) =>
          `${controlLabel(element)} (${count}, in ${files.join(', ')})`
      )
    );
  }
  return list(pieces);
}

/**
 * The report as Markdown, with the `exceptions` no template uses apart from
 * the components still waiting for a template.
 */
export function renderReport(report, exceptions = EXCEPTIONS) {
  const { unused } = report.gallery;
  const excepted = unused.filter(name => Object.hasOwn(exceptions, name));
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
    list(unused.filter(name => !excepted.includes(name))),
    '',
    '## Components no template is expected to use',
    '',
    list(excepted.map(name => `${name} (${exceptions[name]})`)),
  ];
  for (const row of report.templates) {
    const skipped = Object.entries(row.skips).map(
      ([name, reason]) => `${name} (${reason})`
    );
    lines.push(
      '',
      `## ${row.slug}`,
      '',
      `- Components: ${list(row.usage.components.map(c => c.name))}`,
      `- Helpers: ${list(row.usage.helpers.map(h => h.name))}`,
      `- Left out on purpose: ${list(skipped)}`,
      '- Custom pieces:',
      ...CUSTOM_CATEGORIES.map(
        ({ key, label }) =>
          `  - ${label}: ${customLine(key, row.usage.custom[key])}`
      )
    );
  }
  return `${lines.join('\n')}\n`;
}

export async function main(argv = process.argv.slice(2), options = {}) {
  const {
    root = REPO,
    baseline = BASELINE,
    index = readComponentIndex(),
    out = process.stdout,
  } = options;
  const gallery = await galleryUsage(root, { index });
  if (gallery.problems.length) {
    throw new Error(`${UNREAD}:\n  ${gallery.problems.join('\n  ')}`);
  }
  const report = coverageReport(gallery.templates, index);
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

// A failure rejects the top-level await, which Node reports and exits 1 on.
if (isMainModule(import.meta.url)) await main();

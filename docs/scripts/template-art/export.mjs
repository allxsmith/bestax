#!/usr/bin/env node
/**
 * Export a template's raster images from their SVG sources.
 *
 * A page or a device sometimes needs an image as pixels: a link preview, a
 * home-screen icon. A template keeps the SVG source of each in its design/
 * folder and ships the PNG rendered from it, whose entry in
 * image-provenance.json names that source in `exportOf`, with the source's
 * hash and the scale it was rendered at. scripts/lib/template-images.mjs
 * holds each export to its source, so a source changed since its export
 * fails until the PNG is exported again, here.
 *
 * It renders in headless Chromium, which the docs package already runs
 * through Playwright: the source opens at the size its root <svg> declares,
 * with `scale` device pixels to each of its pixels, and what it leaves
 * transparent stays transparent. Chromium's PNG bytes differ from one
 * machine to the next, so an export is written again only when its source
 * changed, its PNG is gone or isn't the one recorded, or with --force.
 *
 * Usage:
 *   pnpm --filter @allxsmith/bestax-docs export:template-art <slug> [--force]
 *   pnpm --filter @allxsmith/bestax-docs export:template-art <slug> \
 *     design/<name>.svg public/<name>.png [--scale <n>]
 *
 * The first renders again each export the template's record names that is
 * out of date, and writes every export's entry again from its source's. The
 * second adds an export, or changes the one at that path. Either way, the
 * source's own entry is written first, by hand, since the export's entry
 * takes its maker, what it depicts and its license from the source's.
 * --scale is 1 unless given. If Chromium is missing, install it once:
 *   pnpm --filter @allxsmith/bestax-docs exec playwright install chromium
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  RECORD,
  entryFieldProblems,
  pngSize,
  sha256,
  svgSize,
} from '../../../scripts/lib/template-images.mjs';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

const USAGE =
  'usage: export.mjs <slug> [--force], or export.mjs <slug> ' +
  'design/<name>.svg public/<name>.png [--scale <n>]';

/** The command line, read: `{ slug, source, out, scale, force }`. */
export function parseArgs(argv) {
  const words = [];
  let scale;
  let force = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--force') force = true;
    else if (argv[i] === '--scale') scale = Number(argv[(i += 1)]);
    else if (argv[i].startsWith('-')) throw new Error(USAGE);
    else words.push(argv[i]);
  }
  const [slug, source, out, ...extra] = words;
  const adding = source !== undefined;
  if (
    !slug ||
    extra.length > 0 ||
    (adding && out === undefined) ||
    (!adding && scale !== undefined) ||
    (adding && force)
  ) {
    throw new Error(USAGE);
  }
  return adding
    ? { slug, source, out, scale: scale ?? 1, force }
    : { slug, force };
}

/** How an export was made, for its entry's `method`. */
export const exportMethod = (source, scale) =>
  `Rendered to PNG from ${source} at ${scale}x in headless Chromium by ` +
  "docs/scripts/template-art/export.mjs. The source's entry says how it was " +
  'drawn, and nothing else was an input.';

/**
 * The entry an export of `source` (its entry, `drawn`) to `out` at `scale`
 * takes, its PNG's hash `hash`. It keeps `prev`'s date while the PNG is the
 * one `prev` records, and its `replaces`.
 */
export function exportEntry({ out, source, scale, drawn, prev, hash, today }) {
  const entry = {
    path: out,
    sha256: hash,
    origin: 'original',
    made: prev?.sha256 === hash && prev.made ? prev.made : today,
    madeBy: drawn.madeBy,
    method: exportMethod(source, scale),
    depicts: drawn.depicts,
    license: drawn.license,
  };
  if (prev?.replaces) entry.replaces = prev.replaces;
  entry.exportOf = { path: source, sha256: drawn.sha256, scale };
  return entry;
}

/** Whether `path` names a file inside `folder`, from there. */
const inside = (folder, path) =>
  typeof path === 'string' &&
  resolve(folder, path).startsWith(`${resolve(folder)}${sep}`);

/** The hash of the file `path` names in `folder`, or null for none. */
const hashOf = (folder, path) =>
  inside(folder, path) && existsSync(join(folder, path))
    ? sha256(readFileSync(join(folder, path)))
    : null;

/**
 * The exports `options` asks of the template in `folder`, whose record is
 * `record`: `{ out, source, scale, prev, render }` for each, `prev` the
 * entry it has now, if any, and `render` whether its PNG is rendered again.
 * With a source, the one export it names. Without, every export the record
 * names, each rendered again when it's out of date, or with `force`.
 */
export function planExports(folder, record, options) {
  if (options.source !== undefined) {
    const { out, source, scale } = options;
    const prev = record.images.find(entry => entry?.path === out);
    return [{ out, source, scale, prev, render: true }];
  }
  return record.images
    .filter(entry => typeof entry?.exportOf === 'object' && entry.exportOf)
    .map(entry => ({
      out: entry.path,
      source: entry.exportOf.path,
      scale: entry.exportOf.scale,
      prev: entry,
      render:
        options.force ||
        hashOf(folder, entry.path) !== entry.sha256 ||
        hashOf(folder, entry.exportOf.path) !== entry.exportOf.sha256,
    }));
}

/**
 * Write the exports `options` (parseArgs's) asks of a template, and their
 * entries, each written again from its source's: the PNGs written.
 * `render(file, size, scale)` gives an SVG file's PNG at `size`, its
 * declared `{ width, height }`, times `scale`. Nothing is written until
 * every export has rendered, so one that fails leaves the folder as it was.
 */
export async function exportTemplate(
  options,
  { root = REPO, render, today = new Date().toISOString().slice(0, 10) }
) {
  const folder = join(root, 'templates', options.slug);
  const recordPath = join(folder, RECORD);
  if (!existsSync(recordPath)) {
    throw new Error(
      `templates/${options.slug} has no ${RECORD}; draw the source and ` +
        'record it first'
    );
  }
  const before = readFileSync(recordPath, 'utf8');
  const record = JSON.parse(before);
  const done = [];
  for (const job of planExports(folder, record, options)) {
    const at = `templates/${options.slug}/${RECORD}, "${job.out}"`;
    if (!inside(folder, job.out) || !inside(folder, job.source)) {
      throw new Error(
        `${at}: an export and its source are files in templates/` +
          `${options.slug}, each named by its path from there`
      );
    }
    const file = join(folder, job.source);
    const drawn = record.images.find(entry => entry?.path === job.source);
    if (!drawn || !existsSync(file)) {
      throw new Error(
        `${at}: its source ${job.source} needs to be in the folder with an ` +
          `entry in ${RECORD}; draw it and record it first`
      );
    }
    const bytes = readFileSync(file);
    const size = svgSize(bytes.toString('utf8'));
    if (!size) {
      throw new Error(
        `${job.source} declares no width and height in whole pixels on its ` +
          'root <svg>, which its export is sized from'
      );
    }
    // The export takes its fields from the source's entry, so that entry
    // has to describe the source as it is.
    if (drawn.sha256 !== sha256(bytes)) {
      throw new Error(
        `${at}: its source ${job.source} has changed since its entry was ` +
          'written; write that entry anew first, since the export takes its ' +
          'maker, what it depicts and its license from it'
      );
    }
    const placeholder = exportEntry({
      ...job,
      drawn,
      hash: '0'.repeat(64),
      today,
    });
    const problems = entryFieldProblems(at, placeholder);
    if (problems.length) throw new Error(problems.join('\n'));
    // An export that is up to date keeps its PNG, and its entry is written
    // again from its source's.
    let png = null;
    if (job.render) {
      png = await render(file, size, job.scale);
      const got = pngSize(png);
      const want = {
        width: size.width * job.scale,
        height: size.height * job.scale,
      };
      if (got?.width !== want.width || got?.height !== want.height) {
        throw new Error(
          `${at}: the render is ${got ? `${got.width}x${got.height}` : 'no PNG'}, ` +
            `not ${want.width}x${want.height}`
        );
      }
    }
    const hash = png ? sha256(png) : job.prev.sha256;
    done.push({ job, png, entry: exportEntry({ ...job, drawn, hash, today }) });
  }
  const written = [];
  for (const { job, png, entry } of done) {
    if (png) {
      mkdirSync(dirname(join(folder, job.out)), { recursive: true });
      writeFileSync(join(folder, job.out), png);
      written.push(job.out);
    }
    const index = record.images.indexOf(job.prev);
    if (index === -1) record.images.push(entry);
    else record.images[index] = entry;
  }
  const after = `${JSON.stringify(record, null, 2)}\n`;
  if (after !== before) writeFileSync(recordPath, after);
  return written;
}

/**
 * A renderer for exportTemplate on headless Chromium, which launches on its
 * first render: `{ render, close }`.
 */
export function chromiumRenderer() {
  let browser;
  return {
    async render(file, size, scale) {
      if (!browser) {
        const { chromium } = await import('playwright');
        browser = await chromium.launch();
      }
      const page = await browser.newPage({
        viewport: size,
        deviceScaleFactor: scale,
      });
      try {
        await page.goto(pathToFileURL(file).href);
        return await page.screenshot({ omitBackground: true });
      } finally {
        await page.close();
      }
    },
    close: () => browser?.close(),
  };
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
  const chromium = chromiumRenderer();
  try {
    const written = await exportTemplate(options, { render: chromium.render });
    console.log(
      `${options.slug}: ${written.length ? written.join(', ') : 'every export is up to date'}`
    );
  } catch (err) {
    console.error(err.message);
    if (/Executable doesn't exist|browserType\.launch/.test(err.message)) {
      console.error(
        'Install Chromium once with:\n' +
          '  pnpm --filter @allxsmith/bestax-docs exec playwright install chromium'
      );
    }
    process.exitCode = 1;
  } finally {
    await chromium.close();
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}

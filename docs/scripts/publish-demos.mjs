/**
 * Builds the live demos for their permanent host, templates.bestax.io, where
 * each is a folder (scripts/lib/demo-host.mjs says how the host is laid out,
 * and holds every decision here that a test can reach without a build).
 *
 *   node docs/scripts/publish-demos.mjs --out <dir> [--all] [--live <url>]
 *
 *   --out <dir>    a new or empty folder, for what deploy-demos.mjs deploys:
 *                  a folder for each Worker to deploy, holding every demo of
 *                  its own, demos.json, and the live index it started from.
 *                  It stays empty when no demo changed.
 *   --all          build every demo, for the newest release each template's
 *                  ranges admit. Without it, a run builds the ones whose
 *                  template, or whose publishing code, isn't what the live
 *                  index records, and copies the rest of their Workers' from
 *                  the live host.
 *   --live <url>   the host to read, for a test; HOST without it.
 *
 * It holds no credential and deploys nothing, since it installs and runs the
 * templates' dependencies. A host with no index yet, or no DNS record, has
 * every demo built. One that's there and can't be read stops the run, since
 * the index is what says which addresses were published.
 *
 * A demo that doesn't build keeps its live copy. With none to keep, its
 * Worker isn't deployed, the other Workers still are, and the run fails.
 */
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  DEPLOY_MARK,
  HOST,
  LIVE_INDEX_FILE,
  PUBLISH_CODE,
  copyDemo,
  demoFiles,
  demoHash,
  emptyIndex,
  hostSource,
  movedProblems,
  prefixOf,
  publishPlan,
  readIndex,
  waitsFor,
} from '../../scripts/lib/demo-host.mjs';
import { DEMO_INDEX_FILE } from '../../scripts/lib/template-demos.mjs';
import {
  materializeTemplate,
  projectFiles,
  readTemplates,
  trackedTemplates,
} from '../../scripts/lib/templates.mjs';
import { Failure, buildInFolder, filesIn, run } from './template-build.mjs';

const REPO = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

/** The library, in a template's project once it's installed. */
const LIBRARY = 'node_modules/@allxsmith/bestax-bulma/package.json';

/** How many demos build at once, on a runner with four cores. */
const BUILDS = 3;

/** How many files are read from the live host at once. */
const READS = 24;

/** Runs `work` on each of `items`, `limit` at a time. */
async function each(items, limit, work) {
  const left = [...items];
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (left.length) await work(left.shift());
    })
  );
}

/** `work`, run no more than `limit` times at once. */
function limited(limit, work) {
  let running = 0;
  const waiting = [];
  return async (...args) => {
    if (running >= limit) await new Promise(go => waiting.push(go));
    running++;
    try {
      return await work(...args);
    } finally {
      running--;
      waiting.shift()?.();
    }
  };
}

/** The bytes at `url`, or null for anything but a 200. */
const read = limited(READS, async url => {
  for (let attempt = 1; ; attempt++) {
    try {
      const answer = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      const body = Buffer.from(await answer.arrayBuffer());
      if (answer.status === 200) return body;
      if (answer.status < 500) return null;
    } catch {
      // No answer, or part of one: the host is down, slow or not there yet.
    }
    if (attempt === 3) return null;
    await new Promise(go => setTimeout(go, attempt * 1000));
  }
});

/** A template's demo, built: its files, and the library's release in it. */
async function buildDemo(record) {
  const work = mkdtempSync(join(tmpdir(), `demo-${record.slug}-`));
  try {
    const project = join(work, 'project');
    mkdirSync(project);
    await materializeTemplate(REPO, record.slug, project);
    await run('npm', ['install', '--no-audit', '--no-fund'], project);
    const { version: bestax } = JSON.parse(
      readFileSync(join(project, LIBRARY), 'utf8')
    );
    const out = join(work, 'out');
    await buildInFolder(project, record.slug, out, { shared: true });
    return { files: demoFiles(filesIn(out), record), bestax };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/**
 * The index at `host`, or null when it has none: no DNS record for it, or a
 * 404. Anything else that isn't an index stops the run.
 */
async function liveIndex(host) {
  const url = `${host}${DEMO_INDEX_FILE}`;
  let why;
  for (let attempt = 1; attempt <= 3; attempt++) {
    if (attempt > 1) await new Promise(go => setTimeout(go, attempt * 2000));
    try {
      const answer = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (answer.status === 404) return null;
      const index = answer.ok ? readIndex(await answer.text()) : null;
      if (index) return index;
      why = `answered ${answer.status} with no demo index`;
    } catch (err) {
      why = err.cause?.code ?? err.message;
      if (why === 'ENOTFOUND' || why === 'ENODATA') return null;
    }
  }
  throw new Failure(
    `${url}: ${why}. The run stops rather than publish without knowing ` +
      'which addresses are already up; run it again once the host answers.'
  );
}

function options() {
  const { values } = parseArgs({
    options: {
      out: { type: 'string' },
      all: { type: 'boolean', default: false },
      live: { type: 'string', default: HOST },
    },
  });
  if (!values.out) throw new Failure('give --out, the folder to write');
  const out = resolve(values.out);
  if (existsSync(out) && readdirSync(out).length) {
    throw new Failure(`${out} holds something; give a new or empty folder`);
  }
  return { ...values, out };
}

async function main() {
  const { out, all, live: host } = options();
  mkdirSync(out, { recursive: true });
  const tracked = trackedTemplates(REPO);
  const { templates, problems, shared } = readTemplates(REPO, { tracked });
  if (problems.length) throw new Failure(problems.join('\n'));
  const records = new Map(templates.map(record => [record.slug, record]));
  const moved = movedProblems([...records.keys()]);
  if (moved.length) throw new Failure(`MOVED: ${moved.join('; ')}`);

  const code = PUBLISH_CODE.map(path => readFileSync(join(REPO, path), 'utf8'));
  const sources = {};
  for (const [slug, record] of records) {
    const files = await projectFiles(REPO, slug, { tracked, shared });
    sources[slug] = hostSource(files, record, code);
  }
  const live = await liveIndex(host);
  if (!live) {
    console.log(`publish-demos: no index at ${host}, so every demo is built`);
  }
  const plan = publishPlan(sources, live, { all });
  if (plan.lost.length) {
    throw new Failure(
      `${plan.lost.join(', ')}: published at ${host} and no template now. ` +
        'Say in MOVED (scripts/lib/demo-host.mjs) which template took the ' +
        'address over, or null when it is gone for good.'
    );
  }

  const commit = execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: REPO,
    encoding: 'utf8',
  }).trim();
  const demos = new Map();
  const failed = [];
  const up = slug => Object.hasOwn(live?.templates ?? {}, slug);
  const copy = async slug => {
    if (!up(slug)) return false;
    const entry = live.templates[slug];
    const files = await copyDemo(entry, path =>
      read(
        `${host}${slug}/${path.split('/').map(encodeURIComponent).join('/')}`
      )
    );
    if (files) demos.set(slug, { files, entry });
    return Boolean(files);
  };
  const build = async slug => {
    try {
      const { files, bestax } = await buildDemo(records.get(slug));
      const entry = {
        source: sources[slug],
        build: demoHash(files),
        commit,
        bestax,
      };
      demos.set(slug, { files, entry });
      console.log(`publish-demos: built ${slug}, ${files.length} files`);
    } catch (err) {
      failed.push(slug);
      console.error(
        `publish-demos: ${slug}: ${err instanceof Failure ? err.message : err.stack}`
      );
      if (await copy(slug)) {
        console.error(`publish-demos: ${slug} keeps its live demo`);
      }
    }
  };
  const changed = [];
  await each(plan.copy, 4, async slug => {
    if (await copy(slug)) return;
    changed.push(slug);
    console.log(
      `publish-demos: ${slug} isn't as the index has it, so it's built`
    );
  });
  await each([...plan.build, ...changed], BUILDS, build);

  const index = emptyIndex();
  index.templates = { ...live?.templates };
  const deployed = [];
  const ready = slug => demos.has(slug);
  const everySlug = [...records.keys()];
  for (const prefix of plan.prefixes) {
    const slugs = everySlug.filter(slug => prefixOf(slug) === prefix);
    const missing = waitsFor(prefix, slugs, { ready, up });
    if (missing.length) {
      console.error(
        `publish-demos: "${prefix}" isn't deployed, for want of ${missing.join(', ')}`
      );
      continue;
    }
    // One that's gone leaves the index with its Worker's deploy, and not
    // before, so a run that holds the Worker back leaves it for the next.
    for (const slug of Object.keys(index.templates)) {
      if (!records.has(slug) && prefixOf(slug) === prefix) {
        delete index.templates[slug];
      }
    }
    mkdirSync(join(out, prefix));
    writeFileSync(join(out, prefix, DEPLOY_MARK), '');
    for (const slug of slugs) {
      const { files, entry } = demos.get(slug);
      for (const { path, content } of files) {
        const file = join(out, prefix, slug, path);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, content);
      }
      index.templates[slug] = entry;
    }
    deployed.push(prefix);
  }
  if (deployed.length) {
    index.templates = Object.fromEntries(
      Object.entries(index.templates).sort(([a], [b]) => (a < b ? -1 : 1))
    );
    writeFileSync(
      join(out, DEMO_INDEX_FILE),
      `${JSON.stringify(index, null, 2)}\n`
    );
    if (live) writeFileSync(join(out, LIVE_INDEX_FILE), JSON.stringify(live));
  }
  console.log(
    deployed.length
      ? `publish-demos: ${plan.build.length + changed.length} built, ` +
          `${plan.copy.length - changed.length} copied, for the Workers ${deployed.join(', ')}`
      : 'publish-demos: nothing to deploy'
  );
  if (failed.length) {
    throw new Failure(`${failed.sort().join(', ')} failed; see above`);
  }
}

main().catch(err => {
  console.error(err instanceof Failure ? `publish-demos: ${err.message}` : err);
  process.exit(1);
});

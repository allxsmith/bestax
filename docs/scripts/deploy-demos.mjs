/**
 * Puts what publish-demos.mjs built on Cloudflare: a Worker of plain files
 * for each folder in `dir`, then the one with the index, so the index never
 * names a demo that isn't up. A Worker that fails doesn't stop the others:
 * the index says of its demos what the last one did, less their source, so
 * the next run deploys it again.
 * When the index's own Worker fails, run the workflow by hand, which builds
 * every demo, since the index then has none of this run's.
 *
 *   node docs/scripts/deploy-demos.mjs <dir> [--dry-run]
 *
 * The folder is checked before anything reads it (handedProblems in
 * scripts/lib/demo-host.mjs), since a template's dependencies ran where it
 * was written. Each Worker's name, routes and settings, and the files at its
 * top, are this checkout's, never the folder's.
 *
 * wrangler reads its credential from the environment, as
 * .github/workflows/demos-publish.yml sets it. `--dry-run` has it check each
 * Worker and deploy none, which needs none.
 */
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  lstatSync,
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
  LIVE_INDEX_FILE,
  emptyIndex,
  handedProblems,
  indexAfter,
  readIndex,
  topFiles,
  workerConfig,
  workerName,
} from '../../scripts/lib/demo-host.mjs';
import { DEMO_INDEX_FILE } from '../../scripts/lib/template-demos.mjs';

const REPO = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

const refuse = problems => {
  for (const problem of problems.slice(0, 20)) {
    console.error(`::error::deploy-demos: ${problem}`);
  }
  process.exit(1);
};

/**
 * Every file under `dir`. A link, or anything else that is no file, is
 * refused, and so is an empty folder: the check below reads files, and a
 * folder it never saw would be deployed as a Worker with no demos.
 */
const pathsIn = (dir, prefix = '') => {
  const names = readdirSync(join(dir, prefix));
  if (!names.length) refuse([`${JSON.stringify(prefix)} is an empty folder`]);
  return names.flatMap(name => {
    const path = prefix ? `${prefix}/${name}` : name;
    const info = lstatSync(join(dir, path));
    if (info.isDirectory()) return pathsIn(dir, path);
    if (!info.isFile()) refuse([`${JSON.stringify(path)} is not a file`]);
    return [path];
  });
};

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { 'dry-run': { type: 'boolean', default: false } },
});
if (positionals.length !== 1) refuse(['give the folder to deploy']);
const dir = resolve(positionals[0]);
const indexIn = name => readIndex(readFileSync(join(dir, name), 'utf8'));
const index = existsSync(join(dir, DEMO_INDEX_FILE))
  ? indexIn(DEMO_INDEX_FILE)
  : null;
const live = existsSync(join(dir, LIVE_INDEX_FILE))
  ? indexIn(LIVE_INDEX_FILE)
  : emptyIndex();
if (!live) refuse([`${LIVE_INDEX_FILE} is not a demo index`]);
const files = pathsIn(dir).map(path => ({
  path,
  content: readFileSync(join(dir, path)),
}));
const problems = handedProblems(files, index);
if (problems.length) refuse(problems);

const work = mkdtempSync(join(tmpdir(), 'deploy-demos-'));
const failed = [];
/** Deploys a prefix's Worker, or HOME for null, whose files `fill` puts in. */
const deploy = (prefix, fill) => {
  const files = join(work, workerName(prefix));
  mkdirSync(files);
  fill(files);
  for (const [name, text] of Object.entries(topFiles(prefix))) {
    writeFileSync(join(files, name), text);
  }
  const config = `${files}.json`;
  writeFileSync(config, JSON.stringify(workerConfig(prefix, files), null, 2));
  const args = ['exec', 'wrangler', 'deploy', '--config', config];
  if (values['dry-run']) args.push('--dry-run');
  const { status } = spawnSync('pnpm', args, { cwd: REPO, stdio: 'inherit' });
  if (status === 0) return;
  failed.push(prefix);
  console.error(`::error::deploy-demos: ${workerName(prefix)} wasn't deployed`);
};
try {
  const prefixes = readdirSync(dir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(({ name }) => name);
  for (const prefix of prefixes.sort()) {
    deploy(prefix, files =>
      cpSync(join(dir, prefix), files, {
        recursive: true,
        filter: from => from !== join(dir, prefix, DEPLOY_MARK),
      })
    );
  }
  const up = JSON.stringify(indexAfter(index, live, failed), null, 2);
  deploy(null, files => writeFileSync(join(files, DEMO_INDEX_FILE), `${up}\n`));
  if (failed.length) process.exitCode = 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}

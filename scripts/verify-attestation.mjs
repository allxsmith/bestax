#!/usr/bin/env node
/**
 * Assert that our published packages' provenance attestations say what they
 * are supposed to say (#526).
 *
 * The gap this closes: `verify-provenance` in supply-chain.yml proved an
 * attestation *existed* and was typed `https://slsa.dev/provenance/v1`, by
 * reading a single field off `npm view`. It never opened the attestation. A
 * valid, correctly-signed attestation naming a completely different source
 * repository satisfied that check and `npm audit signatures` both.
 *
 * That matters because SECURITY.md tells users provenance "links the tarball
 * to the exact commit and CI run that built it". The attestation does. Nothing
 * in CI checked the link pointed at us.
 *
 * What is deliberately NOT here: signature verification. This script answers a
 * different question — not "is this signed?" but "signed as *what*?".
 *
 * Be precise about what that leaves uncovered, because the easy version of this
 * sentence overstates it. `npm audit signatures` runs in the immediately-prior
 * step and verifies the bundles it fetched. This step makes its *own* request,
 * so the two are not cryptographically tied: a registry that equivocates —
 * serving a validly signed foreign attestation to the audit and an unsigned
 * matching statement here — would satisfy both. Closing that means verifying
 * this bundle's DSSE signature, which needs a Sigstore verifier this repository
 * does not vendor.
 *
 * What the pairing does buy is that an attacker must compromise the registry's
 * responses rather than merely publish a wrong attestation, and must do it
 * differently for two requests seconds apart. That is a real cost increase and
 * not a proof, which is the honest way to describe it.
 *
 * Design mirrors check-security-txt-expiry.mjs: plain node, zero npm deps,
 * pure helpers exported, main only runs when executed directly. No subprocess:
 * the installed version and the tarball digest both come from files the
 * install already wrote, which makes every assertion testable against a temp
 * directory.
 *
 * ## Which release (#719)
 *
 * Everything above checks the tarball that is in the tree, which on a
 * `release` run is not necessarily the one the release names: the install
 * resolves `latest`, `latest` can be stale for minutes after a publish, and
 * the previous version's attestation verifies perfectly well. That run goes
 * green having never opened the release's own attestation.
 *
 * `--event` and `--release` carry the triggering event and its release tag
 * into this script, so it can fail when the tree holds anything else. The
 * event decides whether a release is held, and the tag is read only once it
 * has: a release event whose tag is empty fails rather than reading as a run
 * no release asked about. `--print-spec` is the same decision made before the
 * pinned install, so the workflow can pin the released package and wait out
 * propagation rather than turn a lagged release red. `--await-attestation`
 * waits out the clock after that one, since the registry serves attestations
 * on a route of its own (see RELEASE_ATTESTATION_RETRY). The tag goes through
 * consumer-sbom-meta.mjs's parseReleaseTag rather than a second last-`@` split
 * here.
 *
 * ## Attaching what was verified (#2515)
 *
 * Scorecard's Signed-Releases check reads GitHub release assets, not npm, and
 * counts a `.intoto.jsonl` there as provenance. `--write-provenance <dir>`
 * writes the release's own provenance into `<dir>` for `attach-sbom` to
 * attach: the DSSE envelope of the SLSA attestation this run fetched and
 * checked, as one JSON line, in `<slug>-<version>.intoto.jsonl`. Only on a
 * release event, and only once the release's package checked out and the tree
 * is that release, so the file can never be one that failed. A sibling
 * package failing does not withhold it, since the release's own attestation
 * still checked out; the run exits 1 for the sibling all the same.
 *
 * Usage:
 *   node scripts/verify-attestation.mjs --dir <scratch-tree> --event <name> --release <tag> [--write-provenance <dir>] [<pkg>...]
 *   node scripts/verify-attestation.mjs --dir <scratch-tree> --event <name> --release <tag> --print-spec
 *   node scripts/verify-attestation.mjs --dir <scratch-tree> --event <name> --release <tag> --await-attestation
 *
 * `--event` is the triggering event's name, and an event NO_RELEASE_EVENTS
 * does not list is an error unless it is `release`. `--release` is that
 * event's release tag, empty on any other event. Both are required because
 * the absence of either would turn the release check off with nothing
 * reporting it.
 *
 * Exit codes: 0 every package's attestation checks out, or the spec was
 *               printed, or the release's attestation is served,
 *             1 at least one did not, the tree is not the release, the run's
 *               release cannot be decided, its attestation never arrived, or
 *               its verified provenance could not be written,
 *             2 bad usage or an unusable scratch tree — kept distinct so a
 *               typo'd flag is not reported as a provenance failure.
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { fetchWithRetry } from './lib/fetch-retry.mjs';
import {
  assertVersion,
  forLog,
  parseReleaseTag,
} from './consumer-sbom-meta.mjs';
import {
  DEFAULT_BUDGET_SECONDS,
  DEFAULT_SLEEP_SECONDS,
} from './npm-install-retry.mjs';

/**
 * Backoff for the assertion's own lookups, longer than the shared default.
 *
 * The shared 1s/3s was tuned for the pull-request URL gate. On a release run
 * the released version's attestation has already been waited for by the time
 * these lookups happen (RELEASE_ATTESTATION_RETRY), and every other lookup is
 * of `latest`, which is normally long settled. So this covers a blip rather
 * than propagation. The 5s/10s it keeps from the shell loop it replaced is
 * margin, not a measurement: that loop fetched whatever `latest` resolved to,
 * so it never met a fresh version either.
 */
export const ATTESTATION_BACKOFF_MS = [5000, 10000];

/**
 * How long a release run waits for the release's own attestation, through
 * `--await-attestation` (#719).
 *
 * The registry serves the attestations route separately from the packument,
 * so the released version resolving is no evidence its attestation can be
 * fetched yet. That route's lag on a fresh version has not been measured on
 * its own, because until the pin every lookup here asked for `latest`. So it
 * borrows the propagation budget npm-install-retry.mjs sets for the packument
 * (#716), imported rather than restated, and for the reason given there: a
 * generous budget costs time only on a release that was already broken.
 * The wait logs what it spent, which is how a budget of its own can be sized
 * later.
 *
 * Attempts and a fixed interval, because fetchWithRetry counts attempts. The
 * count is derived from the duration, so the duration is what is set; each
 * request's own timeout comes on top, so a route that never serves the
 * attestation is given at least the budget.
 *
 * Only the wait uses it, and only a release run waits. Every lookup the
 * assertion makes, on any run, keeps ATTESTATION_BACKOFF_MS.
 */
export const RELEASE_ATTESTATION_RETRY = Object.freeze({
  attempts: Math.floor(DEFAULT_BUDGET_SECONDS / DEFAULT_SLEEP_SECONDS) + 1,
  backoffMs: Object.freeze([DEFAULT_SLEEP_SECONDS * 1000]),
});

/**
 * The events that ask no release question: the run checks `latest` and the
 * tag is not read.
 *
 * Listed rather than inferred from "anything but `release`", so a trigger
 * added to the workflow later fails this job until it is classified here. A
 * release-shaped trigger read as "no release" would be the silent pass #719
 * closed, with the event standing in for the empty tag.
 */
export const NO_RELEASE_EVENTS = Object.freeze([
  'schedule',
  'workflow_dispatch',
]);

/** The SLSA predicate type npm publishes alongside its own publish attestation. */
export const SLSA_PREDICATE = 'https://slsa.dev/provenance/v1';

/**
 * What a legitimate build of ours looks like.
 *
 * `repositoryId` and `repositoryOwnerId` are the load-bearing pair. The
 * repository *URL* is a name, and names transfer: rename the repo, or let the
 * `allxsmith` handle lapse, and whoever takes that path can publish a validly
 * signed attestation naming this exact URL. The numeric IDs cannot be
 * reassigned, so they are what actually pins "us". Verified against the live
 * payload, which carries them in `internalParameters.github`.
 *
 * `builder` is the exact `github-hosted` value, not a prefix. npm emits either
 * `.../actions/runner/github-hosted` or `.../actions/runner/self-hosted`, and a
 * prefix match accepts both — which would let a build on an attacker-registered
 * self-hosted runner satisfy a check whose whole stated point is that it did
 * not happen on one.
 *
 * `ref` is pinned to main because that is the only branch semantic-release
 * publishes from. If that changes, this must change with it in the same PR,
 * which is the point of pinning rather than accepting any ref.
 *
 * Frozen so the assertion baseline cannot be mutated by anything that imports
 * this module.
 */
export const EXPECTED = Object.freeze({
  repository: 'https://github.com/allxsmith/bestax',
  repositoryId: '975765002',
  repositoryOwnerId: '49878611',
  workflowPath: '.github/workflows/ci.yml',
  ref: 'refs/heads/main',
  builder: 'https://github.com/actions/runner/github-hosted',
  invocationIdPrefix: 'https://github.com/allxsmith/bestax/actions/runs/',
  // The exact `resolvedDependencies[].uri` npm emits. Compared with `===`,
  // not `includes`: a substring test also selects
  // `git+https://github.com/allxsmith/bestax-evil@...`, whose 40-char digest
  // would then satisfy the source-commit assertion while no dependency
  // describes this repository at all. Near-collision covered by a test.
  sourceUri: 'git+https://github.com/allxsmith/bestax@refs/heads/main',
});

/** in-toto statement type the SLSA predicate is wrapped in. */
export const STATEMENT_TYPE = 'https://in-toto.io/Statement/v1';

export function attestationUrl(pkg, version) {
  return `https://registry.npmjs.org/-/npm/v1/attestations/${pkg}@${version}`;
}

/** The suffix Scorecard reads as provenance on a release asset (#2515). */
export const PROVENANCE_SUFFIX = '.intoto.jsonl';

/** The DSSE payload type of an in-toto statement, which npm's envelope carries. */
export const DSSE_PAYLOAD_TYPE = 'application/vnd.in-toto+json';

/**
 * A package name as it appears in a release asset's file name:
 * `@allxsmith/bestax-charts` becomes `allxsmith-bestax-charts`, the slug the
 * consumer SBOMs are named with (a test holds the consumer-sbom matrix to
 * this). The name is held to the roster before it gets here; the pattern still
 * refuses anything that could leave the output directory.
 */
export function packageSlug(pkg) {
  const slug = String(pkg ?? '')
    .replace(/^@/, '')
    .replaceAll('/', '-');
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(slug)) {
    throw new Error(`package name ${forLog(pkg)} does not make a file name`);
  }
  return slug;
}

/** `<slug>-<version>.intoto.jsonl`, the release asset `attach-sbom` uploads. */
export function provenanceFileName(pkg, version) {
  const v = assertVersion(version, `${forLog(pkg)} provenance version`);
  return `${packageSlug(pkg)}-${v}${PROVENANCE_SUFFIX}`;
}

/**
 * The envelope as the one JSON line the file holds. JSON.stringify escapes
 * every newline, so it cannot become two.
 *
 * Its shape is checked because nothing else here reads it: the verification
 * reads only the payload. A provenance asset with no signature in it would
 * claim more than it carries. The signature verifies only against the
 * certificate in the rest of npm's bundle, which this file does not hold, so
 * the file is what the registry attested and `npm audit signatures` is still
 * how a reader verifies it.
 */
export function provenanceLine(envelope) {
  if (envelope?.payloadType !== DSSE_PAYLOAD_TYPE) {
    throw new Error(
      `the envelope's payloadType is ${forLog(envelope?.payloadType)}, ` +
        `expected "${DSSE_PAYLOAD_TYPE}"`
    );
  }
  if (!Array.isArray(envelope.signatures) || envelope.signatures.length === 0) {
    throw new Error('the envelope carries no signatures');
  }
  return `${JSON.stringify(envelope)}\n`;
}

/** Write a release's verified envelope into `dir`; returns the file's path. */
export function writeProvenance(dir, release, envelope) {
  const line = provenanceLine(envelope);
  const file = path.join(
    dir,
    provenanceFileName(release.package, release.version)
  );
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, line);
  return file;
}

/**
 * Compare two package URLs without tripping over percent-encoding.
 *
 * The purl spec encodes the `@` that introduces an npm scope, so npm attests
 * `@allxsmith/bestax-bulma` as `pkg:npm/%40allxsmith/bestax-bulma@5.11.1`.
 * Building the expected string naively made the check fail on the one scoped
 * package we publish — caught by running this against the real registry, which
 * is exactly the false red it would otherwise have produced in CI.
 *
 * Decoding both sides rather than hard-coding the encoding means the check
 * keeps working whichever form the registry emits. A malformed escape decodes
 * to nothing and simply fails to match, which is the fail-closed direction.
 */
export function samePurl(a, b) {
  const decode = s => {
    try {
      return decodeURIComponent(String(s));
    } catch {
      return null;
    }
  };
  const left = decode(a);
  return left !== null && left === decode(b);
}

/**
 * Parse argv.
 *
 * An unrecognised `--flag` is a usage error rather than a package name. Left
 * permissive, `--dirs /tmp/x pkg` parses as three packages, `installedVersion`
 * throws ENOENT, and the run exits 1 reporting that provenance "does not check
 * out" for a package that never existed — a typo dressed up as a verification
 * failure, which is exactly the distinction the exit codes exist to draw.
 *
 * The package list is optional: with none given, the roster is read from the
 * scratch tree. See `packagesInTree`.
 */
export function parseArgs(argv) {
  const packages = [];
  let dir = null;
  let event = null;
  let release = null;
  let printSpec = false;
  let awaitAttestation = false;
  // Undefined until the flag is seen, so a flag given with no value is told
  // apart from no flag at all.
  let writeProvenance;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dir') {
      dir = argv[++i] ?? null;
    } else if (arg.startsWith('--dir=')) {
      dir = arg.slice('--dir='.length);
    } else if (arg === '--event') {
      event = argv[++i] ?? null;
    } else if (arg.startsWith('--event=')) {
      event = arg.slice('--event='.length);
    } else if (arg === '--release') {
      release = argv[++i] ?? null;
    } else if (arg.startsWith('--release=')) {
      release = arg.slice('--release='.length);
    } else if (arg === '--print-spec') {
      printSpec = true;
    } else if (arg === '--await-attestation') {
      awaitAttestation = true;
    } else if (arg === '--write-provenance') {
      writeProvenance = argv[++i] ?? '';
    } else if (arg.startsWith('--write-provenance=')) {
      writeProvenance = arg.slice('--write-provenance='.length);
    } else if (arg.startsWith('-')) {
      throw new Error(`unknown option "${arg}"`);
    } else {
      packages.push(arg);
    }
  }
  if (!dir) throw new Error('--dir <scratch-tree> is required');
  // A falsy test, unlike --release below: no event is named the empty string,
  // so an empty one is a broken invocation, not a run no release asked about.
  if (!event) throw new Error('--event <name> is required and not empty');
  // Present but possibly empty, so `=== null` rather than a falsy test.
  if (release === null) {
    throw new Error('--release <tag> is required (empty when no release)');
  }
  if (printSpec && awaitAttestation) {
    throw new Error(
      '--print-spec and --await-attestation run before and after the ' +
        'pinned install, so pass one'
    );
  }
  if (writeProvenance !== undefined && !writeProvenance) {
    throw new Error('--write-provenance <dir> needs a directory');
  }
  // Those modes return before anything is verified, so the flag would do
  // nothing there, with nothing saying so.
  if (writeProvenance && (printSpec || awaitAttestation)) {
    throw new Error(
      '--write-provenance writes what the assertion verified, so it does ' +
        'not go with --print-spec or --await-attestation'
    );
  }
  return {
    dir,
    packages,
    event,
    release,
    printSpec,
    awaitAttestation,
    writeProvenance: writeProvenance ?? null,
  };
}

/**
 * The package and version this run must hold the tree to, or null when no
 * release asked.
 *
 * The event decides and the tag is read only once it has, the way installSpec
 * in consumer-sbom-meta.mjs decides for the consumer-sbom legs. On a release
 * event, a tag that is empty or names nothing is an error rather than a
 * fallback to "no release": this run was asked about a release, and checking
 * whatever the tree happens to hold is the silent pass #719 exists to close.
 */
export function releaseUnderTest({ eventName, tagName } = {}) {
  if (eventName !== 'release') {
    if (NO_RELEASE_EVENTS.includes(eventName)) return null;
    throw new Error(
      `event ${forLog(eventName)} is neither a release nor one of ` +
        `${NO_RELEASE_EVENTS.join(', ')}, so whether it holds a release is ` +
        `unknown. Classify it in NO_RELEASE_EVENTS in ` +
        `scripts/verify-attestation.mjs if it asks no release question`
    );
  }
  const value = String(tagName ?? '').trim();
  if (value === '') {
    throw new Error(
      'a release event arrived with an empty release tag, so there is no ' +
        'release to hold the tree to'
    );
  }
  const parsed = parseReleaseTag(value);
  if (!parsed) {
    throw new Error(
      `release tag ${forLog(value)} does not name <package>@<version>`
    );
  }
  assertVersion(parsed.version, `release tag ${forLog(value)}`);
  return parsed;
}

/** Why a release cannot be checked against this roster, or null when it can. */
function rosterProblem(release, packages) {
  if (packages.includes(release.package)) return null;
  return (
    `the release names ${forLog(release.package)}, which is not among the ` +
    `packages verified (${packages.join(', ')})`
  );
}

/**
 * What stops the tree from being some other release than the one asked about.
 *
 * Membership is checked as well as the version, because a release for a
 * package the roster does not install would otherwise check out by never
 * being looked at.
 */
export function checkRelease(release, packages, dir) {
  const missing = rosterProblem(release, packages);
  if (missing) return [missing];
  let installed;
  try {
    installed = installedVersion(dir, release.package);
  } catch (err) {
    return [err.message];
  }
  if (installed !== release.version) {
    return [
      `the release is ${release.package}@${release.version} but the tree ` +
        `carries ${forLog(installed)}, so the attestation checked was not ` +
        `this release's`,
    ];
  }
  return [];
}

/**
 * The packages the install step actually put in the scratch tree.
 *
 * This exists so the workflow does not have to name the roster twice. Listing
 * it in both the install step and the verify step made "keep these in sync" a
 * hand-maintained invariant with nothing enforcing it — add a newly published
 * package to one and not the other and it ships unverified, silently, green.
 * Reading it back from the tree makes the two structurally incapable of
 * disagreeing.
 */
export function packagesInTree(dir) {
  const manifest = path.join(dir, 'package.json');
  const { dependencies } = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  const names = Object.keys(dependencies ?? {});
  if (names.length === 0) {
    throw new Error(
      `no dependencies in ${manifest} — nothing was installed, so there is ` +
        `nothing to verify. Refusing to report success on an empty run.`
    );
  }
  return names.sort();
}

/** The version npm actually installed, read from the tree rather than resolved again. */
export function installedVersion(dir, pkg) {
  const manifest = path.join(
    dir,
    'node_modules',
    ...pkg.split('/'),
    'package.json'
  );
  const { version } = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  if (typeof version !== 'string' || version === '') {
    throw new Error(`${pkg}: no version in ${manifest}`);
  }
  return version;
}

/**
 * The sha512 of the tarball that was installed, as lowercase hex.
 *
 * npm records it in the lockfile as Subresource Integrity (`sha512-<base64>`)
 * and the attestation states it as hex, so one has to be converted. Verified
 * against the real registry: for bestax-migrate@2.0.0 the lockfile integrity
 * decodes to exactly the attestation's subject digest.
 */
export function installedDigest(dir, pkg) {
  const lockPath = path.join(dir, 'package-lock.json');
  const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  const entry = lock.packages?.[`node_modules/${pkg}`];
  const integrity = entry?.integrity;
  if (typeof integrity !== 'string' || !integrity.startsWith('sha512-')) {
    throw new Error(`${pkg}: no sha512 integrity in ${lockPath}`);
  }
  const raw = Buffer.from(integrity.slice('sha512-'.length), 'base64');
  // Node's base64 decoder discards invalid characters silently, so a truncated
  // or corrupted integrity yields a short buffer rather than an error. Without
  // this a malformed lockfile would surface downstream as "subject digest does
  // not match", sending the reader to investigate the registry instead of the
  // tree.
  if (raw.length !== 64) {
    throw new Error(
      `${pkg}: integrity in ${lockPath} decoded to ${raw.length} bytes, expected 64`
    );
  }
  return raw.toString('hex');
}

/**
 * Pull the SLSA provenance predicate out of the registry's attestation
 * response.
 *
 * The endpoint returns two bundles — npm's own publish attestation and the
 * SLSA one — so the right one has to be selected rather than assumed to be
 * first. The payload is a base64 DSSE envelope.
 */
export function extractProvenance(responseText) {
  return selectProvenance(responseText).statement;
}

/**
 * The SLSA bundle's DSSE envelope and the statement decoded from it, so what
 * `--write-provenance` writes is the envelope the checks read (#2515) rather
 * than a second selection that could disagree with it.
 */
export function selectProvenance(responseText) {
  const parsed = JSON.parse(responseText);
  const bundles = Array.isArray(parsed?.attestations)
    ? parsed.attestations
    : [];
  const slsa = bundles.find(a => a?.predicateType === SLSA_PREDICATE);
  if (!slsa) {
    throw new Error(
      `no ${SLSA_PREDICATE} attestation among [${bundles.map(b => b?.predicateType).join(', ')}]`
    );
  }
  const envelope = slsa?.bundle?.dsseEnvelope;
  const payload = envelope?.payload;
  if (typeof payload !== 'string' || payload === '') {
    throw new Error('SLSA attestation has no dsseEnvelope payload');
  }
  const statement = JSON.parse(Buffer.from(payload, 'base64').toString('utf8'));

  // The `predicateType` selected on above is envelope metadata, outside what
  // the DSSE signature covers. The decoded statement carries its own type
  // fields, so re-check them here: that makes the selection self-verifying
  // rather than load-bearing on an unsigned label, and settles the case of a
  // response carrying two bundles both claiming to be SLSA.
  if (statement?._type !== STATEMENT_TYPE) {
    throw new Error(
      `decoded statement is "${statement?._type}", expected "${STATEMENT_TYPE}"`
    );
  }
  if (statement?.predicateType !== SLSA_PREDICATE) {
    throw new Error(
      `decoded predicateType is "${statement?.predicateType}", expected "${SLSA_PREDICATE}"`
    );
  }
  return { envelope, statement };
}

/**
 * Compare a provenance statement against what our build should look like.
 *
 * Returns the list of problems rather than throwing on the first, so a single
 * run reports everything wrong with a package instead of one thing at a time.
 * Every branch is written so a missing or malformed field produces a problem —
 * there is no path where an absent value silently satisfies a check, which is
 * rule 4's fail-closed requirement applied field by field.
 */
export function checkStatement(statement, { pkg, version, digest }) {
  const problems = [];
  const build = statement?.predicate?.buildDefinition;
  const workflow = build?.externalParameters?.workflow;
  const github = build?.internalParameters?.github;
  const run = statement?.predicate?.runDetails;
  const builder = run?.builder?.id;
  const invocationId = run?.metadata?.invocationId;
  // resolvedDependencies is an unordered collection, so indexing [0] cuts both
  // ways: a valid attestation listing another dependency first would false-fail,
  // and an unrelated first entry that happens to carry a 40-char gitCommit would
  // let a missing source commit pass. Select the descriptor that actually
  // describes this repository.
  const source = (
    Array.isArray(build?.resolvedDependencies) ? build.resolvedDependencies : []
  ).find(d => d?.uri === EXPECTED.sourceUri);
  const gitCommit = source?.digest?.gitCommit;

  // Find the subject by name rather than assuming subject[0]. npm emits one
  // today, but the in-toto schema allows several, and indexing would report a
  // perfectly correct package as both wrong-subject and wrong-digest the day
  // that changes.
  const expectedName = `pkg:npm/${pkg}@${version}`;
  const subjects = Array.isArray(statement?.subject) ? statement.subject : [];
  const subject = subjects.find(s => samePurl(s?.name, expectedName));

  if (!subject) {
    problems.push(
      `no subject named "${expectedName}" (saw ${subjects.length ? subjects.map(s => `"${s?.name}"`).join(', ') : 'none'})`
    );
  } else if (subject.digest?.sha512 !== digest) {
    problems.push(
      `subject digest does not match the installed tarball ` +
        `(attested ${String(subject.digest?.sha512).slice(0, 16)}…, ` +
        `installed ${digest.slice(0, 16)}…)`
    );
  }

  if (workflow?.repository !== EXPECTED.repository) {
    problems.push(
      `built from repository "${workflow?.repository}", expected "${EXPECTED.repository}"`
    );
  }
  // The IDs are the assertion that survives a rename; the URL above is a name.
  if (String(github?.repository_id) !== EXPECTED.repositoryId) {
    problems.push(
      `repository_id is "${github?.repository_id}", expected "${EXPECTED.repositoryId}"`
    );
  }
  if (String(github?.repository_owner_id) !== EXPECTED.repositoryOwnerId) {
    problems.push(
      `repository_owner_id is "${github?.repository_owner_id}", expected "${EXPECTED.repositoryOwnerId}"`
    );
  }
  if (workflow?.path !== EXPECTED.workflowPath) {
    problems.push(
      `built by workflow "${workflow?.path}", expected "${EXPECTED.workflowPath}"`
    );
  }
  if (workflow?.ref !== EXPECTED.ref) {
    problems.push(
      `built from ref "${workflow?.ref}", expected "${EXPECTED.ref}"`
    );
  }
  if (builder !== EXPECTED.builder) {
    problems.push(`builder is "${builder}", expected "${EXPECTED.builder}"`);
  }
  // SECURITY.md promises provenance links the tarball to the exact commit and
  // CI run. Those two fields are what make that true, so they are checked
  // rather than merely quoted: the run must belong to this repository, and a
  // commit must be stated. The commit's *value* cannot be pinned here — it is
  // whatever was on main at release — so its presence and shape are what is
  // available to assert.
  if (
    typeof invocationId !== 'string' ||
    !invocationId.startsWith(EXPECTED.invocationIdPrefix)
  ) {
    problems.push(
      `invocationId is "${invocationId}", expected one under "${EXPECTED.invocationIdPrefix}"`
    );
  }
  if (typeof gitCommit !== 'string' || !/^[0-9a-f]{40}$/.test(gitCommit)) {
    problems.push(
      source
        ? `source commit is "${gitCommit}", expected a 40-char sha`
        : `no resolved dependency describing ${EXPECTED.sourceUri}`
    );
  }
  return problems;
}

/**
 * Fetch one package version's attestations, the request both the wait and the
 * assertion make. `retryOptions` sets how long it is worth waiting.
 */
function fetchAttestation(pkg, version, retryOptions) {
  return fetchWithRetry(attestationUrl(pkg, version), {
    ...retryOptions,
    // GET, because the payload is the whole point, and keepBody to get it.
    methods: ['GET'],
    keepBody: true,
    // A 404 here is retried rather than believed on sight. This job runs on
    // `release: published`, seconds after `npm publish`, and the registry
    // serves the attestations route separately from the packument — so a 404
    // is far more likely to be propagation lag than a missing attestation.
    // The shell loop this replaced spent three attempts for exactly this
    // reason ("a gate that cries wolf gets ignored"); without this the move to
    // a single-source fetch would have quietly thrown that away.
    alsoRetryable: [404],
  });
}

/**
 * Wait for the registry to serve a release's own attestation (#719).
 *
 * The workflow runs this after the pinned install and before the audit step,
 * because `npm audit signatures` asks the registry for the same attestations
 * and the step that runs it has no retry around it. Waiting here means both
 * checks ask for an attestation the registry has already served.
 *
 * Never throws; resolves to fetchWithRetry's result plus `waited`, the seconds
 * the wait took. `now` is injectable so a test can read that figure without a
 * real clock.
 */
export async function awaitAttestation(
  release,
  { retryOptions = {}, now = () => Date.now() } = {}
) {
  const started = now();
  const res = await fetchAttestation(release.package, release.version, {
    ...RELEASE_ATTESTATION_RETRY,
    ...retryOptions,
  });
  return { ...res, waited: Math.round((now() - started) / 1000) };
}

/**
 * Verify one package end to end. Never throws; returns a result to report.
 *
 * A passing result carries the envelope it verified and a failing one does
 * not, so nothing downstream has a failed envelope to write.
 */
export async function verifyPackage(pkg, { dir, retryOptions = {} }) {
  let version;
  let digest;
  try {
    version = installedVersion(dir, pkg);
    digest = installedDigest(dir, pkg);
  } catch (err) {
    return { pkg, ok: false, problems: [err.message] };
  }

  const res = await fetchAttestation(pkg, version, {
    backoffMs: ATTESTATION_BACKOFF_MS,
    ...retryOptions,
  });
  if (res.outcome !== 'ok') {
    return {
      pkg,
      version,
      ok: false,
      problems: [
        `could not fetch the attestation (${res.detail ?? res.outcome})`,
      ],
    };
  }

  let selected;
  try {
    selected = selectProvenance(res.body);
  } catch (err) {
    return { pkg, version, ok: false, problems: [err.message] };
  }

  const problems = checkStatement(selected.statement, { pkg, version, digest });
  if (problems.length > 0) return { pkg, version, ok: false, problems };
  return { pkg, version, ok: true, problems, envelope: selected.envelope };
}

/**
 * Write the release's provenance when `--write-provenance` asked for it.
 * Returns false only when a write that was due failed.
 */
function writeReleaseProvenance(dir, release, results, releaseProblems) {
  const spec = `${release.package}@${release.version}`;
  const verified = results.find(r => r.pkg === release.package);
  // A tree that is not the release means the result above is some other
  // version's, however well it checked out.
  if (releaseProblems.length > 0 || !verified?.ok) {
    console.log(
      `verify-attestation: no provenance written for ${spec}, since its ` +
        `attestation did not check out`
    );
    return true;
  }
  try {
    const file = writeProvenance(dir, release, verified.envelope);
    console.log(
      `verify-attestation: wrote the verified provenance of ${spec} to ${file}`
    );
    return true;
  } catch (err) {
    console.error(
      `::error::verify-attestation: could not write the provenance of ` +
        `${spec}: ${err.message}`
    );
    return false;
  }
}

export async function main(
  argv = process.argv.slice(2),
  { retryOptions, now } = {}
) {
  let args;
  let packages;
  try {
    args = parseArgs(argv);
    // No names given means "whatever the install step put there", which is how
    // the workflow avoids listing the roster twice.
    packages =
      args.packages.length > 0 ? args.packages : packagesInTree(args.dir);
  } catch (err) {
    console.error(`::error::verify-attestation: ${err.message}`);
    return 2;
  }

  let release;
  try {
    release = releaseUnderTest({
      eventName: args.event,
      tagName: args.release,
    });
  } catch (err) {
    console.error(`::error::verify-attestation: ${err.message}`);
    return 1;
  }

  // The spec the install step pins, printed alone on stdout so the step can
  // capture it. Nothing is printed when no release asked, and a release for a
  // package the tree does not carry is refused here rather than installed, so
  // a tag can only ever pin a package the roster already names. The wait
  // after the install is held to the same roster.
  if (args.printSpec || args.awaitAttestation) {
    if (!release) return 0;
    const missing = rosterProblem(release, packages);
    if (missing) {
      console.error(`::error::verify-attestation: ${missing}`);
      return 1;
    }
    const spec = `${release.package}@${release.version}`;
    if (args.printSpec) {
      console.log(spec);
      return 0;
    }
    const res = await awaitAttestation(release, { retryOptions, now });
    const spent = `${res.waited}s and ${res.attempts} attempt(s)`;
    if (res.outcome !== 'ok') {
      console.error(
        `::error::verify-attestation: could not fetch the attestation for ` +
          `${spec} (${res.detail ?? res.outcome}) after ${spent}. If the ` +
          `release published with provenance, the registry took longer to ` +
          `serve its attestation than RELEASE_ATTESTATION_RETRY allows.`
      );
      return 1;
    }
    // Said on success too, because a budget of the route's own would be sized
    // from this line. Read it as npm-install-retry.mjs asks its own to be
    // read: it times this wait, which starts after the pinned install, so it
    // is not a measurement of the lag since the publish.
    console.log(
      `verify-attestation: the registry serves the attestation for ${spec}, ` +
        `after ${spent}`
    );
    return 0;
  }

  console.log(
    `verify-attestation: checking ${packages.length} package(s): ${packages.join(', ')}`
  );

  const results = await Promise.all(
    packages.map(pkg => verifyPackage(pkg, { dir: args.dir, retryOptions }))
  );

  let failed = 0;
  for (const r of results) {
    if (r.ok) {
      console.log(
        `ok: ${r.pkg}@${r.version} — built by ${EXPECTED.repository}`
      );
      continue;
    }
    failed += 1;
    console.error(
      `::error::${r.pkg}${r.version ? `@${r.version}` : ''} provenance does not check out`
    );
    for (const p of r.problems) console.error(`  - ${p}`);
  }

  // Reported beside the per-package results rather than instead of them, so
  // one run says everything that is wrong.
  const releaseProblems = release
    ? checkRelease(release, packages, args.dir)
    : [];
  if (releaseProblems.length > 0) {
    console.error(
      `::error::the tree is not the release this run was asked about`
    );
    for (const p of releaseProblems) console.error(`  - ${p}`);
  }

  // Before the exit code is decided, so a sibling package failing does not
  // withhold the release's own provenance. No release, nothing to write.
  const written =
    args.writeProvenance && release
      ? writeReleaseProvenance(
          args.writeProvenance,
          release,
          results,
          releaseProblems
        )
      : true;

  if (failed > 0) {
    console.error(
      `verify-attestation: ${failed}/${results.length} package(s) failed. An ` +
        `attestation that exists and is validly signed still says who built ` +
        `what; these do not say what they should.`
    );
    return 1;
  }
  if (releaseProblems.length > 0 || !written) return 1;
  console.log(
    `verify-attestation: ${results.length} package(s) check out` +
      (release
        ? `, including the release ${release.package}@${release.version}`
        : '')
  );
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = await main();
}

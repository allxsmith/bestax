/**
 * The templates' live demos, as lib/template-demos.mjs works them out
 * (#2705): which slugs a demo branch takes, where a demo is served, and the
 * demo index's shape and merge. The deploy needs Cloudflare, so the workflow
 * runs it, not this suite; the first test holds every template in the
 * checkout to a slug its demo can take.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'vitest';
import {
  DEMO_BUCKET,
  DEMO_DOMAIN,
  DEMO_INDEX_URL,
  DEMO_INDEX_VERSION,
  DEMO_PRODUCTION_BRANCH,
  DEMO_PROJECT,
  DEMO_SLUG_MAX,
  checkDemoIndex,
  demoAddress,
  demoChange,
  demoSlugProblem,
  demoUrl,
  emptyDemoIndex,
  indexAction,
  mergeDemoIndex,
} from './lib/template-demos.mjs';
import { templatePaths, trackedTemplates } from './lib/templates.mjs';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));

const entry = (n = 1) => ({
  domain: DEMO_DOMAIN,
  source: String(n).padStart(16, '0'),
  build: String(n + 1).padStart(16, '0'),
  commit: 'a'.repeat(40),
  bestax: '5.88.0',
});

/** An entry from before the demos moved to DEMO_DOMAIN (#3178). */
const unmoved = (n = 1) => {
  const { domain: _, ...rest } = entry(n);
  return rest;
};

const index = templates => ({ ...emptyDemoIndex(), templates });

describe('the templates in this checkout', () => {
  it('each have a slug a demo branch takes', () => {
    const slugs = templatePaths(trackedTemplates(REPO)).slugs;
    assert.ok(slugs.length > 0);
    assert.deepEqual(slugs.map(demoSlugProblem).filter(Boolean), []);
  });
});

describe('what a template keeps to its own host', () => {
  /** What in `text` names a domain for a cookie or a passkey. */
  const named = text =>
    text.match(
      /;\s*domain=[^;`'"]*|\brp_?id['"]?\s*[:=]\s*['"`][^'"`]*|\bdocument\.domain\b/gi
    ) ?? [];

  it('names no domain for a cookie or a passkey, which bestax.io would share', () => {
    const files = trackedTemplates(REPO).filter(path =>
      /\.(?:[cm]?[jt]sx?|html)$/.test(path)
    );
    assert.ok(files.length > 0);
    assert.deepEqual(
      files.flatMap(path =>
        named(readFileSync(join(REPO, path), 'utf8')).map(
          found => `${path}: ${found}`
        )
      ),
      []
    );
  });

  it('knows one when it sees it', () => {
    for (const text of [
      'document.cookie = `sid=1; Path=/; Domain=bestax.io`',
      "publicKey: { rpId: 'bestax.io' }",
      "const rpID = 'bestax.io';",
      "document.domain = 'bestax.io'",
    ]) {
      assert.equal(named(text).length, 1, text);
    }
    assert.deepEqual(named('rpID: rpID(), rpId: options.rpId'), []);
  });
});

describe('demoSlugProblem', () => {
  it('takes a slug up to the length Pages keeps whole', () => {
    assert.equal(demoSlugProblem('coming-soon'), null);
    assert.equal(demoSlugProblem('a'.repeat(DEMO_SLUG_MAX)), null);
  });

  it('refuses a longer slug, the production branch and what is no slug', () => {
    assert.match(
      demoSlugProblem('a'.repeat(DEMO_SLUG_MAX + 1)),
      /longer than 28 characters, where Pages cuts a branch's alias short/
    );
    assert.match(
      demoSlugProblem(DEMO_PRODUCTION_BRANCH),
      /production branch, which serves the index/
    );
    for (const slug of ['Hotel', 'hotel_2', '-hotel', 'ho--tel', '']) {
      assert.match(demoSlugProblem(slug), /is not a template's slug/);
    }
  });
});

describe('the demos Worker', () => {
  it("answers for DEMO_DOMAIN's subdomains and no other host", () => {
    const config = readFileSync(
      join(REPO, 'demos-worker/wrangler.toml'),
      'utf8'
    );
    assert.equal(/^DEMO_DOMAIN = "(.+)"$/m.exec(config)?.[1], DEMO_DOMAIN);
    assert.deepEqual(
      [...config.matchAll(/pattern = "([^"]+)"/g)].map(match => match[1]),
      [`*.${DEMO_DOMAIN}/*`]
    );
    assert.equal(/^bucket_name = "(.+)"$/m.exec(config)?.[1], DEMO_BUCKET);
  });
});

describe('the demo project', () => {
  it('is the Pages project the index deploys to, with the index on its domain', () => {
    assert.equal(DEMO_PROJECT, 'bestax-demos');
    assert.equal(DEMO_INDEX_URL, 'https://demo.bestax.io/demos.json');
  });
});

describe('demoUrl', () => {
  it('gives a deployed template its subdomain, and others none', () => {
    const deployed = index({ hotel: entry() });
    assert.equal(demoUrl(deployed, 'hotel'), `https://hotel.${DEMO_DOMAIN}/`);
    assert.equal(demoUrl(deployed, 'cv'), null);
    assert.equal(demoUrl(null, 'hotel'), null);
  });

  it("keeps a demo that hasn't moved at its branch of the Pages project", () => {
    assert.equal(
      demoUrl(index({ hotel: unmoved() }), 'hotel'),
      `https://hotel.${DEMO_PROJECT}.pages.dev/`
    );
    assert.equal(
      demoAddress('cv', { project: 'demos' }),
      'https://cv.demos.pages.dev/'
    );
  });
});

describe('checkDemoIndex', () => {
  it('passes an index this module writes', () => {
    assert.deepEqual(checkDemoIndex(index({ hotel: entry() })), []);
    assert.deepEqual(checkDemoIndex(index({ hotel: unmoved() })), []);
  });

  it('refuses what is not an index', () => {
    assert.deepEqual(checkDemoIndex('x'), [
      'the demo index is not a JSON object',
    ]);
    assert.deepEqual(
      checkDemoIndex({ version: DEMO_INDEX_VERSION, project: 'p' }),
      ['the demo index has no `templates` object']
    );
  });

  it('names each part that is wrong', () => {
    assert.deepEqual(
      checkDemoIndex({
        version: 2,
        project: 'Not A Project',
        templates: {
          main: entry(),
          cv: 'x',
          hotel: {
            ...entry(),
            domain: 'example.com',
            source: 'ABC',
            commit: 7,
          },
        },
      }),
      [
        "the demo index's version is 2, not 1",
        "the demo index's project is not a Pages project's name",
        'templates.main: "main" is the demo project\'s production branch, which serves the index; give the template another slug',
        'templates.cv is not an object',
        `templates.hotel.domain is not ${DEMO_DOMAIN}`,
        'templates.hotel.source is not 16 hex digits',
        'templates.hotel.commit is not a string',
      ]
    );
  });
});

describe('mergeDemoIndex', () => {
  it('replaces what the run deployed, keeps the rest, drops the gone', () => {
    const previous = index({ cv: entry(1), gone: entry(2), hotel: entry(3) });
    const merged = mergeDemoIndex(
      previous,
      { hotel: entry(9) },
      ['hotel', 'cv'],
      DEMO_PROJECT
    );
    assert.deepEqual(merged, index({ cv: entry(1), hotel: entry(9) }));
  });

  it('keeps the entries of commits the checkout does not reach', () => {
    const previous = index({ added: entry(1), cv: entry(2), gone: entry(3) });
    const merged = mergeDemoIndex(
      previous,
      { cv: entry(9), hotel: entry(8) },
      ['cv', 'hotel'],
      DEMO_PROJECT,
      new Set(['added', 'cv', 'unknown'])
    );
    assert.deepEqual(
      merged,
      index({ added: entry(1), cv: entry(2), hotel: entry(8) })
    );
  });

  it('starts an index when there is none, and refuses another project', () => {
    assert.deepEqual(
      mergeDemoIndex(null, { cv: entry() }, ['cv'], DEMO_PROJECT),
      index({ cv: entry() })
    );
    assert.throws(
      () => mergeDemoIndex(index({}), {}, [], 'other'),
      /the demo index is project bestax-demos's, and this run deploys to other/
    );
  });
});

describe('demoChange', () => {
  const made = { source: entry(1).source, build: entry(1).build };

  it('copies and records a template with no demo yet', () => {
    assert.deepEqual(demoChange(undefined, made), { copy: true, record: true });
  });

  it('copies and records new files', () => {
    assert.deepEqual(demoChange(entry(1), { ...made, build: 'f'.repeat(16) }), {
      copy: true,
      record: true,
    });
  });

  it("copies and records a demo that hasn't moved, though its files are the same", () => {
    assert.deepEqual(demoChange(unmoved(1), made), {
      copy: true,
      record: true,
    });
  });

  it('records a new source with the same files, and copies nothing', () => {
    assert.deepEqual(
      demoChange(entry(1), { ...made, source: 'e'.repeat(16) }),
      { copy: false, record: true }
    );
  });

  it('leaves a demo whose files and source are the same', () => {
    assert.deepEqual(demoChange(entry(1), made), {
      copy: false,
      record: false,
    });
  });
});

describe('indexAction', () => {
  const last = index({ cv: entry(1), hotel: entry(3) });

  it('removes the index it read when nothing changed', () => {
    assert.equal(indexAction(last, structuredClone(last), 0), 'remove');
  });

  it('compares the indexes, not the order of their keys', () => {
    const reordered = {
      templates: {
        hotel: { bestax: '5.88.0', ...entry(3) },
        cv: entry(1),
      },
      project: last.project,
      version: last.version,
    };
    assert.equal(indexAction(last, reordered, 0), 'remove');
  });

  it('writes the index when an entry changed, came or went', () => {
    for (const next of [
      index({ cv: entry(1), hotel: entry(9) }),
      index({ cv: entry(1), hotel: entry(3), rent: entry(5) }),
      index({ cv: entry(1) }),
    ]) {
      assert.equal(indexAction(last, next, 0), 'write');
    }
  });

  it('writes a first index for the demos a run hands on, and none without', () => {
    assert.equal(indexAction(null, index({ cv: entry(1) }), 1), 'write');
    assert.equal(indexAction(null, index({}), 0), 'none');
  });
});

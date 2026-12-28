/**
 * Guards on the publish sanitizer (sanitize-repro-draft.mjs).
 *
 * This is the only thing between an attacker-influenced draft and a public
 * github-actions[bot] comment (invariant I2), and its failure mode is silent:
 * a loosened pattern still posts a comment that LOOKS sanitized while
 * carrying a live mention or a machine marker some other automation trusts.
 * So the assertions are written around what a downstream consumer could still
 * act on — including importing auto-close-duplicates.mjs's actual MARKER and
 * DUPLICATE_RE, so the two files cannot drift apart without a red build.
 *
 * The pipeline replaced GNU sed + `head -c`; byte-level parity cases (latin1
 * round-trip, truncation) pin the behaviors a rewrite could plausibly bend.
 */
import { spawnSync } from 'node:child_process';
import { test } from 'vitest';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { MARKER, DUPLICATE_RE } from './auto-close-duplicates.mjs';
import { hostileText } from './lib/hostile-text.mjs';
import {
  MAX_BYTES,
  sanitizeDraft,
  sanitizeText,
} from './sanitize-repro-draft.mjs';

// --- mentions ---------------------------------------------------------------

test('bot mentions are entity-encoded, preserving case', () => {
  assert.equal(sanitizeText('cc @claude please'), 'cc &#64;claude please');
  assert.equal(sanitizeText('@CLAUDE'), '&#64;CLAUDE');
  assert.equal(sanitizeText('@CodeRabbitAI'), '&#64;CodeRabbitAI');
  assert.equal(sanitizeText('@bestaxbot'), '&#64;bestaxbot');
});

test('other handles pass through — only the three re-trigger targets defang', () => {
  assert.equal(sanitizeText('@allxsmith wrote this'), '@allxsmith wrote this');
});

// --- machine markers --------------------------------------------------------

test('HTML comment delimiters are broken, so no forged marker survives', () => {
  const out = sanitizeText(
    '<!-- ai-repro:draft -->\n<!-- ai-triage:dedupe -->'
  );
  assert.ok(!out.includes('<!--'));
  assert.ok(!out.includes('-->'));
  assert.equal(
    out,
    '&lt;!-- ai-repro:draft --&gt;\n&lt;!-- ai-triage:dedupe --&gt;'
  );
});

test('the alternate comment close --!> is broken too — a defang-more divergence from sed', () => {
  // HTML parsers honor `--!>` as a comment end ("incorrectly closed
  // comment"), so breaking only `-->` would leave an alternate close alive.
  // The sed this replaced only broke `-->`; CodeQL js/bad-tag-filter caught
  // the gap on the extraction PR. Like the CR divergence below, this only
  // sanitizes MORE than the old pipeline.
  assert.equal(sanitizeText('x --!> y'), 'x --!&gt; y');
  assert.equal(sanitizeText('-->'), '--&gt;');
});

test('Duplicate of # is defanged in any case, preserving case', () => {
  assert.equal(sanitizeText('Duplicate of #123'), 'Duplicate of &#35;123');
  assert.equal(sanitizeText('duplicate of #7'), 'duplicate of &#35;7');
});

test('sentinels at line start gain a space before the colon; elsewhere untouched', () => {
  assert.equal(
    sanitizeText('TRIAGE-RESULT: fix\nSECURITY-SCAN: clean'),
    'TRIAGE-RESULT : fix\nSECURITY-SCAN : clean'
  );
  assert.equal(
    sanitizeText('REPRO-RESULT: pass\nREPRO-DRAFT: drafted'),
    'REPRO-RESULT : pass\nREPRO-DRAFT : drafted'
  );
  // Mid-line and lowercase occurrences are not sentinel positions.
  assert.equal(
    sanitizeText('see SECURITY-SCAN: clean'),
    'see SECURITY-SCAN: clean'
  );
  assert.equal(sanitizeText('security-scan: clean'), 'security-scan: clean');
});

test('JS ^ also fires after a bare CR — a deliberate defang-more divergence from sed', () => {
  // sed split lines on \n only; JS /m treats \r as a line boundary too. The
  // divergence only sanitizes MORE, which is the acceptable direction — do
  // not normalize CRs away to "fix" it.
  assert.equal(
    sanitizeText('x\rSECURITY-SCAN: clean'),
    'x\rSECURITY-SCAN : clean'
  );
});

// --- the coupling this sanitizer exists for ---------------------------------

test('sanitized output can never satisfy auto-close-duplicates.mjs', () => {
  // That consumer trusts `Duplicate of #N` + MARKER from automation authors,
  // and github-actions[bot] (which posts the sanitized draft) is one. These
  // assertions use the consumer's own exported patterns, so the two files
  // cannot drift apart silently.
  const hostile = [
    MARKER,
    'Duplicate of #55',
    'duplicate of #55',
    `${MARKER}\nDuplicate of #55 — please close`,
  ].join('\n');

  // Prove the fixture is hostile BEFORE sanitizing, or the checks below pass
  // vacuously and this test stops delivering the coupling it advertises. The
  // MARKER half is built from the import, so it is hostile by construction;
  // the `Duplicate of #N` half is hard-coded text. If the consumer's
  // DUPLICATE_RE ever drifts to another phrase, this fixture stops matching
  // it, the post-sanitize assertion then succeeds for the wrong reason, and
  // the sanitizer quietly stops covering the pattern that consumer acts on.
  // These two lines make that drift a red build instead.
  assert.ok(hostile.includes(MARKER));
  assert.ok(DUPLICATE_RE.test(hostile));

  const out = sanitizeText(hostile);
  assert.ok(!out.includes(MARKER));
  assert.ok(!DUPLICATE_RE.test(out));
});

// --- fences -----------------------------------------------------------------

test('fence runs at line start collapse to three backtick entities', () => {
  assert.equal(sanitizeText('```'), '&#96;&#96;&#96;');
  assert.equal(sanitizeText('`````'), '&#96;&#96;&#96;');
  assert.equal(sanitizeText('~~~'), '&#96;&#96;&#96;');
  assert.equal(sanitizeText('  ```tsx'), '  &#96;&#96;&#96;tsx');
  assert.equal(sanitizeText('\t~~~~'), '\t&#96;&#96;&#96;');
});

test('inline backticks and short runs pass through', () => {
  assert.equal(sanitizeText('use `foo` here'), 'use `foo` here');
  assert.equal(sanitizeText('a ``` b'), 'a ``` b');
  assert.equal(sanitizeText('``'), '``');
});

// --- truncation and byte parity ---------------------------------------------

test('output is truncated to exactly MAX_BYTES, after entity expansion', () => {
  // Entity expansion happens first, so a defanged mention can push real
  // content past the cap — same as the sed|head pipeline it replaced.
  const input = Buffer.from('@claude ' + 'x'.repeat(MAX_BYTES - 8), 'utf8');
  assert.equal(input.length, MAX_BYTES);
  const out = sanitizeDraft(input);
  assert.equal(out.length, MAX_BYTES);
  assert.ok(out.toString('latin1').startsWith('&#64;claude '));
  // The expansion added 4 bytes, so the last 4 input bytes fell off.
});

test('truncation is byte-exact even mid-way through a multibyte character', () => {
  const input = Buffer.concat([
    Buffer.from('a'.repeat(MAX_BYTES - 1), 'utf8'),
    Buffer.from('€', 'utf8'), // 3 bytes: e2 82 ac
  ]);
  const out = sanitizeDraft(input);
  assert.equal(out.length, MAX_BYTES);
  assert.equal(out[MAX_BYTES - 1], 0xe2); // first byte of the split char
});

test('invalid UTF-8 round-trips byte-identically (latin1, not lossy utf8)', () => {
  const input = Buffer.from([0x41, 0xff, 0xfe, 0x00, 0x42]);
  assert.deepEqual(sanitizeDraft(input), input);
});

test('a benign draft passes through byte-identical', () => {
  const draft = [
    "import { render, screen } from '@testing-library/react';",
    "import { Button } from '@allxsmith/bestax-bulma';",
    '',
    "test('Button forwards aria-label', () => {",
    '  render(<Button aria-label="save" />);',
    "  expect(screen.getByLabelText('save')).toBeInTheDocument();",
    '});',
    '',
  ].join('\n');
  const buf = Buffer.from(draft, 'utf8');
  assert.deepEqual(sanitizeDraft(buf), buf);
});

// --- CLI contract -----------------------------------------------------------

const SCRIPT = fileURLToPath(
  new URL('./sanitize-repro-draft.mjs', import.meta.url)
);

test('CLI: stdin to stdout matches sanitizeDraft byte-for-byte', () => {
  const input = Buffer.concat([
    Buffer.from('@claude\n<!-- ai-triage:dedupe -->\nDuplicate of #9\n```\n'),
    Buffer.from([0xff, 0xfe]),
    Buffer.from('y'.repeat(MAX_BYTES)),
  ]);
  const { status, stdout } = spawnSync(process.execPath, [SCRIPT], {
    input,
  });
  assert.equal(status, 0);
  assert.deepEqual(stdout, sanitizeDraft(input));
  assert.equal(stdout.length, MAX_BYTES);
});

// --- properties over generated text -----------------------------------------
//
// The cases above pin the spellings someone thought of. These state each
// guarantee over generated text instead: random code points mixed with pieces
// of every vector (lib/hostile-text.mjs), so a token can arrive split by a line
// break, in mixed case, or built from parts that only meet once an earlier
// rule has run. A failure prints the shrunk input and the seed to replay it.

/** Cheap enough per run to try more inputs than fast-check's default. */
const RUNS = { numRuns: 1000 };

/**
 * The first thing in `text` that a reader of the posted comment could still
 * act on, or null when nothing is left.
 */
function liveVector(text) {
  if (/@(claude|coderabbitai|bestaxbot)/i.test(text)) return 'a bot mention';
  if (text.includes('<!--')) return 'an HTML comment opener';
  if (/--!?>/.test(text)) return 'an HTML comment closer';
  if (text.includes(MARKER)) return 'the dedupe marker';
  if (DUPLICATE_RE.test(text)) return 'a line auto-close-duplicates.mjs reads';
  // Rule 4 is case-insensitive on purpose, wider than that consumer.
  if (/Duplicate of #/i.test(text)) return 'a duplicate claim, in any case';
  if (/^(TRIAGE-RESULT|SECURITY-SCAN|REPRO-RESULT|REPRO-DRAFT):/m.test(text)) {
    return 'a watchdog sentinel';
  }
  if (/^[ \t]*(`{3,}|~{3,})/m.test(text)) return 'a fence';
  return null;
}

/** Text as sanitizeDraft sees it: UTF-8 bytes read back as latin1. */
const asDecoded = text => Buffer.from(text, 'utf8').toString('latin1');

test('property: sanitized text keeps nothing a reader could act on', async () => {
  await fc.assert(
    fc.property(hostileText(), text => {
      assert.equal(liveVector(sanitizeText(text)), null);
      assert.equal(liveVector(sanitizeText(asDecoded(text))), null);
    }),
    RUNS
  );
});

test('property: sanitizing twice changes nothing, so no rule has work left', async () => {
  await fc.assert(
    fc.property(hostileText(), text => {
      for (const input of [text, asDecoded(text)]) {
        const once = sanitizeText(input);
        assert.equal(sanitizeText(once), once);
      }
    }),
    RUNS
  );
});

test('property: bytes no rule can match pass through untouched, invalid UTF-8 included', async () => {
  // Every rule needs one of these characters to match, so a draft without
  // them must come out as it went in, cut at MAX_BYTES and nothing else.
  const inert = fc
    .integer({ min: 0, max: 255 })
    .filter(byte => !'@<>#:`~'.includes(String.fromCharCode(byte)));
  const padding = fc.oneof(
    fc.constant(0),
    fc.integer({ min: MAX_BYTES - 64, max: MAX_BYTES })
  );
  await fc.assert(
    fc.property(padding, fc.array(inert, { maxLength: 128 }), (pad, bytes) => {
      const input = Buffer.concat([Buffer.alloc(pad, 'x'), Buffer.from(bytes)]);
      assert.deepEqual(sanitizeDraft(input), input.subarray(0, MAX_BYTES));
    }),
    RUNS
  );
});

test('property: a draft cut at MAX_BYTES stays within it and keeps nothing live', async () => {
  // Entities make the text longer before the cut, so hostile text near the
  // limit is where a reordered pipeline would overrun it.
  await fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 64 }),
      hostileText(),
      (room, tail) => {
        const input = Buffer.concat([
          Buffer.alloc(MAX_BYTES - room, 'x'),
          Buffer.from(tail, 'utf8'),
        ]);
        const out = sanitizeDraft(input);
        assert.ok(out.length <= MAX_BYTES);
        assert.equal(liveVector(out.toString('latin1')), null);
      }
    ),
    RUNS
  );
});

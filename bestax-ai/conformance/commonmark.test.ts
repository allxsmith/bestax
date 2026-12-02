/**
 * Holds Markdown's parser to the CommonMark spec's own examples, with a
 * ratchet: an example that passes is listed in `commonmark.json`, and a
 * listed example that stops passing fails the check.
 *
 * The examples are the spec's, under CC BY-SA 4.0, so they're downloaded when
 * this runs, from a pinned version checked against its SHA-256, and never
 * committed. For the same reason a failure names the example's number and
 * links it, and never prints its text.
 *
 * Run it with `pnpm --filter @allxsmith/bestax-ai run test:conformance`. It
 * needs the network, so it's its own script, outside the offline test suite.
 * To run it offline, point `COMMONMARK_SPEC` at a downloaded copy of the
 * pinned file, which is checked against the same checksum. With
 * `UPDATE_CONFORMANCE=1`, it moves examples that now pass from `differences`
 * to `passing`, and does nothing else: dropping one from `passing` is an edit
 * a reviewer sees.
 */
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { MarkdownStream } from '../src/internal/markdown/stream';
import { toHtml } from './html';

const VERSION = '0.31.2';
const SPEC_URL = `https://spec.commonmark.org/${VERSION}/spec.json`;
const SPEC_SHA256 =
  'd431b29d97b6f73e69d547109cf5081578fac931e72afe95639ebe766c1b2a20';
const RATCHET = new URL('./commonmark.json', import.meta.url);

/** Raw HTML renders as text by design, so its sections aren't checked. */
const SKIPPED_SECTIONS = new Set(['HTML blocks', 'Raw HTML']);

interface Example {
  markdown: string;
  html: string;
  example: number;
  section: string;
}

interface Ratchet {
  /** The examples the parser passes, which must keep passing. */
  passing: number[];
  /** The examples it knowingly differs on, each with the reason. */
  differences: Record<string, string>;
}

const link = (example: number) =>
  `https://spec.commonmark.org/${VERSION}/#example-${example}`;

const listed = (examples: number[]) =>
  examples.map(example => `  ${example}: ${link(example)}`).join('\n');

async function loadSpec(): Promise<Example[]> {
  let bytes: Buffer;
  const local = process.env.COMMONMARK_SPEC;
  if (local) {
    bytes = await readFile(local);
  } else {
    const response = await fetch(SPEC_URL);
    if (!response.ok) {
      throw new Error(
        `Couldn't download ${SPEC_URL} (HTTP ${response.status}).`
      );
    }
    bytes = Buffer.from(await response.arrayBuffer());
  }
  const digest = createHash('sha256').update(bytes).digest('hex');
  if (digest !== SPEC_SHA256) {
    throw new Error(
      `The spec's examples don't match the pinned checksum: expected ` +
        `${SPEC_SHA256}, got ${digest}. Pin the new version on purpose, ` +
        `with its checksum, rather than running against what was served.`
    );
  }
  return JSON.parse(bytes.toString('utf8')) as Example[];
}

/** Whether the parser gives an example's HTML, whole and streamed in chunks. */
function passes(example: Example): { whole: boolean; streamed: boolean } {
  const whole = toHtml(new MarkdownStream().update(example.markdown, false));
  const streamed = [1, 3, 7].every(size => {
    const stream = new MarkdownStream();
    for (let end = size; end < example.markdown.length; end += size) {
      stream.update(example.markdown.slice(0, end), true);
    }
    return toHtml(stream.update(example.markdown, false)) === whole;
  });
  return { whole: whole === example.html, streamed };
}

describe(`CommonMark ${VERSION} conformance`, () => {
  it('passes every example on the ratchet, and accounts for the rest', async () => {
    const spec = await loadSpec();
    const ratchet = JSON.parse(await readFile(RATCHET, 'utf8')) as Ratchet;
    const inScope = spec.filter(
      example => !SKIPPED_SECTIONS.has(example.section)
    );

    const passing = new Set<number>();
    const unstable: number[] = [];
    for (const example of inScope) {
      const result = passes(example);
      if (result.whole) passing.add(example.example);
      if (!result.streamed) unstable.push(example.example);
    }

    const listedPassing = new Set(ratchet.passing);
    const known = new Set(Object.keys(ratchet.differences).map(Number));
    const regressed = ratchet.passing.filter(example => !passing.has(example));
    const improved = [...known].filter(example => passing.has(example));
    const unaccounted = inScope
      .map(example => example.example)
      .filter(example => !listedPassing.has(example) && !known.has(example));

    if (process.env.UPDATE_CONFORMANCE && improved.length > 0) {
      for (const example of improved) delete ratchet.differences[example];
      ratchet.passing = [...listedPassing, ...improved].sort((a, b) => a - b);
      await writeFile(RATCHET, `${JSON.stringify(ratchet, null, 2)}\n`);
      improved.length = 0;
    }

    // Numbers and links only: the examples' text stays out of the log.
    const problems = [
      regressed.length > 0 &&
        `These examples passed and now fail:\n${listed(regressed)}`,
      unstable.length > 0 &&
        `Streamed in chunks, these examples end differently from a one-shot parse:\n${listed(unstable)}`,
      improved.length > 0 &&
        `These examples now pass: run with UPDATE_CONFORMANCE=1 to move them ` +
          `from differences to passing.\n${listed(improved)}`,
      unaccounted.length > 0 &&
        `These examples are neither passing nor a listed difference:\n${listed(unaccounted)}`,
    ].filter(Boolean);
    expect(problems, problems.join('\n\n')).toEqual([]);

    console.info(
      `CommonMark ${VERSION}: ${passing.size} of ${inScope.length} examples ` +
        `pass (the ${spec.length - inScope.length} raw HTML examples are ` +
        `skipped, since Markdown shows raw HTML as text).`
    );
  });
});

/**
 * The admin dashboard template's CSV downloads (#2777). A browser may read a
 * file's blob after the click that starts its download returns, so letting
 * go of the blob's address in the same task can leave the download with
 * nothing to read, and some browsers download only from a link in the page.
 * The template's one helper, `src/download.ts`, puts the link in the page for
 * the click and lets the address go on the next task. The template ships no
 * test runner of its own, so its helper is held here, under a document
 * stubbed with the few calls it makes.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, it, vi } from 'vitest';
import { trackedTemplates } from './lib/templates.mjs';
import { downloadCsv } from '../templates/admin-dashboard/src/download.ts';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const SRC = 'templates/admin-dashboard/src/';

/**
 * A document with a body, whose links log each step of a download into
 * `steps`, with the URL calls the helper makes logged beside them. `links`
 * and `blobs` keep what the helper made.
 */
function stubPage() {
  const steps = [];
  const inPage = new Set();
  const links = [];
  const blobs = [];
  vi.stubGlobal('document', {
    createElement(tag) {
      assert.equal(tag, 'a');
      const link = {
        href: '',
        download: '',
        click: () => steps.push(inPage.has(link) ? 'click' : 'click outside'),
        remove: () => {
          inPage.delete(link);
          steps.push('remove');
        },
      };
      links.push(link);
      return link;
    },
    body: {
      append(link) {
        inPage.add(link);
        steps.push('append');
      },
    },
  });
  vi.spyOn(URL, 'createObjectURL').mockImplementation(blob => {
    blobs.push(blob);
    return 'blob:mossgate/1';
  });
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(url =>
    steps.push(`revoke ${url}`)
  );
  return { steps, links, blobs };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the admin dashboard's CSV download", () => {
  it('clicks a link in the page, and lets the address go on the next task', () => {
    vi.useFakeTimers();
    const { steps } = stubPage();
    downloadCsv('mossgate-customers.csv', 'Name\nCedar Analytics');
    // Nothing lets the address go while the click's task still runs.
    assert.deepEqual(steps, ['append', 'click', 'remove']);
    vi.runAllTimers();
    assert.deepEqual(steps, [
      'append',
      'click',
      'remove',
      'revoke blob:mossgate/1',
    ]);
  });

  it('hands the browser the CSV, named', async () => {
    vi.useFakeTimers();
    const { links, blobs } = stubPage();
    downloadCsv('mossgate-revenue.csv', 'Month,Starter\nJan,120');
    assert.equal(links.length, 1);
    assert.equal(links[0].download, 'mossgate-revenue.csv');
    assert.equal(links[0].href, 'blob:mossgate/1');
    assert.equal(blobs.length, 1);
    assert.equal(blobs[0].type, 'text/csv');
    assert.equal(await blobs[0].text(), 'Month,Starter\nJan,120');
  });

  // The pages each had a copy of the helper; one keeps a fix in one place.
  // The blocks a visitor's copy holds have downloads of their own, so this
  // reads the template's own src/, as git tracks it.
  it("is the only code in the template's own src/ that makes or lets go of a file's address", () => {
    const touching = trackedTemplates(REPO)
      .filter(path => path.startsWith(SRC) && /\.tsx?$/.test(path))
      .filter(path => /ObjectURL/.test(readFileSync(join(REPO, path), 'utf8')))
      .map(path => path.slice(SRC.length));
    assert.deepEqual(touching, ['download.ts']);
  });
});

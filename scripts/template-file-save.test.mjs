/**
 * The file-save block (#2810), which every template and part saves a file
 * the app made through. A browser may read the file after the click that
 * starts its download returns, so letting go of its address too soon can
 * leave the download with nothing to read (#2777), and some browsers
 * download only from a link in the page. `saveFile` puts the link in the page
 * for the click and keeps the address a minute. Its browser test,
 * `templates/_blocks/file-save/test/browser.mjs`, saves real files in
 * Chromium; this suite holds the order under a stubbed document on every
 * run, and holds every other template and part to the block.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, it, vi } from 'vitest';
import { trackedTemplates } from './lib/templates.mjs';
import { saveFile } from '../templates/_blocks/file-save/src/index.ts';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const BLOCK = 'templates/_blocks/file-save/';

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
    return 'blob:file-save/1';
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

describe('saveFile', () => {
  it('clicks a link in the page, and keeps the address a minute', () => {
    vi.useFakeTimers();
    const { steps } = stubPage();
    saveFile('orders.csv', 'Order,Total\r\nA-1001,42.00\r\n', 'text/csv');
    // Nothing lets the address go while the click's task still runs.
    assert.deepEqual(steps, ['append', 'click', 'remove']);
    vi.advanceTimersByTime(59_999);
    assert.deepEqual(steps, ['append', 'click', 'remove']);
    vi.advanceTimersByTime(1);
    assert.deepEqual(steps, [
      'append',
      'click',
      'remove',
      'revoke blob:file-save/1',
    ]);
  });

  it('hands the browser the data, named and typed', async () => {
    vi.useFakeTimers();
    const { links, blobs } = stubPage();
    saveFile('visit.ics', 'BEGIN:VCALENDAR\r\n', 'text/calendar');
    assert.equal(links.length, 1);
    assert.equal(links[0].download, 'visit.ics');
    assert.equal(links[0].href, 'blob:file-save/1');
    assert.equal(blobs.length, 1);
    assert.equal(blobs[0].type, 'text/calendar');
    assert.equal(await blobs[0].text(), 'BEGIN:VCALENDAR\r\n');
  });
});

describe('the templates and parts', () => {
  // Four copies of this code drifted apart before the block (#2810). The
  // tell of a copy is a link given its download name in code, or an object
  // URL in a file that downloads. A link written in markup to a file the
  // template ships is no copy, nor is an object URL for an image preview.
  it('save a file through the file-save block, never by hand', () => {
    const byHand = trackedTemplates(REPO)
      .filter(path => /\.(m?[jt]sx?)$/.test(path) && !path.startsWith(BLOCK))
      .filter(path => {
        const code = readFileSync(join(REPO, path), 'utf8');
        return (
          /\.download\s*=(?!=)|setAttribute\(\s*['"]download['"]/.test(code) ||
          (/createObjectURL/.test(code) && /\bdownload\b/.test(code))
        );
      });
    assert.deepEqual(
      byHand,
      [],
      `${byHand.join(', ')} save a file by hand, setting a link's download; ` +
        "call saveFile from the file-save block (templates/_blocks/file-save) and name it in the manifest's blocks"
    );
  });
});

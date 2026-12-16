/**
 * The raster exporter, template-art/export.mjs: what it writes for a
 * template's exports, and when. Chromium is left out, since the docs tests
 * run without a browser: a stand-in renderer returns a PNG header of the size
 * asked for, which is all the image check reads of one. The last word on
 * what it writes is that check, scripts/lib/template-images.mjs, which each
 * test runs over the result.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, it } from 'vitest';
import {
  RECORD,
  checkTemplateImages,
  sha256,
} from '../../scripts/lib/template-images.mjs';
import {
  exportMethod,
  exportTemplate,
  parseArgs,
} from './template-art/export.mjs';

const ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90"><rect width="90" height="90"/></svg>\n';

const SOURCE_ENTRY = {
  path: 'design/icon.svg',
  sha256: sha256(ICON),
  origin: 'original',
  made: '2026-12-01',
  madeBy: 'Alex Smith, for this bestax template',
  method: 'Hand-written SVG: one square.',
  depicts: "A square, the site's icon on a home screen.",
  license: "MIT, under this template's LICENSE",
};

/** A PNG's signature and header for an image `width` by `height` pixels. */
function pngOf(width, height, tag = 0) {
  const size = Buffer.alloc(8);
  size.writeUInt32BE(width, 0);
  size.writeUInt32BE(height, 4);
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a0000000d', 'hex'),
    Buffer.from('IHDR', 'latin1'),
    size,
    Buffer.from([8, 6, 0, 0, 0, tag, 0, 0, 0]),
  ]);
}

let renders = 0;

/**
 * A stand-in for Chromium: a PNG header of the size asked for, which differs
 * from render to render as Chromium's bytes differ from machine to machine,
 * and the calls it took.
 */
function renderer() {
  const calls = [];
  return {
    calls,
    render: async (file, size, scale) => {
      calls.push({ file, size, scale });
      renders += 1;
      return pngOf(size.width * scale, size.height * scale, renders % 256);
    },
  };
}

const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

/** A checkout holding templates/demo with `files`, by default a recorded icon. */
function tree(
  files = {
    'design/icon.svg': ICON,
    [RECORD]: JSON.stringify({ template: 'demo', images: [SOURCE_ENTRY] }),
  }
) {
  const root = mkdtempSync(join(tmpdir(), 'template-export-'));
  roots.push(root);
  for (const [path, content] of Object.entries(files)) {
    const file = join(root, 'templates', 'demo', path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  return root;
}

const recordIn = root =>
  JSON.parse(readFileSync(join(root, 'templates/demo', RECORD), 'utf8'));

/** What the image check finds in `root`, once git tracks all of it. */
function problemsIn(root) {
  const git = (...args) =>
    execFileSync('git', ['-c', 'init.defaultBranch=main', '-C', root, ...args]);
  git('init', '--quiet');
  git('add', '--all');
  return checkTemplateImages(root);
}

const ADD = parseArgs([
  'demo',
  'design/icon.svg',
  'public/apple-touch-icon.png',
  '--scale',
  '2',
]);

describe('the command line', () => {
  it('re-exports a template, or adds one export to it', () => {
    assert.deepEqual(parseArgs(['demo']), { slug: 'demo', force: false });
    assert.deepEqual(parseArgs(['--force', 'demo']), {
      slug: 'demo',
      force: true,
    });
    assert.deepEqual(ADD, {
      slug: 'demo',
      source: 'design/icon.svg',
      out: 'public/apple-touch-icon.png',
      scale: 2,
      force: false,
    });
    assert.equal(parseArgs(['demo', 'design/a.svg', 'public/a.png']).scale, 1);
  });

  it('refuses anything else, with its usage', () => {
    for (const argv of [
      [],
      ['demo', 'design/a.svg'],
      ['demo', 'design/a.svg', 'public/a.png', 'extra'],
      ['demo', '--scale', '2'],
      ['demo', 'design/a.svg', 'public/a.png', '--force'],
      ['demo', '--quiet'],
    ]) {
      assert.throws(() => parseArgs(argv), /^Error: usage: export\.mjs/);
    }
  });
});

describe('exporting', () => {
  it('writes the PNG and its entry, which the image check passes', async () => {
    const root = tree();
    const { calls, render } = renderer();
    const written = await exportTemplate(ADD, {
      root,
      render,
      today: '2026-12-16',
    });
    assert.deepEqual(written, ['public/apple-touch-icon.png']);
    assert.deepEqual(calls, [
      {
        file: join(root, 'templates/demo/design/icon.svg'),
        size: { width: 90, height: 90 },
        scale: 2,
      },
    ]);
    const png = readFileSync(
      join(root, 'templates/demo/public/apple-touch-icon.png')
    );
    assert.deepEqual(recordIn(root).images, [
      SOURCE_ENTRY,
      {
        path: 'public/apple-touch-icon.png',
        sha256: sha256(png),
        origin: 'original',
        made: '2026-12-16',
        madeBy: SOURCE_ENTRY.madeBy,
        method: exportMethod('design/icon.svg', 2),
        depicts: SOURCE_ENTRY.depicts,
        license: SOURCE_ENTRY.license,
        exportOf: { path: 'design/icon.svg', sha256: sha256(ICON), scale: 2 },
      },
    ]);
    assert.deepEqual(problemsIn(root), []);
  });

  it('writes an export again only once it is out of date', async () => {
    const root = tree();
    await exportTemplate(ADD, {
      root,
      render: renderer().render,
      today: '2026-12-16',
    });
    const before = readFileSync(join(root, 'templates/demo', RECORD), 'utf8');

    const idle = renderer();
    assert.deepEqual(
      await exportTemplate(parseArgs(['demo']), { root, render: idle.render }),
      []
    );
    assert.equal(idle.calls.length, 0);
    assert.equal(
      readFileSync(join(root, 'templates/demo', RECORD), 'utf8'),
      before
    );

    // A source changed since: the export and its record follow it.
    const changed = ICON.replace('<rect', '<rect rx="9"');
    writeFileSync(join(root, 'templates/demo/design/icon.svg'), changed);
    const record = recordIn(root);
    record.images[0].sha256 = sha256(changed);
    writeFileSync(
      join(root, 'templates/demo', RECORD),
      JSON.stringify(record, null, 2)
    );
    const again = renderer();
    assert.deepEqual(
      await exportTemplate(parseArgs(['demo']), {
        root,
        render: again.render,
        today: '2026-12-17',
      }),
      ['public/apple-touch-icon.png']
    );
    const entry = recordIn(root).images[1];
    assert.equal(entry.exportOf.sha256, sha256(changed));
    assert.equal(entry.made, '2026-12-17');
    assert.deepEqual(problemsIn(root), []);
  });

  it('writes one again when its PNG is gone or changed, or with --force', async () => {
    const root = tree();
    await exportTemplate(ADD, {
      root,
      render: renderer().render,
      today: '2026-12-16',
    });
    const png = join(root, 'templates/demo/public/apple-touch-icon.png');
    const rerun = async argv => {
      const { calls, render } = renderer();
      await exportTemplate(parseArgs(argv), {
        root,
        render,
        today: '2026-12-18',
      });
      return calls.length;
    };
    rmSync(png);
    assert.equal(await rerun(['demo']), 1);
    writeFileSync(png, pngOf(180, 180, 99));
    assert.equal(await rerun(['demo']), 1);
    assert.equal(await rerun(['demo']), 0);
    assert.equal(await rerun(['demo', '--force']), 1);
  });

  it("writes each entry again from its source's, rendering none that is up to date", async () => {
    const root = tree();
    await exportTemplate(ADD, {
      root,
      render: renderer().render,
      today: '2026-12-16',
    });
    const png = readFileSync(
      join(root, 'templates/demo/public/apple-touch-icon.png')
    );
    const record = recordIn(root);
    record.images[0].depicts = 'A plain square.';
    writeFileSync(
      join(root, 'templates/demo', RECORD),
      JSON.stringify(record, null, 2)
    );
    const idle = renderer();
    assert.deepEqual(
      await exportTemplate(parseArgs(['demo']), {
        root,
        render: idle.render,
        today: '2026-12-20',
      }),
      []
    );
    assert.equal(idle.calls.length, 0);
    const entry = recordIn(root).images[1];
    assert.equal(entry.depicts, 'A plain square.');
    assert.equal(entry.made, '2026-12-16');
    assert.deepEqual(
      readFileSync(join(root, 'templates/demo/public/apple-touch-icon.png')),
      png
    );
    assert.deepEqual(problemsIn(root), []);
  });

  it("keeps an entry's date while its PNG is the same, and what it replaces", async () => {
    const root = tree();
    const same = async () => pngOf(180, 180);
    await exportTemplate(ADD, { root, render: same, today: '2026-12-16' });
    const record = recordIn(root);
    record.images[1].replaces = "apple-touch-icon.png, the original's icon.";
    writeFileSync(
      join(root, 'templates/demo', RECORD),
      JSON.stringify(record, null, 2)
    );
    await exportTemplate(parseArgs(['demo', '--force']), {
      root,
      render: same,
      today: '2026-12-20',
    });
    const entry = recordIn(root).images[1];
    assert.equal(entry.made, '2026-12-16');
    assert.equal(entry.replaces, "apple-touch-icon.png, the original's icon.");
  });
});

describe('what it refuses', () => {
  const refuses = async (root, options, pattern, render) => {
    await assert.rejects(
      exportTemplate(options, {
        root,
        render: render ?? renderer().render,
      }),
      pattern
    );
    assert.ok(
      !existsSync(join(root, 'templates/demo/public/apple-touch-icon.png'))
    );
  };

  it('a template with no record, or a source it has not recorded', async () => {
    await refuses(
      tree({ 'design/icon.svg': ICON }),
      ADD,
      /templates\/demo has no image-provenance\.json; draw the source and record it first/
    );
    await refuses(
      tree({
        'design/icon.svg': ICON,
        [RECORD]: JSON.stringify({ template: 'demo', images: [] }),
      }),
      ADD,
      /its source design\/icon\.svg needs to be in the folder with an entry in image-provenance\.json/
    );
    await refuses(
      tree({
        [RECORD]: JSON.stringify({ template: 'demo', images: [SOURCE_ENTRY] }),
      }),
      ADD,
      /its source design\/icon\.svg needs to be in the folder/
    );
  });

  it('a source changed since its entry was written', async () => {
    await refuses(
      tree({
        'design/icon.svg': ICON.replace('<rect', '<rect rx="9"'),
        [RECORD]: JSON.stringify({ template: 'demo', images: [SOURCE_ENTRY] }),
      }),
      ADD,
      /its source design\/icon\.svg has changed since its entry was written; write that entry anew first/
    );
  });

  it('a source with no size in whole pixels', async () => {
    const unsized = '<svg xmlns="http://www.w3.org/2000/svg" width="100%"/>';
    await refuses(
      tree({
        'design/icon.svg': unsized,
        [RECORD]: JSON.stringify({
          template: 'demo',
          images: [{ ...SOURCE_ENTRY, sha256: sha256(unsized) }],
        }),
      }),
      ADD,
      /design\/icon\.svg declares no width and height in whole pixels/
    );
  });

  it('an export the image check would refuse, before it renders', async () => {
    const { calls, render } = renderer();
    await refuses(
      tree(),
      { ...ADD, out: 'design/apple-touch-icon.png', scale: 9 },
      /an export is a \.png outside design\/[\s\S]*`exportOf\.scale` must be a whole number from 1 to 4/,
      render
    );
    assert.equal(calls.length, 0);
  });

  it('a path outside the template, or none', async () => {
    for (const options of [
      { ...ADD, out: '../escape.png' },
      { ...ADD, source: '../../design/icon.svg' },
    ]) {
      await refuses(
        tree(),
        options,
        /an export and its source are files in templates\/demo, each named by its path from there/
      );
    }
    const unnamed = {
      ...SOURCE_ENTRY,
      path: 'public/apple-touch-icon.png',
      exportOf: { sha256: sha256(ICON), scale: 1 },
    };
    await refuses(
      tree({
        'design/icon.svg': ICON,
        [RECORD]: JSON.stringify({
          template: 'demo',
          images: [SOURCE_ENTRY, unnamed],
        }),
      }),
      parseArgs(['demo', '--force']),
      /an export and its source are files in templates\/demo/
    );
  });

  it('every export, when one of them fails, leaving the folder as it was', async () => {
    const root = tree();
    const add = out => ({ ...ADD, out });
    await exportTemplate(add('public/a.png'), {
      root,
      render: renderer().render,
      today: '2026-12-16',
    });
    await exportTemplate(add('public/b.png'), {
      root,
      render: renderer().render,
      today: '2026-12-16',
    });
    const record = recordIn(root);
    record.images[2].exportOf.scale = 9;
    const text = JSON.stringify(record, null, 2);
    writeFileSync(join(root, 'templates/demo', RECORD), text);
    rmSync(join(root, 'templates/demo/public/a.png'));
    const { calls, render } = renderer();
    await assert.rejects(
      exportTemplate(parseArgs(['demo', '--force']), { root, render }),
      /"public\/b\.png": `exportOf\.scale` must be a whole number/
    );
    assert.equal(calls.length, 1);
    assert.ok(!existsSync(join(root, 'templates/demo/public/a.png')));
    assert.equal(
      readFileSync(join(root, 'templates/demo', RECORD), 'utf8'),
      text
    );
  });

  it('a render of the wrong size', async () => {
    await refuses(
      tree(),
      ADD,
      /"public\/apple-touch-icon\.png": the render is 1x1, not 180x180/,
      async () => pngOf(1, 1)
    );
    await refuses(tree(), ADD, /the render is no PNG, not 180x180/, async () =>
      Buffer.from('nope')
    );
  });
});

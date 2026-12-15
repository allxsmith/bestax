/**
 * The scene library, templates/_scenes (scripts/lib/template-scenes.mjs says
 * what it is): every scene's reference picture is what its code draws, byte
 * for byte, and its record says so; every scene is an image with a plain
 * label, draws from its seed alone, holds still when asked, and paints only
 * with what it defines. The kit's arithmetic is checked here too, since the
 * bytes rest on it.
 */
import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'vitest';

import { main as drawMain } from './draw-scenes.mjs';
import { decodeXml, sha256, svgReferences } from './lib/template-images.mjs';
import {
  CACHE_DAYS,
  LICENSE,
  MADE_BY,
  SCENES_DIR,
  codeProblems,
  compileFile,
  componentName,
  drawReference,
  drawScene,
  isKit,
  loadScene,
  method,
  paletteWords,
  pruneCache,
  pictureScenes,
  readBlock,
  recordProblems,
  referencePath,
  renderScene,
  resolveSpecifier,
  sceneFolders,
  shippedSources,
  sourceProblems,
} from './lib/template-scenes.mjs';
import { mix, shade } from '../templates/_scenes/scene-kit/src/color.ts';
import { cos, n, sin } from '../templates/_scenes/scene-kit/src/numbers.ts';
import {
  blob,
  roundRect,
  smooth,
} from '../templates/_scenes/scene-kit/src/paths.ts';
import { random, scatter } from '../templates/_scenes/scene-kit/src/random.ts';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const SCENES = pictureScenes(REPO);

/** The ids a drawing defines, and the ids it paints or points with. */
function idsOf(svg) {
  const defined = [...svg.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  const used = [
    ...[...svg.matchAll(/url\(#([^)]+)\)/g)].map(m => m[1]),
    ...[...svg.matchAll(/\shref="#([^"]+)"/g)].map(m => m[1]),
  ];
  return { defined, used };
}

/**
 * The classes a drawing's own motion rules move with a transform: each
 * selector's last class whose animation's keyframes set `transform`.
 */
function movedClasses(svg) {
  const css = /<style>([^<]*)<\/style>/.exec(svg)?.[1] ?? '';
  const moving = new Set();
  for (const [, name, body] of css.matchAll(
    /@keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})*)\}/g
  )) {
    if (body.includes('transform')) moving.add(name);
  }
  const classes = new Set();
  for (const [, selector, name] of css.matchAll(
    /([^{}]+)\{animation:([\w-]+)/g
  )) {
    const last = /\.([\w-]+)$/.exec(selector.trim())?.[1];
    if (last && moving.has(name)) classes.add(last);
  }
  return classes;
}

/** A copy of the library's kit and one scene in a fresh checkout-like folder. */
function fixture(scene = 'key-shield') {
  const root = mkdtempSync(join(tmpdir(), 'scenes-'));
  for (const name of ['scene-kit', scene]) {
    cpSync(
      join(REPO, SCENES_DIR, name, 'src'),
      join(root, SCENES_DIR, name, 'src'),
      {
        recursive: true,
      }
    );
    cpSync(
      join(REPO, SCENES_DIR, name, 'block.json'),
      join(root, SCENES_DIR, name, 'block.json')
    );
  }
  return root;
}

describe('the scene library', () => {
  it('has the kit and at least one scene, each a folder with a block.json', () => {
    const folders = sceneFolders(REPO);
    assert.ok(folders.includes('scene-kit'));
    assert.ok(SCENES.length > 0);
    for (const name of folders) {
      const block = readBlock(REPO, name);
      assert.ok(
        block.title && block.description,
        `${name}/block.json needs a title and a description`
      );
      if (!isKit(name)) {
        assert.deepEqual(
          block.scenes,
          ['scene-kit'],
          `${name} draws with the kit, so its block.json names it`
        );
      }
      if (block.mascot !== undefined) {
        assert.deepEqual(
          Object.keys(block.mascot).sort(),
          ['label', 'says'],
          `${name}/block.json: a mascot gives its button's label and what it says`
        );
        assert.ok(block.mascot.label.trim() && block.mascot.says.trim(), name);
      }
    }
  });

  it('keeps every source to arithmetic that draws the same bytes everywhere', () => {
    assert.deepEqual(sourceProblems(REPO), []);
  });

  for (const name of SCENES) {
    describe(name, () => {
      it('ships its reference picture as its code draws it, byte for byte', async () => {
        const file = readFileSync(
          join(REPO, SCENES_DIR, name, referencePath(name)),
          'utf8'
        );
        assert.ok(
          file === (await drawReference(REPO, name)),
          `${SCENES_DIR}/${name}/${referencePath(name)} differs from what its code draws; ` +
            `run pnpm draw:scenes ${name}`
        );
      });

      it('records its picture as drawn by its own code', () => {
        const file = readFileSync(
          join(REPO, SCENES_DIR, name, referencePath(name)),
          'utf8'
        );
        assert.deepEqual(recordProblems(REPO, name, file), []);
      });

      it('is an image labelled with its description, which a template can change', async () => {
        const svg = await renderScene(REPO, name);
        const root = /^<svg [^>]*>/.exec(svg)[0];
        assert.match(root, /\srole="img"/);
        const label = /\saria-label="([^"]*)"/.exec(root)?.[1] ?? '';
        assert.equal(
          decodeXml(label),
          readBlock(REPO, name).description,
          `${name}'s default label is its block.json description, one sentence for both`
        );
        assert.match(
          await renderScene(REPO, name, { label: 'Our clinic' }),
          /^<svg [^>]*aria-label="Our clinic"/
        );
      });

      it('describes what it shows in words true in every palette', () => {
        assert.deepEqual(paletteWords(readBlock(REPO, name).description), []);
      });

      it('draws the same bytes from the same seed, and others from another', async () => {
        const once = await renderScene(REPO, name, { seed: 7 });
        assert.equal(await renderScene(REPO, name, { seed: 7 }), once);
        assert.notEqual(await renderScene(REPO, name, { seed: 8 }), once);
      });

      it('holds still: its motion stops under reduced motion, and `still` leaves it out', async () => {
        const moving = await renderScene(REPO, name);
        assert.match(
          moving,
          /@media \(prefers-reduced-motion:reduce\)\{\.bxs,\.bxs \*\{animation:none!important/
        );
        const still = await renderScene(REPO, name, { still: true });
        assert.doesNotMatch(still, /<style|@keyframes/);
        assert.match(still, /^<svg [^>]*role="img"/);
      });

      it('paints only with ids it defines, and draws nothing from outside itself', async () => {
        const svg = await renderScene(REPO, name);
        const { defined, used } = idsOf(svg);
        assert.deepEqual(
          defined.filter((id, i) => defined.indexOf(id) !== i),
          [],
          'an id defined twice'
        );
        assert.deepEqual(
          used.filter(id => !defined.includes(id)),
          [],
          'a url(#id) with no such id'
        );
        assert.ok(
          defined.every(id => id.startsWith(`${name}-`)),
          'every id starts with its prefix'
        );
        assert.deepEqual(svgReferences(svg), []);
      });

      it('keeps its ids apart from another copy of itself on the page', async () => {
        const a = idsOf(
          await renderScene(REPO, name, { idPrefix: 'one' })
        ).defined;
        const b = idsOf(
          await renderScene(REPO, name, { idPrefix: 'two' })
        ).defined;
        assert.deepEqual(
          a.filter(id => b.includes(id)),
          []
        );
      });

      it('fills a box of another shape when told to cover it', async () => {
        const contain = await renderScene(REPO, name);
        assert.match(contain, /preserveAspectRatio="xMidYMid meet"/);
        assert.match(contain, /^<svg [^>]*style="[^"]*height:auto/);
        const cover = await renderScene(REPO, name, { fit: 'cover' });
        assert.match(cover, /preserveAspectRatio="xMidYMid slice"/);
        assert.match(cover, /^<svg [^>]*style="[^"]*height:100%/);
      });

      it('moves nothing its own transform places, so motion never undoes the layout', async () => {
        const svg = await renderScene(REPO, name);
        const moved = movedClasses(svg);
        assert.ok(moved.size > 0, 'the motion rules were read');
        for (const [tag] of svg.matchAll(/<[a-zA-Z]+\s[^>]*>/g)) {
          const classes = /\sclass="([^"]*)"/.exec(tag)?.[1].split(' ') ?? [];
          const animated = classes.filter(c => moved.has(c));
          assert.ok(
            animated.length === 0 || !/\stransform="/.test(tag),
            `${animated.join(' ')} animates a transform on an element its own ` +
              `transform attribute places, which the animation replaces: ${tag.slice(0, 120)}`
          );
        }
      });

      it('prints every number to two decimals at most, whatever the seed or palette', async () => {
        for (const seed of [1, 2, 3, 4, 5]) {
          for (const palette of [undefined, 'dusk', 'day']) {
            const svg = (
              await renderScene(REPO, name, { seed, palette })
            ).replace(/<style>[^<]*<\/style>/, '');
            assert.deepEqual(
              svg.match(/\d\.\d{3,}/g) ?? [],
              [],
              `seed ${seed}, palette ${palette ?? 'its own'}`
            );
          }
        }
      });
    });
  }
});

describe('the scene kit', () => {
  it('gives the same stream from the same seed, in [0, 1), and another from another', () => {
    const a = random(42);
    const b = random(42);
    const c = random(43);
    const first = Array.from({ length: 200 }, () => a());
    assert.deepEqual(
      Array.from({ length: 200 }, () => b()),
      first
    );
    assert.notDeepEqual(
      Array.from({ length: 200 }, () => c()),
      first
    );
    assert.ok(first.every(x => x >= 0 && x < 1));
    // Spread over the range rather than bunched.
    const low = first.filter(x => x < 0.5).length;
    assert.ok(low > 70 && low < 130, `${low} of 200 below a half`);
  });

  it('scatters within its box, apart, and clear of what it must avoid', () => {
    const box = { x: 10, y: 20, width: 300, height: 200 };
    const avoid = x => x < 100;
    const specks = scatter(5, 40, box, { avoid, spacing: 12, r: [1, 2] });
    assert.ok(specks.length > 20);
    for (const s of specks) {
      assert.ok(s.x >= 100 && s.x <= 310 && s.y >= 20 && s.y <= 220);
      assert.ok(s.r >= 1 && s.r <= 2);
    }
    for (let i = 0; i < specks.length; i++) {
      for (let j = i + 1; j < specks.length; j++) {
        const dx = specks[i].x - specks[j].x;
        const dy = specks[i].y - specks[j].y;
        // Rounding to two decimals can bring two a hair closer.
        assert.ok(dx * dx + dy * dy >= 11.9 * 11.9);
      }
    }
    assert.deepEqual(
      scatter(5, 40, box, { avoid, spacing: 12, r: [1, 2] }),
      specks
    );
  });

  it('keeps sin and cos within a hair of the engine, from arithmetic alone', () => {
    for (let x = -20; x <= 20; x += 0.37) {
      assert.ok(Math.abs(sin(x) - Math.sin(x)) < 1e-8, `sin(${x})`);
      assert.ok(Math.abs(cos(x) - Math.cos(x)) < 1e-8, `cos(${x})`);
    }
  });

  it('prints every number to two decimals', () => {
    assert.equal(n(1.23456), 1.23);
    assert.equal(n(-0.001), 0);
    assert.equal(Object.is(n(-0.001), -0), false);
    assert.equal(String(n(0.1 + 0.2)), '0.3');
  });

  it('draws smooth paths through its points', () => {
    assert.equal(smooth([[0, 0]]), '');
    assert.equal(
      smooth([
        [0, 0],
        [10, 0],
      ]),
      'M0 0C1.67 0 8.33 0 10 0'
    );
    assert.match(
      smooth(
        [
          [0, 0],
          [10, 0],
          [5, 8],
        ],
        { closed: true }
      ),
      /^M0 0(C[-\d. ]+){3}Z$/
    );
    assert.match(blob(0, 0, 10, 5, [0, 0.1, 0, 0.1]), /^M10 0C.*Z$/);
    assert.equal(
      roundRect(0, 0, 20, 10, 50),
      'M5 0H15Q20 0 20 5V5Q20 10 15 10H5Q0 10 0 5V5Q0 0 5 0Z'
    );
  });
});

describe('loading the library', () => {
  it('names a scene component after its folder, and a kit by its suffix', () => {
    assert.equal(componentName('city-skyline'), 'CitySkyline');
    assert.equal(componentName('key-shield'), 'KeyShield');
    assert.equal(isKit('scene-kit'), true);
    assert.equal(isKit('key-shield'), false);
  });

  it("resolves an import as a visitor's copy of src/scenes/ does", () => {
    const files = new Map([
      ['scene-kit/index.ts', ''],
      ['scene-kit/numbers.ts', ''],
      ['scene-kit/frame.tsx', ''],
      ['key-shield/index.tsx', ''],
    ]);
    assert.equal(
      resolveSpecifier(files, 'key-shield/index.tsx', '../scene-kit'),
      'scene-kit/index.ts'
    );
    assert.equal(
      resolveSpecifier(files, 'scene-kit/index.ts', './numbers'),
      'scene-kit/numbers.ts'
    );
    assert.equal(
      resolveSpecifier(files, 'scene-kit/index.ts', './frame.tsx'),
      'scene-kit/frame.tsx'
    );
    assert.equal(
      resolveSpecifier(files, 'key-shield/index.tsx', '../nowhere'),
      null
    );
  });

  it('points each import at the compiled file, and refuses one that leads nowhere', () => {
    const files = new Map([
      [
        'scene-kit/index.ts',
        "export { n } from './numbers';\nexport type { P } from './types';",
      ],
      ['scene-kit/numbers.ts', 'export const n = (x: number) => x;'],
      [
        'key-shield/index.tsx',
        "import { n } from '../scene-kit';\nexport const K = () => <svg data-n={n(1)} />;",
      ],
      [
        'bad/index.tsx',
        "import { n } from '../scene-kits';\nexport const B = n;",
      ],
    ]);
    // The type-only export is gone before its import would be resolved.
    assert.equal(
      compileFile(files, 'scene-kit/index.ts'),
      "export { n } from './numbers.mjs';\n"
    );
    const scene = compileFile(files, 'key-shield/index.tsx');
    assert.match(scene, /from '\.\.\/scene-kit\/index\.mjs'/);
    assert.match(scene, /from "react\/jsx-runtime"/);
    assert.throws(
      () => compileFile(files, 'bad/index.tsx'),
      /templates\/_scenes\/bad\/src\/index\.tsx imports "\.\.\/scene-kits", which resolves to no file/
    );
  });

  it("lays out the source as a visitor gets it, under each scene's name", () => {
    const files = shippedSources(REPO);
    assert.ok(files.has('scene-kit/index.ts'));
    for (const name of SCENES) assert.ok(files.has(`${name}/index.tsx`), name);
  });

  it('names what is wrong with a scene that has no entry or the wrong export', async () => {
    const root = fixture();
    try {
      rmSync(join(root, SCENES_DIR, 'key-shield', 'src', 'index.tsx'));
      await assert.rejects(
        loadScene(root, 'key-shield'),
        /key-shield\/src\/index\.tsx is missing/
      );
      writeFileSync(
        join(root, SCENES_DIR, 'key-shield', 'src', 'index.tsx'),
        'export const Shield = () => null;\n'
      );
      await assert.rejects(
        loadScene(root, 'key-shield'),
        /exports no KeyShield/
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('finds the arithmetic a source must not use, outside its comments', () => {
    const root = fixture();
    try {
      const file = join(root, SCENES_DIR, 'key-shield', 'src', 'index.tsx');
      writeFileSync(
        file,
        '// Math.random() is fine in a comment.\n' +
          '/** So is Math.sin(x) ** 2 */\n' +
          'export const a = Math.random() + Math.sin(1) + Math.pow(2, 3) + 2 ** 3;\n' +
          "export const url = 'http://www.w3.org/2000/svg';\n"
      );
      const problems = sourceProblems(root);
      assert.equal(problems.length, 3);
      assert.match(
        problems[0],
        /key-shield\/src\/index\.tsx calls Math\.random/
      );
      assert.match(problems[1], /uses Math\.pow, Math\.sin/);
      assert.match(problems[2], /uses \*\*/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('the arithmetic a source may use', () => {
  it('reads the code itself, so comments and strings neither hide nor fake a call', () => {
    assert.deepEqual(
      codeProblems(
        'x.tsx',
        '// Math.random() and 2 ** 3 in a comment\n' +
          "const d = 'M0 0//x Math.sin(1)' + Math.cos(a);\n" +
          'let k = 2; k **= 2;\n' +
          "const s = Math['sin'](1); const { tan } = Math;\n" +
          'const r = Math.random() + Math.sqrt(2) + Math.round(1.5);\n'
      ),
      [
        'calls Math.random; take each choice from a seed',
        "uses Math.cos, which an engine may round differently; use the kit's sin and cos, and plain arithmetic",
        'uses **; multiply instead',
        'reaches Math other than as Math.<name>, which this check cannot follow; ' +
          'call Math.sqrt, Math.round and the rest by name',
      ]
    );
    assert.deepEqual(
      codeProblems('ok.ts', 'export const a = Math.sqrt(2) * 2;'),
      []
    );
  });
});

describe('mixing colors', () => {
  it('reads #rrggbb and #rgb, and refuses any other way of writing a color', () => {
    assert.equal(mix('#000000', '#ffffff', 0.5), '#808080');
    assert.equal(mix('#fff', '#000', 0.25), '#bfbfbf');
    assert.equal(shade('#ABCDEF', 0), '#abcdef');
    assert.throws(
      () => shade('hsl(36 90% 60%)', 0.2),
      /written #rrggbb or #rgb, not hsl\(36 90% 60%\)/
    );
    assert.throws(() => mix('#ff', '#000', 0.5), /not #ff/);
  });
});

describe('the compile cache', () => {
  it('removes the copies an edit left behind once they are old, and keeps the rest', () => {
    const cache = mkdtempSync(join(tmpdir(), 'scene-cache-'));
    try {
      for (const name of ['old', 'new']) mkdirSync(join(cache, name));
      const now = Date.now();
      const old = new Date(now - (CACHE_DAYS + 1) * 86400000);
      utimesSync(join(cache, 'old'), old, old);
      pruneCache(cache, now);
      assert.deepEqual(readdirSync(cache), ['new']);
      pruneCache(join(cache, 'missing'), now);
    } finally {
      rmSync(cache, { recursive: true, force: true });
    }
  });
});

describe('the words a description may use', () => {
  it('finds colors and the time of day, as whole words only', () => {
    assert.deepEqual(
      paletteWords('A Teal chair at night, under a red-and-gold lamp'),
      ['gold', 'night', 'red', 'teal']
    );
    assert.deepEqual(paletteWords('A daydream of reddish sundays'), []);
  });
});

describe('drawing the library', () => {
  it('writes the reference picture and its record, and keeps the date while the picture stands', async () => {
    const root = fixture();
    try {
      const lines = [];
      await drawMain([], { root, log: line => lines.push(line) });
      assert.deepEqual(lines, ['key-shield: drawn']);
      const folder = join(root, SCENES_DIR, 'key-shield');
      const svg = readFileSync(
        join(folder, referencePath('key-shield')),
        'utf8'
      );
      const record = JSON.parse(
        readFileSync(join(folder, 'image-provenance.json'), 'utf8')
      );
      assert.deepEqual(record, {
        scene: 'key-shield',
        images: [
          {
            path: 'test/key-shield.svg',
            sha256: sha256(svg),
            origin: 'original',
            made: record.images[0].made,
            madeBy: MADE_BY,
            method: method('key-shield'),
            depicts: readBlock(root, 'key-shield').description,
            license: LICENSE,
          },
        ],
      });
      assert.deepEqual(recordProblems(root, 'key-shield', svg), []);

      // Drawn again on a later day, an unchanged picture keeps its date.
      assert.equal(await drawScene(root, 'key-shield', '2099-01-01'), false);
      const again = JSON.parse(
        readFileSync(join(folder, 'image-provenance.json'), 'utf8')
      );
      assert.equal(again.images[0].made, record.images[0].made);

      // A picture changed by hand fails its record, and drawing puts back
      // what the code draws, which is still the picture the record dates.
      const other = svg.replace('role="img"', 'role="img" data-x="1"');
      assert.match(
        recordProblems(root, 'key-shield', other).join('\n'),
        /recorded sha256 is not/
      );
      writeFileSync(join(folder, referencePath('key-shield')), other);
      assert.equal(await drawScene(root, 'key-shield', '2099-01-01'), true);
      const restored = JSON.parse(
        readFileSync(join(folder, 'image-provenance.json'), 'utf8')
      );
      assert.equal(restored.images[0].made, record.images[0].made);
      assert.equal(
        readFileSync(join(folder, referencePath('key-shield')), 'utf8'),
        svg
      );

      // A change to the code is a new picture, dated the day it is drawn.
      const source = join(folder, 'src', 'index.tsx');
      const code = readFileSync(source, 'utf8');
      assert.match(code, /seed = 1,/);
      writeFileSync(source, code.replace('seed = 1,', 'seed = 2,'));
      assert.equal(await drawScene(root, 'key-shield', '2099-01-01'), true);
      const redrawn = JSON.parse(
        readFileSync(join(folder, 'image-provenance.json'), 'utf8')
      );
      assert.equal(redrawn.images[0].made, '2099-01-01');
      assert.notEqual(redrawn.images[0].sha256, record.images[0].sha256);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('refuses a scene name it does not have', async () => {
    const root = fixture();
    try {
      await assert.rejects(
        drawMain(['nope'], { root, log: () => {} }),
        /no scene called nope.*the scenes are key-shield/
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('runs from the command line, and exits 1 naming a scene it does not have', () => {
    const run = spawnSync(
      process.execPath,
      [join(REPO, 'scripts', 'draw-scenes.mjs'), 'no-such-scene'],
      { encoding: 'utf8' }
    );
    assert.equal(run.status, 1);
    assert.match(
      run.stderr,
      /no scene called no-such-scene in templates\/_scenes/
    );
  });

  it('names each way a record can be wrong', () => {
    const root = fixture();
    try {
      const folder = join(root, SCENES_DIR, 'key-shield');
      const at = file =>
        writeFileSync(join(folder, 'image-provenance.json'), file);
      assert.match(
        recordProblems(root, 'key-shield', '')[0],
        /image-provenance\.json is missing/
      );
      at('{');
      assert.match(recordProblems(root, 'key-shield', '')[0], /not valid JSON/);
      at(JSON.stringify({ scene: 'other', images: [] }));
      assert.deepEqual(recordProblems(root, 'key-shield', ''), [
        `${SCENES_DIR}/key-shield/image-provenance.json: \`scene\` must be "key-shield", its folder's name`,
        `${SCENES_DIR}/key-shield/image-provenance.json must hold one entry, for test/key-shield.svg`,
      ]);
      at(
        JSON.stringify({
          scene: 'key-shield',
          images: [
            {
              path: 'test/key-shield.svg',
              sha256: sha256('x'),
              origin: 'original',
              made: '2026-12-15',
              madeBy: MADE_BY,
              method: 'By hand.',
              depicts: 'Something else.',
              license: LICENSE,
            },
          ],
        })
      );
      const problems = recordProblems(root, 'key-shield', 'x');
      assert.equal(problems.length, 2);
      assert.match(problems[0], /`method` must name the scene's own code/);
      assert.match(problems[1], /`depicts` must be block\.json's description/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

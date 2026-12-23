/**
 * The scene library, templates/_scenes (scripts/lib/template-scenes.mjs says
 * what it is): every scene's reference picture is what its code draws, byte
 * for byte, and its record says so; every scene is an image with a plain
 * label, draws from its seed alone, holds still when asked, and paints only
 * with what it defines. A scene with kinds is held to all of that for each
 * kind, which a fixture scene proves. The kit's arithmetic is checked here
 * too, since the bytes rest on it.
 */
import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import {
  appendFileSync,
  cpSync,
  existsSync,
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
import { createElement, isValidElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, describe, it } from 'vitest';

import { main as drawMain } from './draw-scenes.mjs';
import { fixtureRepo, stage } from './lib/template-fixture.mjs';
import {
  checkTemplateImages,
  decodeXml,
  sha256,
  svgReferences,
} from './lib/template-images.mjs';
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
  loadScene,
  method,
  paletteWords,
  pruneCache,
  pictureScenes,
  readScene,
  readScenes,
  referencePath,
  renderScene,
  resolveSpecifier,
  sceneRecordProblems,
  shippedSources,
  sourceProblems,
  stalePictures,
} from './lib/template-scenes.mjs';
import { isKit, scenePictures } from './lib/templates.mjs';
import { mix, shade } from '../templates/_scenes/scene-kit/src/color.ts';
import { kindOf } from '../templates/_scenes/scene-kit/src/frame.tsx';
import { SceneButton } from '../templates/_scenes/scene-kit/src/SceneButton.tsx';
import { cos, n, sin } from '../templates/_scenes/scene-kit/src/numbers.ts';
import {
  blob,
  roundRect,
  smooth,
} from '../templates/_scenes/scene-kit/src/paths.ts';
import { random, scatter } from '../templates/_scenes/scene-kit/src/random.ts';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const PARTS = readScenes(REPO);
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

/** Each selector of a drawing's own motion rules, keyframes left out. */
function motionSelectors(svg) {
  const css = (/<style>([^<]*)<\/style>/.exec(svg)?.[1] ?? '')
    .replace(/@keyframes [\w-]+\{(?:[^{}]*\{[^{}]*\})*\}/g, '')
    .replace(/@media[^{]*\{/g, '');
  return [...css.matchAll(/([^{}]+)\{/g)].flatMap(m =>
    m[1].split(',').map(selector => selector.trim())
  );
}

/** The classes a moving scene's root carries, over the whole library. */
const ROOT_CLASSES = new Set(['bxs', ...SCENES.map(name => `bxs-${name}`)]);

/**
 * A fixture repository holding the library's kit and one scene as git tracks
 * them here, staged, so the reader reads it as it reads the repo.
 */
function fixture(scene = 'key-shield') {
  const root = fixtureRepo();
  for (const name of ['scene-kit', scene]) {
    const { dir, files } = readScene(REPO, name, PARTS);
    for (const file of files) {
      if (file !== 'block.json' && !file.startsWith('src/')) continue;
      mkdirSync(dirname(join(root, dir, file)), { recursive: true });
      cpSync(join(REPO, dir, file), join(root, dir, file));
    }
  }
  // A line no other fixture has, so the library compiles afresh for each
  // one rather than loading a copy an earlier run left in the cache.
  appendFileSync(
    join(root, SCENES_DIR, 'scene-kit', 'src', 'index.ts'),
    `// fixture ${process.pid} ${process.hrtime.bigint()}\n`
  );
  stage(root);
  return root;
}

/** The two kinds of the fixture scene, each with what it shows. */
const SHAPE_KINDS = {
  ring: 'A ring among small lights.',
  tile: 'A tile among small lights.',
};

/**
 * A scene with kinds, written for these tests rather than kept in the
 * library: a ring or a tile among seeded lights, drawn with the kit.
 */
const SHAPES = {
  'block.json': `${JSON.stringify({
    $schema: '../../block.schema.json',
    title: 'Shapes',
    description: SHAPE_KINDS.ring,
    scenes: ['scene-kit'],
    kinds: SHAPE_KINDS,
  })}\n`,
  'src/index.tsx': [
    'import {',
    '  Field,',
    '  Linear,',
    '  SceneFrame,',
    '  Stars,',
    '  kindOf,',
    '  paletteFor,',
    '  useSceneIds,',
    '  type SceneProps,',
    "} from '../scene-kit';",
    '',
    `const KINDS = ${JSON.stringify(SHAPE_KINDS)};`,
    '',
    'export interface ShapesProps extends SceneProps {',
    '  kind?: keyof typeof KINDS;',
    '}',
    '',
    'export function Shapes(props: ShapesProps) {',
    '  const kind = kindOf(KINDS, props.kind);',
    '  const { seed = 1, label = KINDS[kind] } = props;',
    "  const ids = useSceneIds('shapes', props.idPrefix);",
    "  const p = paletteFor(props, 'night');",
    '  return (',
    '    <SceneFrame {...props} name="shapes" width={200} height={100} label={label}>',
    '      <defs>',
    "        <Linear id={ids.id('shape')} stops={[[0, p.warm], [1, p.glow]]} />",
    '      </defs>',
    '      <Field ids={ids} palette={p} width={200} height={100} />',
    '      <Stars',
    '        seed={seed}',
    '        count={14}',
    '        box={{ x: 8, y: 8, width: 184, height: 84 }}',
    '        palette={p}',
    '      />',
    '      <g className="bxs-bob">',
    "        {kind === 'ring' ? (",
    '          <circle cx={100} cy={50} r={24} fill="none" stroke={ids.url(\'shape\')} strokeWidth={8} />',
    '        ) : (',
    "          <rect x={76} y={26} width={48} height={48} fill={ids.url('shape')} />",
    '        )}',
    '      </g>',
    '    </SceneFrame>',
    '  );',
    '}',
    '',
  ].join('\n'),
};

/**
 * A fixture repository holding the kit, key-shield and the fixture scene with
 * kinds, `shapes`, staged and not yet drawn.
 */
function kindsFixture() {
  const root = fixture();
  for (const [file, text] of Object.entries(SHAPES)) {
    const path = join(root, SCENES_DIR, 'shapes', file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
  stage(root);
  return root;
}

/** Calls the component `type` twice, as StrictMode does, and draws the second. */
function Twice({ type, given }) {
  type(given);
  return twice(type(given));
}

/** The tree `node` with every component in it called twice. */
function twice(node) {
  if (Array.isArray(node)) return node.map(twice);
  if (!isValidElement(node)) return node;
  const { type, props, key } = node;
  return typeof type === 'function'
    ? createElement(Twice, { type, given: props, key })
    : createElement(type, { ...props, key, children: twice(props.children) });
}

/**
 * Holds one picture of the scene `name` in the checkout at `root`, whose
 * scenes are `parts`, to what every scene's picture is held to. `picture` is
 * one of scenePictures', and `props` draws it.
 */
function holdsPicture(root, parts, name, { path, depicts, kind, props }) {
  const draw = (more = {}) => renderScene(root, name, { ...props, ...more });

  it('ships its reference picture as its code draws it, byte for byte', async () => {
    const file = readFileSync(join(root, SCENES_DIR, name, path), 'utf8');
    assert.ok(
      file === (await drawReference(root, name, props)),
      `${SCENES_DIR}/${name}/${path} differs from what its code draws; ` +
        `run pnpm draw:scenes ${name}`
    );
  });

  it('is an image labelled with its description, which a template can change', async () => {
    const tag = /^<svg [^>]*>/.exec(await draw())[0];
    assert.match(tag, /\srole="img"/);
    const label = /\saria-label="([^"]*)"/.exec(tag)?.[1] ?? '';
    assert.equal(
      decodeXml(label),
      depicts,
      kind === undefined
        ? `${name}'s default label is its block.json description, one sentence for both`
        : `${name}'s default label for ${kind} is the sentence its block.json's kinds give it`
    );
    assert.match(
      await draw({ label: 'Our clinic' }),
      /^<svg [^>]*aria-label="Our clinic"/
    );
    // No label given is the default, not decoration.
    assert.equal(await draw({ label: undefined }), await draw());
  });

  it('is hidden from screen readers when its label is empty, as decoration', async () => {
    const tag = /^<svg [^>]*>/.exec(await draw({ label: '' }))[0];
    assert.match(tag, /\saria-hidden="true"/);
    assert.doesNotMatch(tag, /\s(?:role|aria-label)=/);
  });

  it('describes what it shows in words true in every palette', () => {
    assert.deepEqual(paletteWords(depicts), []);
  });

  it('draws the same bytes from the same seed, and others from another', async () => {
    const once = await draw({ seed: 7 });
    assert.equal(await draw({ seed: 7 }), once);
    assert.notEqual(await draw({ seed: 8 }), once);
  });

  it('draws the same bytes when React calls its components twice, as StrictMode does', async () => {
    const scene = await loadScene(root, name);
    const given = { idPrefix: name, ...props };
    assert.equal(
      renderToStaticMarkup(twice(createElement(scene, given))),
      await draw(),
      'a component draws from a random stream made outside it; give it a seed and its own stream'
    );
  });

  it('holds still: its motion stops under reduced motion, and `still` leaves it out', async () => {
    const moving = await draw();
    assert.match(
      moving,
      /@media \(prefers-reduced-motion:reduce\)\{\.bxs,\.bxs \*\{animation:none!important/
    );
    const still = await draw({ still: true });
    assert.doesNotMatch(still, /<style|@keyframes/);
    assert.match(still, /^<svg [^>]*role="img"/);
  });

  // A moving scene's `<style>` reaches the whole page. Each of its rules
  // starts at a class a moving root carries, and a still scene has none.
  it('holds still beside a moving scene, whose rules all start at a moving root', async () => {
    const selectors = motionSelectors(await draw());
    assert.ok(selectors.length > 0, 'the motion rules were read');
    const own = new Set(['.bxs', `.bxs-${name}`]);
    assert.deepEqual(
      selectors.filter(s => !s.split(/[\s>+~]+/).some(part => own.has(part))),
      [],
      'rules that reach past the scene'
    );
    const still = await draw({ still: true });
    assert.deepEqual(
      [...still.matchAll(/\sclass="([^"]*)"/g)]
        .flatMap(m => m[1].split(/\s+/))
        .filter(c => ROOT_CLASSES.has(c)),
      [],
      'classes a moving scene styles from'
    );
  });

  it('paints only with ids it defines, and draws nothing from outside itself', async () => {
    const svg = await draw();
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
    const a = idsOf(await draw({ idPrefix: 'one' })).defined;
    const b = idsOf(await draw({ idPrefix: 'two' })).defined;
    assert.deepEqual(
      a.filter(id => b.includes(id)),
      []
    );
  });

  it('draws nothing past its frame, so a box of another shape shows only the picture', async () => {
    const svg = await draw();
    const [, w, h] = /viewBox="0 0 (\d+) (\d+)"/.exec(svg);
    assert.match(
      svg,
      new RegExp(
        `^<svg [^>]*>(<style>[^<]*</style>)?<svg width="${w}" height="${h}" overflow="hidden">`
      )
    );
  });

  it('fills a box of another shape when told to cover it', async () => {
    const contain = await draw();
    assert.match(contain, /preserveAspectRatio="xMidYMid meet"/);
    assert.match(contain, /^<svg [^>]*style="[^"]*height:auto/);
    const cover = await draw({ fit: 'cover' });
    assert.match(cover, /preserveAspectRatio="xMidYMid slice"/);
    assert.match(cover, /^<svg [^>]*style="[^"]*height:100%/);
  });

  it('moves nothing its own transform places, so motion never undoes the layout', async () => {
    const svg = await draw();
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
        const svg = (await draw({ seed, palette })).replace(
          /<style>[^<]*<\/style>/,
          ''
        );
        assert.deepEqual(
          svg.match(/\d\.\d{3,}/g) ?? [],
          [],
          `seed ${seed}, palette ${palette ?? 'its own'}`
        );
      }
    }
  });
}

/**
 * Holds the scene `name` in the checkout at `root`, whose scenes are
 * `parts`: its record, and each picture it draws, one for each kind of a
 * scene with kinds, under the kind's name.
 */
function holdsScene(root, parts, name) {
  const scene = readScene(root, name, parts);
  const pictures = scenePictures(scene);
  describe(name, () => {
    it('records its pictures as drawn by its own code', () => {
      assert.deepEqual(sceneRecordProblems(root, name, parts), []);
    });

    if (scene.kinds) {
      it('draws its first kind when asked for none', async () => {
        assert.equal(
          await renderScene(root, name, { kind: pictures[0].kind }),
          await renderScene(root, name)
        );
      });
    }

    for (const picture of pictures) {
      if (picture.kind === undefined) {
        holdsPicture(root, parts, name, picture);
      } else {
        describe(`kind ${picture.kind}`, () =>
          holdsPicture(root, parts, name, picture));
      }
    }
  });
}

describe('the scene library', () => {
  it('has the kit and scenes that draw with it, as the reader reads them', () => {
    assert.ok(PARTS.has('scene-kit'));
    assert.ok(SCENES.length > 0);
    for (const name of SCENES) {
      const drawnWith = readScene(REPO, name, PARTS).scenes;
      assert.ok(
        drawnWith.includes('scene-kit'),
        `${name} draws with the kit, so its block.json names it`
      );
      assert.deepEqual(
        drawnWith.filter(part => SCENES.includes(part)),
        [],
        `${name} names only kits, not another picture`
      );
    }
  });

  it('keeps every source to arithmetic that draws the same bytes everywhere', () => {
    assert.deepEqual(sourceProblems(REPO), []);
  });

  // The gallery's picture of a scene is its preview at `#card`, which the
  // preview the reader writes answers. One written by hand has to as well.
  it('has previews that show one picture at #card', () => {
    for (const name of SCENES) {
      const path = join(REPO, SCENES_DIR, name, 'preview/App.tsx');
      if (!existsSync(path)) continue;
      assert.match(
        readFileSync(path, 'utf8'),
        /['"]#card['"]/,
        `${name}'s preview shows the scene alone at #card`
      );
    }
  });

  for (const name of SCENES) holdsScene(REPO, PARTS, name);
});

describe('a wild place drawn mirrored', () => {
  const place = props =>
    renderScene(REPO, 'wild-places', {
      kind: 'sea-stacks',
      palette: 'night',
      ...props,
    });

  it('reverses the whole picture, and only when asked', async () => {
    const flip = 'transform="translate(1200 0) scale(-1 1)"';
    assert.ok((await place({ mirrored: true })).includes(flip));
    assert.ok(!(await place()).includes(flip));
    assert.equal(await place({ mirrored: false }), await place());
  });

  it('leaves the moon its own face', async () => {
    // The disc, then the marks on it, as offsets from its middle.
    const marks = svg => {
      const [, x, rest] =
        /<circle cx="([\d.]+)" cy="[\d.]+" r="\d+" fill="#[^"]+"><\/circle><g fill="[^"]+" fill-opacity="0.14">(.*?)<\/g>/.exec(
          svg
        );
      return [...rest.matchAll(/cx="([\d.]+)"/g)].map(([, cx]) =>
        Math.round(cx - x)
      );
    };
    const plain = marks(await place());
    assert.equal(plain.length, 3);
    // Turned back inside the reversed drawing, they read as they did.
    assert.deepEqual(
      marks(await place({ mirrored: true })).map(dx => -dx),
      plain
    );
  });
});

describe("a book cover's lettering", () => {
  const texts = svg =>
    [...svg.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map(([, text]) =>
      decodeXml(text)
    );

  it('draws the bare cover, with no words, until it is given a title', async () => {
    assert.deepEqual(texts(await renderScene(REPO, 'book-cover')), []);
  });

  it("sets the title's lines and the author in the drawing, and says both", async () => {
    const svg = await renderScene(REPO, 'book-cover', {
      kind: 'kite',
      title: ['How to', 'Mend a Kite'],
      author: 'Cyprian Oduya',
      titleFont: 'Literata, serif',
    });
    assert.deepEqual(texts(svg), ['How to', 'Mend a Kite', 'CYPRIAN ODUYA']);
    assert.match(
      svg,
      /^<svg [^>]*aria-label="The cover of How to Mend a Kite, by Cyprian Oduya\."/
    );
    assert.match(svg, /<text [^>]*font-family="Literata, serif"[^>]*>How to</);
    // A template's own label still wins.
    assert.match(
      await renderScene(REPO, 'book-cover', {
        title: ['Comet', 'Season'],
        label: 'This month’s read',
      }),
      /^<svg [^>]*aria-label="This month’s read"/
    );
  });

  it('sets a title smaller when a line runs long or its lines run deep', async () => {
    const size = async title =>
      /<text [^>]*font-size="(\d+)"/.exec(
        await renderScene(REPO, 'book-cover', { title })
      )[1];
    assert.equal(await size(['Comet', 'Season']), '25');
    assert.equal(await size(['The', 'Cartographer']), '21');
    assert.equal(await size(['of Small Rains', 'and more']), '21');
    assert.equal(await size(['Marguerite Oyelaran']), '16');
    // Long enough to run off the cover at any of the three sizes.
    assert.equal(await size(['A Very Long Line of a Title Indeed']), '9');
    // Five lines end above the motif.
    assert.equal(await size(['One', 'Two', 'Three', 'Four', 'Five']), '11');
  });

  it('keeps the drawing off the words', async () => {
    const cover = kind => renderScene(REPO, 'book-cover', { kind });
    // A title of three lines ends above 112, and the author's line stands
    // between 268 and 288.
    const [, bee, height] = /<ellipse [^>]*cy="(\d+)" rx="6" ry="(\d+)"/.exec(
      await cover('hexes')
    );
    assert.ok(bee - height >= 112, `the bee flies at ${bee}`);
    const [, mouth] = /<path d="M112 204[^"]* (\d+)"/.exec(
      await cover('river')
    );
    assert.ok(mouth <= 268, `the river runs to ${mouth}`);
    const blades = [
      ...(await cover('bell')).matchAll(/<path d="M\d+ (\d+)q2 /g),
    ];
    assert.equal(blades.length, 14);
    for (const [, foot] of blades)
      assert.ok(foot <= 268, `the grass grows from ${foot}`);
    // Nor does a speck land on the rule under the title, whatever the seed.
    for (const kind of ['snow', 'comet', 'boat'])
      for (let seed = 1; seed <= 12; seed++) {
        const svg = await renderScene(REPO, 'book-cover', { kind, seed });
        for (const [, x, y] of svg.matchAll(
          /<circle cx="([\d.]+)" cy="([\d.]+)"/g
        ))
          assert.ok(x >= 54 || y >= 130, `${kind}, seed ${seed}: ${x}, ${y}`);
      }
  });

  it("letters a cover in the color that reads on a book's own paper", async () => {
    const paper = {
      field: ['#f6e7cf', '#f1dcbd', '#ecd2ac'],
      glow: '#c0602a',
      warm: '#c0602a',
      pale: '#ffffff',
      body: ['#c0602a', '#c0602a', '#c0602a'],
      ink: '#3b2414',
      dark: false,
    };
    const light = await renderScene(REPO, 'book-cover', {
      title: ['A Year of', 'Slow Bread'],
      palette: paper,
    });
    assert.match(light, /<text [^>]*fill="#3b2414"/);
    const dark = await renderScene(REPO, 'book-cover', {
      title: ['A Year of', 'Slow Bread'],
      palette: {
        ...paper,
        field: ['#16324a', '#11273b', '#0c1c2c'],
        dark: true,
      },
    });
    assert.match(dark, /<text [^>]*fill="#ffffff"/);
  });
});

describe('a scene with kinds', () => {
  // Drawn once for every test below, each of which only reads it.
  const root = kindsFixture();
  const parts = readScenes(root);
  beforeAll(async () => {
    await drawMain(['shapes'], { root, log: () => {} });
    stage(root);
  });
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  holdsScene(root, parts, 'shapes');

  it('draws a picture of each kind, and records each with what it shows', () => {
    const folder = join(root, SCENES_DIR, 'shapes');
    const ring = readFileSync(join(folder, 'test/shapes.svg'), 'utf8');
    const tile = readFileSync(join(folder, 'test/shapes-tile.svg'), 'utf8');
    assert.match(ring, /aria-label="A ring among small lights\."/);
    assert.match(ring, /<circle cx="100" cy="50" r="24"/);
    assert.match(tile, /aria-label="A tile among small lights\."/);
    assert.match(tile, /<rect x="76" y="26" width="48" height="48"/);
    assert.doesNotMatch(tile, /<circle cx="100" cy="50" r="24"/);
    const record = JSON.parse(
      readFileSync(join(folder, 'image-provenance.json'), 'utf8')
    );
    assert.deepEqual(
      record.images.map(({ path, sha256: hash, depicts }) => ({
        path,
        hash,
        depicts,
      })),
      [
        {
          path: 'test/shapes.svg',
          hash: sha256(ring),
          depicts: SHAPE_KINDS.ring,
        },
        {
          path: 'test/shapes-tile.svg',
          hash: sha256(tile),
          depicts: SHAPE_KINDS.tile,
        },
      ]
    );
    assert.deepEqual(checkTemplateImages(root), []);
  });

  it('names a kind whose picture is missing from its record, or misdescribed', () => {
    const scratch = kindsFixture();
    try {
      const folder = join(scratch, SCENES_DIR, 'shapes');
      const at = `${SCENES_DIR}/shapes/image-provenance.json`;
      const entry = (path, depicts) => ({
        path,
        method: method('shapes'),
        depicts,
      });
      writeFileSync(
        join(folder, 'image-provenance.json'),
        JSON.stringify({
          scene: 'shapes',
          images: [entry('test/shapes.svg', SHAPE_KINDS.ring)],
        })
      );
      assert.deepEqual(sceneRecordProblems(scratch, 'shapes'), [
        `${at} has no entry for test/shapes-tile.svg; run pnpm draw:scenes shapes`,
      ]);
      writeFileSync(
        join(folder, 'image-provenance.json'),
        JSON.stringify({
          scene: 'shapes',
          images: [
            entry('test/shapes.svg', SHAPE_KINDS.ring),
            entry('test/shapes-tile.svg', SHAPE_KINDS.ring),
          ],
        })
      );
      assert.deepEqual(sceneRecordProblems(scratch, 'shapes'), [
        `${at}, "test/shapes-tile.svg": \`depicts\` must be the sentence ` +
          "block.json's `kinds` gives tile; run pnpm draw:scenes shapes",
      ]);
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  });

  it('takes out the picture of a kind it no longer has, and names one left', async () => {
    const scratch = kindsFixture();
    try {
      await drawMain(['shapes'], { root: scratch, log: () => {} });
      stage(scratch);
      const folder = join(scratch, SCENES_DIR, 'shapes');
      const recordPath = join(folder, 'image-provenance.json');
      // The tile goes from block.json, and its picture stays behind, as does
      // the entry of a picture already gone from disk.
      const manifest = JSON.parse(readFileSync(join(folder, 'block.json')));
      manifest.kinds = {
        ring: SHAPE_KINDS.ring,
        dot: 'A dot among small lights.',
      };
      writeFileSync(join(folder, 'block.json'), JSON.stringify(manifest));
      const kept = JSON.parse(readFileSync(recordPath, 'utf8'));
      kept.images.push({ ...kept.images[1], path: 'test/shapes-old.svg' });
      writeFileSync(recordPath, JSON.stringify(kept));
      stage(scratch);
      // A draft nobody has added yet is left alone.
      writeFileSync(join(folder, 'test', 'shapes-draft.svg'), '<svg/>');
      const scene = readScene(scratch, 'shapes');
      assert.deepEqual(stalePictures(scene, kept.images), [
        'test/shapes-tile.svg',
        'test/shapes-old.svg',
      ]);
      const problems = sceneRecordProblems(scratch, 'shapes');
      for (const path of ['test/shapes-tile.svg', 'test/shapes-old.svg']) {
        assert.ok(
          problems.includes(
            `${SCENES_DIR}/shapes/${path} is the picture of no kind shapes ` +
              'has; run pnpm draw:scenes shapes, which takes it and its ' +
              'entry out, and stage the folder'
          ),
          problems.join('\n')
        );
      }
      const lines = [];
      await drawMain(['shapes'], { root: scratch, log: l => lines.push(l) });
      assert.deepEqual(lines, ['shapes: drawn']);
      assert.deepEqual(readdirSync(join(folder, 'test')).sort(), [
        'shapes-dot.svg',
        'shapes-draft.svg',
        'shapes.svg',
      ]);
      rmSync(join(folder, 'test', 'shapes-draft.svg'));
      stage(scratch);
      assert.deepEqual(
        JSON.parse(readFileSync(recordPath, 'utf8')).images.map(e => e.path),
        ['test/shapes.svg', 'test/shapes-dot.svg']
      );
      // Drawn again, nothing is left to take out or to draw.
      assert.equal(await drawScene(scratch, 'shapes'), false);
      assert.deepEqual(sceneRecordProblems(scratch, 'shapes'), []);
      assert.deepEqual(checkTemplateImages(scratch), []);
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  });
});

describe('the scene kit', () => {
  // A mascot's own `<style>` stops its motion, but a still one has none, and
  // no moving scene's rules reach it.
  it('stops the glow of a button under reduced motion, a still mascot too', () => {
    const markup = renderToStaticMarkup(
      createElement(SceneButton, { label: 'Ring', says: 'It rings' }, null)
    );
    const at = markup.search(
      /\.bxs-button :is\(\.bxs,\.bxs-still\)\{transition:filter/
    );
    const stops = markup.indexOf(
      '@media (prefers-reduced-motion:reduce){.bxs-button :is(.bxs,.bxs-still){transition:none}}'
    );
    assert.ok(at >= 0, 'the glow fades');
    assert.ok(stops > at, 'and stops fading, in a rule after that one');
  });

  it('draws the kind asked for, and its first for none or one it lacks', () => {
    assert.equal(kindOf(SHAPE_KINDS, 'tile'), 'tile');
    assert.equal(kindOf(SHAPE_KINDS, 'ring'), 'ring');
    assert.equal(kindOf(SHAPE_KINDS), 'ring');
    assert.equal(kindOf(SHAPE_KINDS, 'cube'), 'ring');
  });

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

  it('names a scene it cannot read', () => {
    assert.throws(
      () => readScene(REPO, 'no-such-scene', PARTS),
      /templates\/_scenes\/no-such-scene is no scene the reader can read/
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
      stage(root);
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
            depicts: readScene(root, 'key-shield').description,
            license: LICENSE,
          },
        ],
      });
      assert.deepEqual(sceneRecordProblems(root, 'key-shield'), []);
      assert.deepEqual(checkTemplateImages(root), []);

      // Drawn again on a later day, an unchanged picture keeps its date.
      assert.equal(await drawScene(root, 'key-shield', '2099-01-01'), false);
      const again = JSON.parse(
        readFileSync(join(folder, 'image-provenance.json'), 'utf8')
      );
      assert.equal(again.images[0].made, record.images[0].made);

      // A picture changed by hand fails its record, and drawing puts back
      // what the code draws, which is still the picture the record dates.
      const other = svg.replace('role="img"', 'role="img" data-x="1"');
      writeFileSync(join(folder, referencePath('key-shield')), other);
      assert.match(
        checkTemplateImages(root).join('\n'),
        /key-shield\/image-provenance\.json, "test\/key-shield\.svg": the file's sha256/
      );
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

  it('names each way a record can fail to vouch for the picture', () => {
    const root = fixture();
    try {
      const folder = join(root, SCENES_DIR, 'key-shield');
      const at = file =>
        writeFileSync(join(folder, 'image-provenance.json'), file);
      const draw = 'run pnpm draw:scenes key-shield';
      const record = `${SCENES_DIR}/key-shield/image-provenance.json`;
      assert.deepEqual(sceneRecordProblems(root, 'key-shield'), [
        `${record} is missing; ${draw}`,
      ]);
      at('{');
      assert.deepEqual(sceneRecordProblems(root, 'key-shield'), [
        `${record} is not valid JSON; ${draw}`,
      ]);
      at(JSON.stringify({ scene: 'key-shield', images: [] }));
      assert.deepEqual(sceneRecordProblems(root, 'key-shield'), [
        `${record} has no entry for test/key-shield.svg; ${draw}`,
      ]);
      at(
        JSON.stringify({
          scene: 'key-shield',
          images: [
            {
              path: 'test/key-shield.svg',
              method: 'By hand.',
              depicts: 'Something else.',
            },
          ],
        })
      );
      assert.deepEqual(sceneRecordProblems(root, 'key-shield'), [
        `${record}, "test/key-shield.svg": \`method\` must name the scene's own code; ${draw}`,
        `${record}, "test/key-shield.svg": \`depicts\` must be block.json's description; ${draw}`,
      ]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('the card, whatever is on it', () => {
  // A star beside the digits reads as a dot, and one on a letter as a flaw.
  // Every star is a small circle or a small sparkle, drawn from the seed.
  const stars = markup => [
    ...[...markup.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)]
      .map(([, x, y, r]) => [Number(x), Number(y), Number(r)])
      .filter(([, , r]) => r < 5),
    ...[
      ...markup.matchAll(
        /<path transform="translate\(([\d.]+) ([\d.]+)\)" d="M0 -([\d.]+)Q/g
      ),
    ]
      .map(([, x, y, r]) => [Number(x), Number(y), Number(r)])
      .filter(([, , r]) => r < 5),
  ];
  // The print as the card sets it, from 8 left of it and to its end at about
  // the width of its letters, with the chip and the contactless mark.
  const printed = markup => [
    ...[
      ...markup.matchAll(
        /<text x="26" y="(\d+)"[^>]*font-size="([\d.]+)"[^>]*>([^<]+)</g
      ),
    ].map(([, y, size, words]) => ({
      right: 26 + words.length * Number(size) * 0.62,
      top: Number(y) - Number(size),
      bottom: Number(y) + 4,
    })),
    ...(/x="26" y="78"/.test(markup)
      ? [{ right: 106, top: 76, bottom: 112 }]
      : []),
  ];

  it('says which design it is where the design is all that differs', async () => {
    const names = await Promise.all(
      ['night', 'fern'].map(async design => {
        const markup = await renderScene(REPO, 'card-art', { design });
        return markup.match(/aria-label="([^"]+)"/)?.[1];
      })
    );
    assert.deepEqual(names, [
      'Demo Bank Everyday card, Night sky design, ending 0001',
      'Demo Bank Everyday card, Fern design, ending 0001',
    ]);
  });

  it('keeps its stars off the print and the chip', async () => {
    const states = [
      {},
      { virtual: true },
      { frozen: true },
      { virtual: true, number: '0000 0000 0000 0002' },
      { issuer: 'Thistlebrook and Daughters', holder: 'IMANI CASTELLANOS' },
    ];
    const designs = [
      'night',
      'dawn',
      'fern',
      'glacier',
      'graphite',
      'aurora',
      'grove',
    ];
    for (const state of states) {
      // A star's place comes from the seed and the print, not the design, so
      // each design takes its turn rather than every seed.
      for (let seed = 1; seed <= designs.length; seed++) {
        const design = designs[seed - 1];
        const markup = await renderScene(REPO, 'card-art', {
          design,
          seed,
          ...state,
        });
        const found = stars(markup);
        const boxes = printed(markup);
        assert.ok(found.length >= 8, 'the card still has stars');
        assert.ok(boxes.length >= 4, 'the print was found');
        for (const [x, y, r] of found) {
          const on = boxes.find(
            ({ right, top, bottom }) =>
              x - r < right && y + r > top && y - r < bottom
          );
          assert.ok(
            !on,
            `${design}, seed ${seed}, ${JSON.stringify(state)}: a star at ${x}, ${y} is on the print`
          );
        }
      }
    }
  });
});

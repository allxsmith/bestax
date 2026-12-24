/**
 * Blocks, scenes and the base (#2721): how scripts/lib/templates.mjs reads
 * them, composes each project from them, merges their packages, and which
 * templates a change to one reaches. The last suite holds the phase's gate
 * (#2720): a change to one block changes every template that uses it, and
 * nothing else, in the one change.
 *
 * Each test builds a fixture repository (lib/template-fixture.mjs) with the
 * repo's own base and schemas, as scripts/templates.test.mjs does.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, it } from 'vitest';
import { buildTree, readSources } from './gen-templates-repo.mjs';
import { sourceHash, touchedTemplates } from './lib/template-shots.mjs';
import {
  GUIDE_REGIONS,
  BANNED_PACKAGES,
  BASE_DIR,
  CARD_PAGE,
  BASE_PACKAGE,
  BLOCK_SCHEMA,
  PAGE_VIEWER,
  PAGE_VIEWER_HIDDEN,
  PAGE_VIEWER_INFO,
  PROJECT_GUIDE,
  TemplateError,
  checkTemplates,
  composeProject,
  higherCaret,
  listTemplateFiles,
  materializeTemplate,
  mergePackage,
  parsePartId,
  PART_SLUG_PREFIXES,
  SCENE_KIT,
  TEMPLATE_TESTS,
  devCommand,
  hasPreview,
  partClosure,
  partDir,
  partId,
  partPreviews,
  partSlug,
  pascalName,
  pageViewerInfo,
  scenePreviewApp,
  partOfPath,
  pnpmWorkspace,
  projectDirs,
  projectFiles,
  readParts,
  readShared,
  partNotes,
  projectGuide,
  readTemplates,
  kindsDepicted,
  scenePictures,
  sceneRecord,
  styleProblems,
  sharedPaths,
  stackblitzFolder,
  stricterNode,
  templatePaths,
  trackedTemplates,
  STYLES_GROUP,
} from './lib/templates.mjs';
import {
  PORT_MANIFEST,
  fixtureRepo,
  git,
  partManifest,
  stage,
  writeBase,
  writeFile as write,
  writeManifest,
  writePart,
} from './lib/template-fixture.mjs';

const REPO = join(import.meta.dirname, '..');
const BASE = JSON.parse(
  readFileSync(join(REPO, BASE_DIR, BASE_PACKAGE), 'utf8')
);
const VERSION = BASE.dependencies['@allxsmith/bestax-bulma'].slice(1);

const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

/** A temporary folder, removed after the test. */
function scratch() {
  const dir = join(
    tmpdir(),
    `template-blocks-${process.pid}-${roots.length}-${Date.now()}`
  );
  roots.push(dir);
  return dir;
}

/** An original template's manifest using `fields`. */
const manifest = fields => ({
  ...PORT_MANIFEST,
  origin: { type: 'original', author: { name: 'bestax' } },
  ...fields,
});

/** A template folder that passes, under `slug`, with `fields` in its manifest. */
function writeTemplate(root, slug, fields = {}) {
  const dir = `templates/${slug}`;
  write(root, `${dir}/index.html`, '');
  write(root, `${dir}/public/bestax.svg`, '');
  write(root, `${dir}/LICENSE`, 'MIT License\n');
  write(
    root,
    `${dir}/README.md`,
    `An original. Run \`${devCommand(slug)}\`.\n`
  );
  write(
    root,
    `${dir}/src/main.tsx`,
    "import '@allxsmith/bestax-bulma/bestax.css';\nimport App from './App.tsx';\n"
  );
  write(root, `${dir}/src/App.tsx`, 'export default function App() {}\n');
  writeManifest(root, slug, manifest(fields));
  write(root, `docs/static/img/templates/${slug}.jpg`, '');
}

/**
 * A fixture repository with the base, bulma-ui's version and `slugs`
 * templates, each with `fields` (by slug) in its manifest, after `before`
 * runs on the root, all staged.
 */
function tree({ slugs = [], fields = {}, before = () => {} } = {}) {
  const root = fixtureRepo();
  roots.push(root);
  write(root, 'bulma-ui/package.json', JSON.stringify({ version: VERSION }));
  writeBase(root);
  before(root);
  for (const slug of slugs) writeTemplate(root, slug, fields[slug]);
  stage(root);
  return root;
}

/** A hero block that passes, with a preview, as a part's folder holds. */
const HERO = {
  'src/index.tsx': "export { Hero } from './Hero.tsx';\n",
  'src/Hero.tsx': [
    "import { Hero as BulmaHero } from '@allxsmith/bestax-bulma';",
    'export const Hero = () => <BulmaHero />;',
    '',
  ].join('\n'),
  'preview/App.tsx': [
    "import { Hero } from './blocks/hero';",
    'export default function App() {',
    '  return <Hero />;',
    '}',
    '',
  ].join('\n'),
  'test/hero.test.ts': '',
  'CLAUDE.project.md':
    '### Props\n\nIt takes a `title`.\n\n```tsx\n<Hero />\n\n\n<Hero />\n```\n',
};

/** A Vite config a part brings in place of the base's. */
const SKY_CONFIG = `// the sky
export default { build: { ${STYLES_GROUP}] } } } } };
`;

/** The problems with the fixture, each once. */
const problemsOf = root => checkTemplates(root);

/** Assert exactly one problem, matching `pattern`. */
function assertOne(problems, pattern) {
  assert.equal(problems.length, 1, problems.join('\n'));
  assert.match(problems[0], pattern);
}

describe('part names and paths', () => {
  it('names a part by its kind and folder', () => {
    assert.equal(partId('block', 'hero'), 'block:hero');
    assert.deepEqual(parsePartId('scene:night-sky'), {
      kind: 'scene',
      name: 'night-sky',
    });
    for (const id of ['hero', 'widget:hero', '', undefined]) {
      assert.equal(parsePartId(id), null, String(id));
    }
    // A name with a newline is still a name, for the slug check to refuse.
    assert.deepEqual(parsePartId('block:a\nb'), {
      kind: 'block',
      name: 'a\nb',
    });
  });

  it("gives a part's folder, and the folders a template is made from", () => {
    assert.equal(partDir('block:hero'), 'templates/_blocks/hero');
    assert.equal(partDir('scene:sky'), 'templates/_scenes/sky');
    assert.deepEqual(
      projectDirs({ dir: 'templates/a', parts: ['block:hero'] }),
      ['templates/a', 'templates/_base', 'templates/_blocks/hero']
    );
    assert.deepEqual(projectDirs({ dir: 'templates/a' }), [
      'templates/a',
      'templates/_base',
    ]);
  });

  it('finds the part a repo path belongs to', () => {
    assert.equal(partOfPath('templates/_blocks/hero/src/x.tsx'), 'block:hero');
    assert.equal(partOfPath('templates/_scenes/sky/block.json'), 'scene:sky');
    for (const path of [
      'templates/_blocks/README.md',
      'templates/_base/tsconfig.json',
      'templates/login/src/App.tsx',
    ]) {
      assert.equal(partOfPath(path), null, path);
    }
  });

  it('splits what templates share from the listing', () => {
    assert.deepEqual(
      sharedPaths([
        'templates/login/src/App.tsx',
        'templates/_base/tsconfig.json',
        'templates/_base/preview/index.html',
        'templates/_blocks/hero/src/index.tsx',
        'templates/_blocks/hero/block.json',
        'templates/_scenes/sky/src/index.tsx',
        'templates/_blocks/README.md',
        'templates/_other/x.json',
      ]),
      {
        base: ['preview/index.html', 'tsconfig.json'],
        parts: new Map([
          ['block:hero', ['block.json', 'src/index.tsx']],
          ['scene:sky', ['src/index.tsx']],
        ]),
        stray: ['templates/_blocks/README.md', 'templates/_other/x.json'],
      }
    );
  });
});

describe('a part', () => {
  it('becomes a record with the optional fields filled in', () => {
    const root = tree({
      before: r => writePart(r, 'block:hero', { files: HERO }),
    });
    const { parts, broken, problems } = readParts(root);
    assert.deepEqual(problems, []);
    assert.deepEqual([...broken], []);
    const hero = parts.get('block:hero');
    assert.equal(hero.dir, 'templates/_blocks/hero');
    assert.equal(hero.kind, 'block');
    assert.equal(hero.name, 'hero');
    assert.equal(hero.$schema, undefined);
    assert.deepEqual(hero.requires, []);
    assert.deepEqual(hero.dependencies, {});
    assert.deepEqual(hero.preview, {
      dependencies: {},
      devDependencies: {},
      scripts: {},
    });
    assert.ok(hero.files.includes('preview/App.tsx'));
  });

  it('reads nothing, and needs no schema, when there are none', () => {
    const root = tree();
    git(root, 'rm', '--cached', '--quiet', BLOCK_SCHEMA);
    assert.deepEqual(readParts(root).problems, []);
  });

  it('needs its schema once there is one', () => {
    const root = tree({ before: r => writePart(r, 'block:hero') });
    git(root, 'rm', '--cached', '--quiet', BLOCK_SCHEMA);
    assert.ok(
      readParts(root).problems.some(p =>
        /block\.schema\.json is not tracked/.test(p)
      )
    );
    assert.ok(readParts(root).broken.has('block:hero'));
  });

  it('refuses a file that sits in no part, and a folder no tool reads', () => {
    const root = tree({
      before: r => {
        write(r, 'templates/_blocks/README.md', '');
        write(r, 'templates/_other/x.json', '');
      },
    });
    const problems = readParts(root).problems;
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.ok(
      problems.every(p => /belongs to no template, block or scene/.test(p))
    );
  });

  it('is named by a slug', () => {
    const root = tree({ before: r => writePart(r, 'block:Hero') });
    assertOne(
      readParts(root).problems,
      /_blocks\/Hero\/ is not a block's name/
    );
    assert.ok(readParts(root).broken.has('block:Hero'));
  });

  it('holds only what a part holds, with an entry and a manifest', () => {
    const root = tree({
      before: r => {
        writePart(r, 'block:hero', {
          files: {
            'src/Hero.tsx': '',
            'Hero.tsx': '',
            'root/package.json': '{}',
            'root/src/x.ts': '',
            'root/pnpm-lock.yaml': '',
            'root/public/robots.txt': '',
          },
        });
        rmSync(join(r, 'templates/_blocks/hero/src/index.tsx'));
        write(r, 'templates/_scenes/sky/src/index.ts', '');
      },
    });
    const { problems, broken } = readParts(root);
    assert.equal(problems.length, 6, problems.join('\n'));
    assert.match(
      problems[0],
      /hero\/Hero\.tsx is not part of a block's folder/
    );
    assert.match(
      problems[1],
      /root\/package\.json: a project's package\.json is written/
    );
    assert.match(problems[2], /root\/ carries pnpm-lock\.yaml/);
    assert.match(
      problems[3],
      /root\/src\/x\.ts: code that ships goes in src\//
    );
    assert.match(problems[4], /hero has no src\/index\.ts or src\/index\.tsx/);
    assert.match(
      problems[5],
      /_scenes\/sky\/ has no block\.json that git tracks/
    );
    assert.deepEqual([...broken].sort(), ['block:hero', 'scene:sky']);
  });

  it("takes a lockfile's name inside root/, where it is no project's", () => {
    const root = tree({
      before: r =>
        writePart(r, 'block:hero', {
          files: { 'root/public/package-lock.json': '{}' },
        }),
    });
    assert.deepEqual(readParts(root).problems, []);
  });

  it('refuses a tracked file that is gone or a link', () => {
    const root = tree({
      before: r => writePart(r, 'block:hero', { files: HERO }),
    });
    rmSync(join(root, 'templates/_blocks/hero/src/Hero.tsx'));
    assertOne(
      readParts(root).problems,
      /src\/Hero\.tsx is tracked but missing/
    );
  });

  it('is held to its schema', () => {
    const root = tree({
      before: r => {
        writePart(r, 'block:hero', {
          fields: { dependencies: { 'react-router': '8.5.4' }, extra: true },
        });
        writePart(r, 'block:bad');
        write(r, 'templates/_blocks/bad/block.json', '{');
      },
    });
    const problems = readParts(root).problems;
    assert.equal(problems.length, 3, problems.join('\n'));
    assert.match(problems[0], /bad\/block\.json is not valid JSON/);
    assert.match(
      problems[1],
      /hero\/block\.json: `dependencies\["react-router"\]` is "8\.5\.4"/
    );
    assert.match(problems[2], /hero\/block\.json: .*unknown field `extra`/);
  });

  it('refuses a scene named as a kit that does not say it is one', () => {
    const root = tree({
      before: r => {
        writePart(r, SCENE_KIT);
        writePart(r, 'scene:first-aid-kit', { fields: { internal: false } });
      },
    });
    const { problems } = readParts(root);
    assert.equal(problems.length, 1);
    assert.match(
      problems[0],
      /first-aid-kit\/block\.json: a scene whose name ends in -kit is a kit/
    );
  });

  it("takes a mascot's words on a scene, and never on a block", () => {
    const mascot = { label: 'Turn the key', says: 'The shield turns its key' };
    const root = tree({
      before: r => {
        writePart(r, 'scene:key-shield', { fields: { mascot } });
        writePart(r, 'block:hero', { fields: { mascot } });
        writePart(r, 'scene:half', { fields: { mascot: { label: 'Press' } } });
      },
    });
    const { parts, problems } = readParts(root);
    assert.deepEqual(parts.get('scene:key-shield').mascot, mascot);
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.match(
      problems[0],
      /hero\/block\.json: `mascot` is a scene's, and hero is a block/
    );
    assert.match(problems[1], /half\/block\.json: `mascot` needs `says`/);
  });

  it("takes a scene's kinds, two or more with the default's sentence first", () => {
    const kinds = { house: 'A house.', cottage: 'A cottage.' };
    const root = tree({
      before: r => {
        writePart(r, 'scene:homes', {
          fields: { description: 'A house.', kinds },
        });
        writePart(r, 'block:hero', { fields: { kinds } });
        writePart(r, 'scene:one', {
          fields: { description: 'A house.', kinds: { house: 'A house.' } },
        });
        writePart(r, 'scene:other', {
          fields: { description: 'A home.', kinds },
        });
        writePart(r, 'scene:loud', {
          fields: { kinds: { House: 'A house.', 2: 'Two.' } },
        });
      },
    });
    const { parts, problems } = readParts(root);
    assert.deepEqual(parts.get('scene:homes').kinds, kinds);
    assert.equal(problems.length, 5, problems.join('\n'));
    assert.match(
      problems[0],
      /hero\/block\.json: `kinds` is a scene's, and hero is a block/
    );
    // A name that starts with a digit would sort ahead of the default.
    assert.match(
      problems[1],
      /loud\/block\.json: `kinds`'s key is "2", .*starting with a letter/
    );
    assert.match(problems[2], /loud\/block\.json: `kinds`'s key is "House"/);
    assert.match(
      problems[3],
      /one\/block\.json: `kinds` needs two or more; a scene that draws one picture/
    );
    assert.match(
      problems[4],
      /other\/block\.json: "house", the first of `kinds`, is the scene's default, so its sentence is `description`'s/
    );
  });

  it("gives a scene's pictures, one for each kind, the default's at the scene's own path", () => {
    assert.deepEqual(scenePictures({ name: 'sky', description: 'A sky.' }), [
      { kind: undefined, path: 'test/sky.svg', depicts: 'A sky.', props: {} },
    ]);
    assert.deepEqual(
      scenePictures({
        name: 'homes',
        description: 'A house.',
        kinds: { house: 'A house.', cottage: 'A cottage.' },
      }),
      [
        {
          kind: 'house',
          path: 'test/homes.svg',
          depicts: 'A house.',
          props: {},
        },
        {
          kind: 'cottage',
          path: 'test/homes-cottage.svg',
          depicts: 'A cottage.',
          props: { kind: 'cottage' },
        },
      ]
    );
  });

  it('needs the parts it names, with no loop among them', () => {
    const root = tree({
      before: r => {
        writePart(r, 'block:a', { fields: { blocks: ['b'] } });
        writePart(r, 'block:b', {
          fields: { blocks: ['a'], scenes: ['gone'] },
        });
        writePart(r, 'block:c', { fields: { blocks: ['broken'] } });
        writePart(r, 'block:broken');
        rmSync(join(r, 'templates/_blocks/broken/src/index.tsx'));
      },
    });
    const problems = readParts(root).problems;
    assert.ok(
      problems.some(p =>
        /a\/block\.json: block:b needs block:a needs block:b, a loop/.test(p)
      ),
      problems.join('\n')
    );
    assert.ok(
      problems.some(p =>
        /a\/block\.json uses scene:gone \(block:b needs scene:gone\), and templates\/_scenes\/ has no folder "gone"/.test(
          p
        )
      ),
      problems.join('\n')
    );
    assert.ok(
      problems.some(p =>
        /c\/block\.json uses block:broken, whose folder fails its checks/.test(
          p
        )
      ),
      problems.join('\n')
    );
  });

  it('names the blocks its preview alone uses, each a block it may', () => {
    const preview = { 'preview/App.tsx': 'export default () => null;\n' };
    const root = tree({
      before: r => {
        const named = (id, blocks, fields = {}, files = preview) =>
          writePart(r, id, {
            files,
            fields: { preview: { blocks }, ...fields },
          });
        named('block:good', ['tones']);
        named('block:itself', ['itself']);
        named('block:lost', ['gone']);
        named('block:twice', ['tones'], { blocks: ['tones'] });
        named('block:round', ['a']);
        named('block:bare', ['tones'], {}, {});
        writePart(r, 'block:a', { fields: { blocks: ['b'] } });
        writePart(r, 'block:b', { fields: { blocks: ['a'] } });
        // Needs the block whose preview shows it, which is no loop.
        writePart(r, 'block:tones', { fields: { blocks: ['good'] } });
      },
    });
    const { problems } = readParts(root);
    const from = name =>
      problems.filter(p => p.startsWith(`templates/_blocks/${name}/`));
    assert.deepEqual(from('good'), []);
    assertOne(
      from('itself'),
      /`preview\.blocks` names "itself", the block itself/
    );
    assertOne(
      from('lost'),
      /`preview\.blocks` uses block:gone, and templates\/_blocks\/ has no folder "gone"/
    );
    assertOne(
      from('twice'),
      /`preview\.blocks` names "tones", which `blocks` names too/
    );
    assertOne(
      from('round'),
      /`preview\.blocks`: block:a needs block:b needs block:a, a loop/
    );
    assertOne(from('bare'), /has no preview\/ to use them/);
  });

  it('closes over what each part needs, each once', () => {
    const parts = new Map([
      ['block:a', { requires: ['block:b', 'scene:s'] }],
      ['block:b', { requires: ['scene:s'] }],
      ['scene:s', { requires: [] }],
    ]);
    assert.deepEqual(partClosure(['block:a'], parts, new Set(), 'x'), {
      ids: ['block:a', 'block:b', 'scene:s'],
      problems: [],
    });
  });
});

describe('the package merge', () => {
  it('takes the higher of two carets on one major', () => {
    assert.equal(higherCaret('^19.2.3', '^19.2.7'), '^19.2.7');
    assert.equal(higherCaret('^19.3.0', '^19.2.7'), '^19.3.0');
    // Below 1.0.0 a caret keeps the minor too, and below 0.1.0 the patch.
    assert.equal(higherCaret('^0.4.2', '^0.4.9'), '^0.4.9');
    assert.equal(higherCaret('^0.0.3', '^0.0.3'), '^0.0.3');
    for (const [a, b] of [
      ['^18.0.0', '^19.0.0'],
      ['~19.2.3', '^19.2.7'],
      ['^19.2.3', '19.2.7'],
      ['^0.1.4', '^0.2.0'],
      ['^0.0.3', '^0.0.4'],
      ['^0.1.0', '^1.0.0'],
    ]) {
      assert.equal(higherCaret(a, b), null, `${a} ${b}`);
    }
  });

  it("names the project, keeps the base's order and sorts each section", () => {
    const { pkg, problems } = mergePackage(
      { ...BASE, name: 'ignored' },
      'login',
      [
        { at: 'a', dependencies: { zod: '^4.0.0', '@a/b': '^1.0.0' } },
        { at: 'b', dependencies: { react: '^19.3.0' }, devDependencies: {} },
      ]
    );
    assert.deepEqual(problems, []);
    assert.deepEqual(Object.keys(pkg), ['name', ...Object.keys(BASE)]);
    assert.equal(pkg.name, 'login');
    assert.deepEqual(Object.keys(pkg.dependencies), [
      '@a/b',
      '@allxsmith/bestax-bulma',
      'react',
      'react-dom',
      'zod',
    ]);
    assert.equal(pkg.dependencies.react, '^19.3.0');
    // The same range twice is one.
    const same = mergePackage(BASE, 'x', [
      { at: 'a', dependencies: { zod: '^4.0.0' } },
      { at: 'b', dependencies: { zod: '^4.0.0' } },
    ]);
    assert.deepEqual(same.problems, []);
    assert.equal(same.pkg.dependencies.zod, '^4.0.0');
    // A lower floor leaves the higher one.
    const lower = mergePackage(BASE, 'x', [
      { at: 'a', dependencies: { react: '^19.0.0' } },
    ]);
    assert.equal(lower.pkg.dependencies.react, BASE.dependencies.react);
  });

  it('refuses two majors, two sections and anything but a caret', () => {
    const { problems } = mergePackage(BASE, 'x', [
      { at: 'a.json', dependencies: { react: '^18.0.0' } },
      { at: 'b.json', dependencies: { typescript: '^6.0.3' } },
      { at: 'c.json', devDependencies: { vite: '8.1.0' } },
    ]);
    assert.equal(problems.length, 3, problems.join('\n'));
    assert.match(
      problems[0],
      /a\.json asks for react \^18\.0\.0, and templates\/_base\/package\.json for \^19/
    );
    assert.match(
      problems[1],
      /b\.json puts typescript in dependencies, and templates\/_base\/package\.json in devDependencies/
    );
    assert.match(problems[2], /c\.json asks for vite 8\.1\.0/);
  });

  it('names the layer that last raised a floor', () => {
    const { problems } = mergePackage(BASE, 'x', [
      { at: 'a.json', dependencies: { react: '^19.9.0' } },
      { at: 'b.json', dependencies: { react: '^18.0.0' } },
    ]);
    assertOne(
      problems,
      /b\.json asks for react \^18\.0\.0, and a\.json for \^19\.9\.0/
    );
  });

  it('writes overrides for npm and yarn, after devDependencies', () => {
    const { pkg, problems } = mergePackage(BASE, 'x', [
      {
        at: 'a',
        overrides: { 'z-lib': '1.0.0', '@levischuck/tiny-cbor': '0.4.2' },
      },
      { at: 'b', overrides: { 'z-lib': '1.0.0' } },
    ]);
    assert.deepEqual(problems, []);
    const expected = { '@levischuck/tiny-cbor': '0.4.2', 'z-lib': '1.0.0' };
    assert.deepEqual(pkg.overrides, expected);
    assert.deepEqual(pkg.resolutions, expected);
    assert.deepEqual(Object.keys(pkg.overrides), Object.keys(expected));
    const keys = Object.keys(pkg);
    assert.equal(
      keys.indexOf('overrides'),
      keys.indexOf('devDependencies') + 1
    );
    assert.equal(keys.indexOf('resolutions'), keys.indexOf('overrides') + 1);
    assert.equal(mergePackage(BASE, 'x', []).pkg.overrides, undefined);
  });

  it("refuses an override given two releases, and keeps the base's", () => {
    const base = {
      ...BASE,
      overrides: { a: '1.0.0' },
      resolutions: { a: '1.0.0' },
    };
    const { pkg, problems } = mergePackage(base, 'x', [
      { at: 'one.json', overrides: { a: '2.0.0', b: '1.0.0' } },
      { at: 'two.json', overrides: { b: '1.1.0' } },
    ]);
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.match(
      problems[0],
      /one\.json overrides a with 2\.0\.0, and templates\/_base\/package\.json with 1\.0\.0/
    );
    assert.match(
      problems[1],
      /two\.json overrides b with 1\.1\.0, and one\.json with 1\.0\.0/
    );
    assert.deepEqual(pkg.overrides, { a: '1.0.0', b: '1.0.0' });
  });

  it("adds a part's scripts, and refuses one given twice", () => {
    const { pkg, problems } = mergePackage(BASE, 'x', [
      { at: 'a.json', scripts: { test: 'vitest run', build: 'vite build' } },
      { at: 'b.json', scripts: { test: 'vitest run' } },
    ]);
    assertOne(
      problems,
      /a\.json gives the "build" script, which templates\/_base\/package\.json gives already/
    );
    assert.equal(pkg.scripts.test, 'vitest run');
    assert.equal(pkg.scripts.build, BASE.scripts.build);
  });

  it('fills in sections a base leaves out, and drops empty ones', () => {
    const { pkg } = mergePackage({ private: true, scripts: 'x' }, 'x', [
      { at: 'a', dependencies: { react: '^19.0.0' } },
    ]);
    assert.deepEqual(pkg, {
      name: 'x',
      private: true,
      dependencies: { react: '^19.0.0' },
    });
  });

  it("takes the stricter of the base's Node range and a part's floor", () => {
    const base = '^20.19.0 || >=22.12.0';
    // React Router 8's floor sits above the whole base, so it wins.
    assert.equal(stricterNode(base, '>=22.22.0'), '>=22.22.0');
    // A floor between the base's clauses drops the one below it.
    assert.equal(stricterNode(base, '>=22.0.0'), '>=22.12.0');
    assert.equal(stricterNode(base, '>=21.0.0'), '>=22.12.0');
    // A floor the base already meets leaves the base's range.
    assert.equal(stricterNode(base, '>=18.0.0'), base);
    assert.equal(stricterNode(base, '>=20.19.0'), base);
    assert.equal(stricterNode('>=22.22.0', '>=22.12.0'), '>=22.22.0');
    assert.equal(stricterNode('>=22.12.0', '>=22.22.0'), '>=22.22.0');
    assert.equal(stricterNode(undefined, '>=22.0.0'), '>=22.0.0');
    assert.equal(stricterNode('>=22.0.0', '>=22.0.0'), '>=22.0.0');
    // A floor inside a caret clause, a caret alone, or what is no floor.
    for (const [have, want] of [
      [base, '>=20.20.0'],
      ['^20.19.0', '>=22.0.0'],
      ['^20.19.0 || ^22.0.0', '>=24.0.0'],
      ['20.x', '>=22.0.0'],
      [base, '^22.0.0'],
    ]) {
      assert.equal(stricterNode(have, want), null, `${have} ${want}`);
    }
  });

  it("writes the project's engines from the strictest floor", () => {
    const { pkg, problems } = mergePackage(BASE, 'x', [
      { at: 'kit.json', engines: { node: '>=22.22.0' } },
      { at: 'older.json', engines: { node: '>=22.0.0' } },
      { at: 'none.json', engines: {} },
    ]);
    assert.deepEqual(problems, []);
    assert.deepEqual(pkg.engines, { node: '>=22.22.0' });
    const clash = mergePackage(BASE, 'x', [
      { at: 'kit.json', engines: { node: '>=22.22.0' } },
      { at: 'odd.json', engines: { node: '^23.0.0' } },
    ]);
    assertOne(
      clash.problems,
      /odd\.json asks for Node \^23\.0\.0; a part gives its Node floor as `>=` a full release/
    );
    // The highest floor decides, whatever order the parts come in.
    for (const order of [
      ['>=20.20.0', '>=22.12.0'],
      ['>=22.12.0', '>=20.20.0'],
    ]) {
      const merged = mergePackage(
        BASE,
        'x',
        order.map((node, i) => ({ at: `${i}.json`, engines: { node } }))
      );
      assert.deepEqual(merged.problems, [], order.join(' '));
      assert.deepEqual(merged.pkg.engines, { node: '>=22.12.0' });
    }
    const inside = mergePackage(BASE, 'x', [
      { at: 'mid.json', engines: { node: '>=20.20.0' } },
    ]);
    assertOne(
      inside.problems,
      /mid\.json asks for Node >=20\.20\.0, and templates\/_base\/package\.json for/
    );
    // A base with no engines takes the part's.
    const bare = Object.fromEntries(
      Object.entries(BASE).filter(([key]) => key !== 'engines')
    );
    assert.deepEqual(
      mergePackage(bare, 'x', [{ at: 'a', engines: { node: '>=22.0.0' } }]).pkg
        .engines,
      { node: '>=22.0.0' }
    );
  });

  it('refuses an override of a package the project depends on directly', () => {
    const { problems } = mergePackage(BASE, 'x', [
      { at: 'kit.json', overrides: { react: '19.2.7', 'tiny-cbor': '0.4.2' } },
    ]);
    assertOne(
      problems,
      /kit\.json overrides react, which the project depends on directly \(dependencies, \^19\.2\.7 from templates\/_base\/package\.json\); npm refuses that/
    );
    // The same range is no override npm refuses.
    const same = mergePackage(BASE, 'x', [
      { at: 'kit.json', overrides: { react: BASE.dependencies.react } },
    ]);
    assert.deepEqual(same.problems, []);
  });

  it('gives pnpm the same overrides in a workspace file of their own', () => {
    assert.equal(
      pnpmWorkspace({ '@levischuck/tiny-cbor': '0.4.2', "o'k": '1.0.0' }),
      [
        '# The overrides in package.json, for pnpm, which reads them from here.',
        'overrides:',
        "  '@levischuck/tiny-cbor': '0.4.2'",
        "  'o''k': '1.0.0'",
        '',
      ].join('\n')
    );
  });
});

describe('a template built from parts', () => {
  const kit = {
    before: root => {
      writePart(root, 'block:hero', {
        files: HERO,
        fields: {
          scenes: ['sky'],
          dependencies: { 'react-router': '^8.5.4' },
          engines: { node: '>=22.22.0' },
        },
      });
      writePart(root, 'scene:sky', {
        files: { 'root/vite.config.ts': SKY_CONFIG },
        fields: { overrides: { '@levischuck/tiny-cbor': '0.4.2' } },
      });
    },
    slugs: ['login'],
    fields: { login: { blocks: ['hero'] } },
  };

  it("lands each part's src/ under its folder, and its root/ at the top", async () => {
    const root = tree(kit);
    assert.deepEqual(problemsOf(root), []);
    const files = await projectFiles(root, 'login');
    const byPath = Object.fromEntries(files.map(f => [f.path, f]));
    for (const path of [
      'src/blocks/hero/index.tsx',
      'src/blocks/hero/Hero.tsx',
      'src/scenes/sky/index.tsx',
    ]) {
      assert.ok(byPath[path], path);
    }
    for (const path of Object.keys(byPath)) {
      assert.doesNotMatch(
        path,
        /preview|test\/|CLAUDE\.project|block\.json/,
        path
      );
    }
    // The scene's Vite config takes the base's place.
    assert.equal(byPath['vite.config.ts'].content.toString(), SKY_CONFIG);
    const pkg = JSON.parse(byPath['package.json'].content);
    assert.equal(pkg.dependencies['react-router'], '^8.5.4');
    assert.deepEqual(pkg.engines, { node: '>=22.22.0' });
    assert.deepEqual(pkg.overrides, { '@levischuck/tiny-cbor': '0.4.2' });
    assert.equal(
      byPath['pnpm-workspace.yaml'].content.toString(),
      pnpmWorkspace(pkg.overrides)
    );
    const [record] = readTemplates(root).templates;
    assert.deepEqual(record.blocks, ['hero']);
    assert.deepEqual(record.scenes, []);
    assert.deepEqual(record.parts, ['block:hero', 'scene:sky']);
  });

  it('keeps its own tests out of the project, as its manifest', async () => {
    const root = tree({
      ...kit,
      before: root => {
        kit.before(root);
        write(root, 'templates/login/test/browser.mjs', 'export {};\n');
      },
    });
    assert.deepEqual(problemsOf(root), []);
    const paths = (await projectFiles(root, 'login')).map(file => file.path);
    assert.ok(paths.includes('src/App.tsx'));
    assert.ok(!paths.includes('template.json'));
    assert.deepEqual(
      paths.filter(path => path.startsWith(TEMPLATE_TESTS)),
      []
    );
    // Kept out, but still no place for an agent's guide.
    write(root, 'templates/login/test/CLAUDE.md', '# Notes\n');
    stage(root);
    assertOne(
      problemsOf(root),
      /templates\/login\/test\/CLAUDE\.md: an agent working in this repository/
    );
  });

  it('names a part it lacks, and holds no record', () => {
    const root = tree({
      ...kit,
      fields: { login: { blocks: ['hero', 'gone'] } },
    });
    const { templates, problems } = readTemplates(root);
    assertOne(
      problems,
      /login\/template\.json uses block:gone, and templates\/_blocks\/ has no folder "gone"/
    );
    assert.deepEqual(templates, []);
  });

  it('refuses two parts that write one file, and a copy of a part', () => {
    const root = tree({
      ...kit,
      before: r => {
        kit.before(r);
        writePart(r, 'block:other', {
          files: { 'root/vite.config.ts': '', 'root/index.html': '' },
        });
      },
      fields: { login: { blocks: ['hero', 'other'] } },
    });
    const problems = readTemplates(root).problems;
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.match(
      problems[0],
      /_blocks\/other\/root\/vite\.config\.ts and templates\/_scenes\/sky\/root\/vite\.config\.ts both land at vite\.config\.ts in the project of templates\/login/
    );
    assert.match(
      problems[1],
      /_blocks\/other\/root\/index\.html and templates\/login\/index\.html both land at index\.html/
    );
  });

  it('refuses a path that is a file in one layer and a folder in another', () => {
    const root = tree({
      ...kit,
      before: r => {
        kit.before(r);
        write(r, 'templates/_blocks/hero/root/public/icons', 'a file');
      },
    });
    write(root, 'templates/login/public/icons/logo.svg', '<svg/>');
    stage(root);
    assertOne(
      readTemplates(root).problems,
      /_blocks\/hero\/root\/public\/icons is a file at public\/icons, and templates\/login\/public\/icons\/logo\.svg puts public\/icons\/logo\.svg inside it/
    );
  });

  it('refuses two paths that differ only in case, naming both', () => {
    const root = tree({
      ...kit,
      before: r => {
        kit.before(r);
        write(r, 'templates/_blocks/hero/root/public/Logo.svg', '<svg/>');
      },
    });
    write(root, 'templates/login/public/logo.svg', '<svg/>');
    // Against a file the reader writes, too.
    write(root, 'templates/login/Package.json', '{}');
    stage(root);
    const problems = readTemplates(root).problems.filter(p =>
      /differ only in case/.test(p)
    );
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.match(
      problems[0],
      /^In the project of templates\/login, public\/Logo\.svg \(from templates\/_blocks\/hero\/root\/public\/Logo\.svg\) and public\/logo\.svg \(from templates\/login\/public\/logo\.svg\) differ only in case, so on a disk that ignores case/
    );
    assert.match(
      problems[1],
      /templates\/login, Package\.json \(from templates\/login\/Package\.json\) and package\.json \(which the reader writes\) differ only in case/
    );
  });

  it('refuses a file and a folder whose paths differ only in case', () => {
    const root = tree({
      ...kit,
      before: r => {
        kit.before(r);
        write(r, 'templates/_blocks/hero/root/public/Icons', 'a file');
      },
    });
    write(root, 'templates/login/public/icons/logo.svg', '<svg/>');
    stage(root);
    assertOne(
      readTemplates(root).problems,
      /_blocks\/hero\/root\/public\/Icons is a file at public\/Icons, and templates\/login\/public\/icons\/logo\.svg puts public\/icons\/logo\.svg inside it on a disk that ignores case/
    );
  });

  it("writes no project from a base whose package.json can't be read", async () => {
    const root = tree({ slugs: ['login'] });
    write(root, `${BASE_DIR}/${BASE_PACKAGE}`, '{');
    stage(root);
    const err = await projectFiles(root, 'login').catch(e => e);
    assert.ok(err instanceof TemplateError);
    assert.match(err.message, /_base\/package\.json is not valid JSON/);
  });

  it('refuses a merge that fails, naming both manifests', () => {
    const root = tree({
      ...kit,
      fields: {
        login: { blocks: ['hero'], dependencies: { 'react-router': '^7.0.0' } },
      },
    });
    assertOne(
      readTemplates(root).problems,
      /login\/template\.json asks for react-router \^7\.0\.0, and templates\/_blocks\/hero\/block\.json for \^8\.5\.4/
    );
  });

  it('refuses a pnpm workspace file beside the one it writes', () => {
    const root = tree({
      ...kit,
      before: r => {
        kit.before(r);
        write(r, 'templates/_scenes/sky/root/pnpm-workspace.yaml', '');
      },
    });
    assert.ok(
      readParts(root).problems.some(p =>
        /sky\/root\/ carries pnpm-workspace\.yaml, which a local pnpm install writes/.test(
          p
        )
      )
    );
    // A hand-written one in a template is refused, and the written one kept.
    const own = tree(kit);
    write(own, 'templates/login/pnpm-workspace.yaml', 'packages: []\n');
    stage(own);
    const problems = checkTemplates(own);
    assert.ok(
      problems.some(p =>
        /login\/pnpm-workspace\.yaml: pnpm-workspace\.yaml is written for each project/.test(
          p
        )
      ),
      problems.join('\n')
    );
    assert.ok(problems.some(p => /login carries pnpm-workspace\.yaml/.test(p)));
  });

  it('checks the packages its parts import, against what it ships', () => {
    const root = tree({
      ...kit,
      before: r => {
        kit.before(r);
        write(r, 'templates/_blocks/hero/src/Route.tsx', "import 'msw';\n");
      },
    });
    // The template ships the block's code, and so does the block's project.
    const problems = problemsOf(root);
    assert.equal(problems.length, 2, problems.join('\n'));
    for (const [i, label] of [
      'templates/login',
      'templates/_blocks/hero',
    ].entries()) {
      assert.ok(
        problems[i].startsWith(
          `the package.json ${label} ships does not declare msw, and ` +
            "templates/_blocks/hero/src/Route.tsx imports 'msw'"
        ),
        problems[i]
      );
    }
  });
});

describe("a part's own project", () => {
  const withHero = (files = HERO, fields = {}) =>
    tree({ before: r => writePart(r, 'block:hero', { files, fields }) });

  it('is the base, the shell, the part and its preview as src/', async () => {
    const root = withHero(HERO, {
      dependencies: { 'react-router': '^8.5.4' },
      preview: {
        devDependencies: { vitest: '^4.0.0' },
        scripts: { test: 'vitest run' },
      },
    });
    assert.deepEqual(problemsOf(root), []);
    const files = listTemplateFiles(root, 'block:hero');
    for (const path of [
      'index.html',
      'package.json',
      'src/App.tsx',
      'src/blocks/hero/Hero.tsx',
      'src/main.tsx',
      'tsconfig.json',
      'vite.config.ts',
    ]) {
      assert.ok(files.includes(path), path);
    }
    const byPath = Object.fromEntries(
      (await projectFiles(root, 'block:hero')).map(f => [f.path, f])
    );
    assert.ok(
      byPath['src/main.tsx'].content.equals(
        readFileSync(join(REPO, BASE_DIR, 'preview/src/main.tsx'))
      )
    );
    const pkg = JSON.parse(byPath['package.json'].content);
    assert.equal(pkg.name, 'block-hero');
    assert.equal(pkg.scripts.test, 'vitest run');
    assert.equal(pkg.devDependencies.vitest, '^4.0.0');
    assert.equal(pkg.dependencies['react-router'], '^8.5.4');
    // Its tests come with it, for its test script to run.
    assert.ok(files.includes('test/hero.test.ts'));
    const out = scratch();
    const written = await materializeTemplate(root, 'block:hero', out);
    assert.deepEqual(written, files);
  });

  it("holds the blocks its preview alone uses, and no template's does", async () => {
    const root = tree({
      slugs: ['login'],
      fields: { login: { blocks: ['hero'] } },
      before: r => {
        // The published tree carries both.
        write(r, 'LICENSE', 'MIT License\n');
        write(r, 'NOTICE', 'Notice\n');
        writePart(r, 'block:tones', {
          fields: { dependencies: { 'tone-kit': '^1.0.0' } },
        });
        writePart(r, 'block:hero', {
          fields: { preview: { blocks: ['tones'] } },
          files: {
            ...HERO,
            'preview/App.tsx':
              "import { name } from './blocks/tones';\nexport default () => name;\n",
          },
        });
      },
    });
    assert.deepEqual(problemsOf(root), []);
    const tones = 'src/blocks/tones/index.tsx';
    assert.ok(listTemplateFiles(root, 'block:hero').includes(tones));

    // The template holds the hero, and nothing of what only its preview uses:
    // not in its project, its record, its packages or the published tree.
    const files = await projectFiles(root, 'login');
    const paths = files.map(file => file.path);
    assert.ok(paths.includes('src/blocks/hero/index.tsx'));
    assert.deepEqual(
      paths.filter(path => path.includes('tones')),
      []
    );
    const pkg = files.find(file => file.path === 'package.json');
    assert.doesNotMatch(pkg.content.toString(), /tone-kit/);
    const [record] = readTemplates(root).templates;
    assert.deepEqual(record.parts, ['block:hero']);
    assert.deepEqual(
      [...buildTree(await readSources(root)).keys()].filter(path =>
        path.includes('tones')
      ),
      []
    );

    // So a change to it captures the hero's preview again, and not the
    // template.
    const [preview] = partPreviews(readShared(root));
    assert.deepEqual(preview.parts, ['block:tones']);
    assert.deepEqual(
      touchedTemplates(
        ['templates/_blocks/tones/src/index.tsx'],
        ['login', 'block-hero'],
        slug => (slug === 'login' ? record.parts : preview.parts)
      ).slugs,
      ['block-hero']
    );
  });

  it("takes the part's own entry in place of the shell's", async () => {
    const root = withHero({
      ...HERO,
      'preview/main.tsx': '// first, the mock\n',
    });
    const main = (await projectFiles(root, 'block:hero')).find(
      f => f.path === 'src/main.tsx'
    );
    assert.equal(main.content.toString(), '// first, the mock\n');
  });

  it('needs a preview, a part that passes, and a part at all', async () => {
    const rest = Object.fromEntries(
      Object.entries(HERO).filter(([path]) => path !== 'preview/App.tsx')
    );
    const bare = withHero(rest);
    assert.deepEqual(problemsOf(bare), [], 'a part needs no preview');
    const none = await projectFiles(bare, 'block:hero').catch(e => e);
    assert.ok(none instanceof TemplateError);
    assert.match(
      none.message,
      /hero\/ has no preview\/, so it has no project of its own/
    );
    const broken = withHero({ ...HERO, 'stray.txt': '' });
    const err = await projectFiles(broken, 'block:hero').catch(e => e);
    assert.match(
      err.message,
      /_blocks\/hero\/ fails its checks, so it has no project/
    );
    const gone = await projectFiles(bare, 'scene:sky').catch(e => e);
    assert.match(
      gone.message,
      /scene:sky is no scene: templates\/_scenes\/sky\/ holds no file/
    );
  });

  it('is checked as a project, as a template is', () => {
    const root = withHero({
      ...HERO,
      'preview/App.tsx': "import 'msw';\nexport default function App() {}\n",
    });
    assertOne(
      problemsOf(root),
      /package\.json templates\/_blocks\/hero ships does not declare msw, and templates\/_blocks\/hero\/preview\/App\.tsx imports 'msw'/
    );
  });

  it('checks the packages its tests import, which its project runs', () => {
    const root = withHero({
      ...HERO,
      'test/hero.test.ts': "import { render } from '@testing-library/react';\n",
    });
    assertOne(
      problemsOf(root),
      /does not declare @testing-library\/react, and templates\/_blocks\/hero\/test\/hero\.test\.ts imports/
    );
  });

  it('refuses a preview file that lands on a part', () => {
    const root = withHero({ ...HERO, 'preview/blocks/hero/Hero.tsx': '' });
    assert.ok(
      problemsOf(root).some(p =>
        /hero\/src\/Hero\.tsx and templates\/_blocks\/hero\/preview\/blocks\/hero\/Hero\.tsx both land at src\/blocks\/hero\/Hero\.tsx/.test(
          p
        )
      )
    );
  });
});

describe("a scene's own project, written when it has no preview", () => {
  const sky = {
    'src/index.tsx':
      'export const NightSky = ({ seed }: { seed?: number }) => seed;\n',
  };
  const mascot = { label: 'Turn the key', says: 'The shield turns its key' };

  it("is the base's ScenePreview, handed the scene", async () => {
    const root = tree({
      before: r => writePart(r, 'scene:night-sky', { files: sky }),
    });
    assert.deepEqual(problemsOf(root), []);
    const byPath = Object.fromEntries(
      (await projectFiles(root, 'scene:night-sky')).map(f => [f.path, f])
    );
    assert.ok(byPath['src/ScenePreview.tsx']);
    const app = byPath['src/App.tsx'].content.toString();
    assert.match(
      app,
      /import \{ NightSky as Scene \} from '\.\/scenes\/night-sky';/
    );
    assert.match(app, /scene=\{Scene\}/);
    assert.doesNotMatch(app, /SceneButton/);
    // No template gets the scene's preview.
    const template = tree({
      before: r => writePart(r, 'scene:night-sky', { files: sky }),
      slugs: ['login'],
      fields: { login: { scenes: ['night-sky'] } },
    });
    const paths = listTemplateFiles(template, 'login');
    assert.ok(!paths.includes('src/ScenePreview.tsx'));
    assert.ok(paths.includes('src/scenes/night-sky/index.tsx'));
  });

  it("puts a mascot in the scene kit's button, with its words", async () => {
    const root = tree({
      before: r => {
        writePart(r, SCENE_KIT, {
          files: { 'src/index.ts': 'export const SceneButton = () => null;\n' },
        });
        writePart(r, 'scene:key-shield', {
          files: { 'src/index.tsx': 'export const KeyShield = () => null;\n' },
          fields: { mascot, scenes: ['scene-kit'] },
        });
      },
    });
    assert.deepEqual(problemsOf(root), []);
    const files = await projectFiles(root, 'scene:key-shield');
    const app = files.find(f => f.path === 'src/App.tsx').content.toString();
    assert.match(app, /import \{ SceneButton \} from '\.\/scenes\/scene-kit';/);
    assert.match(
      app,
      /label: "Turn the key",\n {8}says: "The shield turns its key",/
    );
    assert.ok(files.some(f => f.path === 'src/scenes/scene-kit/index.ts'));
    // The kit draws nothing of its own, so it has no project.
    const kit = await projectFiles(root, SCENE_KIT).catch(e => e);
    assert.match(kit.message, /scene-kit\/ has no preview\//);
  });

  it("keeps a scene's own preview, and a block still needs one", async () => {
    const root = tree({
      before: r => {
        writePart(r, 'scene:night-sky', {
          files: { ...sky, 'preview/App.tsx': 'export default () => null;\n' },
        });
        writePart(r, 'block:hero');
      },
    });
    const files = await projectFiles(root, 'scene:night-sky');
    assert.equal(
      files.find(f => f.path === 'src/App.tsx').content.toString(),
      'export default () => null;\n'
    );
    assert.ok(!files.some(f => f.path === 'src/ScenePreview.tsx'));
    const block = await projectFiles(root, 'block:hero').catch(e => e);
    assert.match(block.message, /hero\/ has no preview\//);
  });

  it('refuses a scene whose component would start with a digit', async () => {
    const root = tree({
      before: r =>
        writePart(r, 'scene:8bit-sky', {
          files: { 'src/index.tsx': 'export const x = 1;\n' },
        }),
    });
    const err = await projectFiles(root, 'scene:8bit-sky').catch(e => e);
    assert.match(
      err.message,
      /8bit-sky\/: a scene exports a component named after its folder \(8bitSky\)/
    );
  });

  it("draws the scene alone at the card's page, which the shell reads", () => {
    const shell = readFileSync(
      join(REPO, BASE_DIR, 'scene-preview', 'ScenePreview.tsx'),
      'utf8'
    );
    const hash = CARD_PAGE.slice(1);
    assert.match(hash, /^#[a-z]+$/);
    assert.ok(shell.includes(`const CARD = '${hash}';`), shell);
  });

  it('hands a scene with kinds the names of its kinds, the default first', async () => {
    const root = tree({
      before: r =>
        writePart(r, 'scene:homes', {
          files: { 'src/index.tsx': 'export const Homes = () => null;\n' },
          fields: {
            description: 'A house.',
            kinds: { house: 'A house.', 'town-house': 'A town house.' },
          },
        }),
    });
    assert.deepEqual(problemsOf(root), []);
    const app = (await projectFiles(root, 'scene:homes'))
      .find(f => f.path === 'src/App.tsx')
      .content.toString();
    assert.match(app, /\n {6}kinds=\{\["house","town-house"\]\}\n/);
    // A scene without kinds is handed none.
    assert.doesNotMatch(
      scenePreviewApp({ name: 'sky', title: 'Sky' }),
      /kinds/
    );
  });

  it('names a component after its folder', () => {
    assert.equal(pascalName('key-shield'), 'KeyShield');
    assert.equal(pascalName('ops-sky'), 'OpsSky');
    assert.equal(pascalName('sky'), 'Sky');
    assert.match(
      scenePreviewApp({ name: 'sky', title: 'Sky "night"' }),
      /title=\{"Sky \\"night\\""\}/
    );
  });
});

describe("a part's own project, listed for its captures", () => {
  it('goes by a slug no template takes', () => {
    assert.equal(partSlug('block:hero'), 'block-hero');
    assert.equal(partSlug('scene:night-sky'), 'scene-night-sky');
    assert.deepEqual(PART_SLUG_PREFIXES, ['block-', 'scene-']);
    const root = tree({ slugs: ['block-party', 'scene-setter'] });
    const problems = readTemplates(root).problems;
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.match(
      problems[0],
      /block-party\/ starts with "block-", which a part's own project goes by/
    );
    assert.match(problems[1], /scene-setter\/ starts with "scene-"/);
  });

  it('gives none of the kits in the library a project', () => {
    const slugs = partPreviews(readShared(REPO)).map(({ slug }) => slug);
    assert.ok(slugs.includes('scene-key-shield'));
    assert.deepEqual(
      slugs.filter(slug => /^scene-.*-kit$/.test(slug)),
      []
    );
  });

  it('is every part with a preview, and every scene but a kit', () => {
    const root = tree({
      before: r => {
        writePart(r, 'block:hero', { files: HERO });
        writePart(r, 'block:bare');
        writePart(r, SCENE_KIT);
        writePart(r, 'scene:hill-kit', { fields: { scenes: ['scene-kit'] } });
        writePart(r, 'scene:sky', { fields: { scenes: ['scene-kit'] } });
      },
    });
    const shared = readShared(root);
    assert.deepEqual(
      [...shared.parts.values()].filter(hasPreview).map(p => p.id),
      ['block:hero', 'scene:sky']
    );
    assert.deepEqual(partPreviews(shared), [
      {
        slug: 'block-hero',
        target: 'block:hero',
        dir: 'templates/_blocks/hero',
        title: 'hero',
        description: 'The hero block.',
        pages: [{ path: '/', title: 'hero' }],
        scheme: 'both',
        viewports: ['desktop'],
        parts: [],
      },
      {
        slug: 'scene-sky',
        target: 'scene:sky',
        dir: 'templates/_scenes/sky',
        title: 'sky',
        description: 'The sky scene.',
        // A written preview has the card's page too.
        pages: [
          { path: '/', title: 'sky' },
          { path: CARD_PAGE, title: 'sky, alone' },
        ],
        scheme: 'both',
        viewports: ['desktop'],
        parts: [SCENE_KIT],
      },
    ]);
    // So does a scene with a preview of its own.
    const own = tree({
      before: r => {
        writePart(r, SCENE_KIT);
        writePart(r, 'scene:card', {
          files: { 'preview/App.tsx': 'export default () => null;\n' },
        });
      },
    });
    assert.deepEqual(
      partPreviews(readShared(own))[0].pages.map(page => page.path),
      ['/', CARD_PAGE]
    );
    // A mascot whose preview is written needs the kit, though it names none.
    const mascot = tree({
      before: r => {
        writePart(r, SCENE_KIT);
        writePart(r, 'scene:shield', {
          fields: { mascot: { label: 'Turn', says: 'Turned' } },
        });
      },
    });
    assert.deepEqual(partPreviews(readShared(mascot))[0].parts, [SCENE_KIT]);
  });
});

describe("a project's CLAUDE.md", () => {
  const kit = root => {
    writePart(root, 'block:hero', { files: HERO });
    writePart(root, 'scene:sky', {
      fields: { description: 'A night sky over a city.' },
    });
  };
  /** The CLAUDE.md the project of `slug` in `root` ships, as text. */
  const guideOf = async (root, slug = 'login') =>
    (await projectFiles(root, slug))
      .find(file => file.path === 'CLAUDE.md')
      ?.content.toString();

  it('names the kinds of a scene with kinds, the default first', async () => {
    const root = tree({
      before: r =>
        writePart(r, 'scene:homes', {
          fields: {
            description: 'A house.',
            kinds: {
              house: 'A house.',
              cottage: 'A cottage.',
              loft: 'A loft.',
            },
          },
        }),
      slugs: ['login'],
      fields: { login: { scenes: ['homes'] } },
    });
    assert.deepEqual(problemsOf(root), []);
    assert.match(
      await guideOf(root),
      /\n- `src\/scenes\/homes\/`: A house\. Its `kind` prop picks the picture: `house` \(the default\), `cottage`, `loft`\.\n/
    );
  });

  it('says where the sources of its exports are, when it has one', async () => {
    const root = tree({ slugs: ['login'] });
    write(root, 'templates/login/design/icon.svg', '<svg/>');
    stage(root);
    assert.match(
      await guideOf(root),
      /- `design\/`: the SVG sources its PNG images are rendered from\. Change a source, then render its PNG again at the width and height its root `<svg>` declares, times the `exportOf\.scale` its PNG's entry in `image-provenance\.json` gives\./
    );
  });

  it("is the base's guide, written from the manifest and the parts", async () => {
    const root = tree({
      before: kit,
      slugs: ['login'],
      fields: {
        login: {
          blocks: ['hero'],
          scenes: ['sky'],
          pages: [
            { path: '/', title: 'Sign in' },
            { path: '/help', title: 'Help' },
          ],
        },
      },
    });
    assert.deepEqual(problemsOf(root), []);
    const guide = await guideOf(root);
    assert.ok(guide.startsWith('# Login\n\nA sign-in page.\n'), guide);
    assert.match(guide, /```bash\nnpm install\nnpm run dev\n```/);
    assert.match(guide, /- `\/`: Sign in\n- `\/help`: Help/);
    assert.match(guide, /- `src\/blocks\/hero\/`: The hero block\./);
    assert.match(guide, /- `src\/scenes\/sky\/`: A night sky over a city\.\n/);
    assert.match(guide, /- `public\/`: its images/);
    assert.doesNotMatch(guide, /`design\/`/);
    assert.match(
      guide,
      /## hero\n\nIn `src\/blocks\/hero\/`\.\n\n### Props\n\nIt takes a `title`\./
    );
    assert.doesNotMatch(guide, /bestax:generated/);
    // Blank lines inside a part's code stay as written, and none doubles
    // outside it.
    assert.match(guide, /```tsx\n<Hero \/>\n\n\n<Hero \/>\n```/);
    assert.doesNotMatch(guide.replace(/```tsx[\s\S]*?```/, 'code'), /\n\n\n/);
    assert.ok(guide.endsWith('\n') && !guide.endsWith('\n\n'));
    const paths = listTemplateFiles(root, 'login');
    assert.ok(!paths.includes(PROJECT_GUIDE));
    // A part's own project has none.
    assert.ok(!listTemplateFiles(root, 'block:hero').includes('CLAUDE.md'));
  });

  it("is a template's own guide in the base's place, regions kept", async () => {
    const root = tree({ slugs: ['login'] });
    const own = [
      '<!-- bestax:generated title -->',
      '<!-- /bestax:generated title -->',
      '',
      'Our own words.',
      '',
      ...GUIDE_REGIONS.filter(id => id !== 'title').flatMap(id => [
        `<!-- bestax:generated ${id} -->`,
        `<!-- /bestax:generated ${id} -->`,
      ]),
      '',
    ].join('\n');
    write(root, `templates/login/${PROJECT_GUIDE}`, own);
    stage(root);
    assert.deepEqual(problemsOf(root), []);
    assert.ok((await guideOf(root)).startsWith('# Login\n\nOur own words.\n'));
    write(root, `templates/login/${PROJECT_GUIDE}`, 'No regions.\n');
    stage(root);
    assertOne(
      problemsOf(root),
      /login\/CLAUDE\.project\.md has no region for title, about, run, pages, layout, parts/
    );
    write(
      root,
      `templates/login/${PROJECT_GUIDE}`,
      '<!-- bestax:generated about -->\n'
    );
    stage(root);
    assertOne(
      problemsOf(root),
      /opens generated region "about" but it is never closed/
    );
  });

  it("refuses an agent's guide in any folder, at any depth and in any case", () => {
    const root = tree({
      before: r => {
        writePart(r, 'block:hero', {
          files: { ...HERO, 'CLAUDE.md': '', 'src/claude.md': '' },
        });
        writePart(r, 'scene:sky', { files: { 'root/AGENTS.md': '' } });
        write(r, `${BASE_DIR}/preview/CLAUDE.md`, '');
      },
      slugs: ['login'],
      fields: { login: { blocks: ['hero'] } },
    });
    write(root, 'templates/login/CLAUDE.md', '# Mine\n');
    write(root, 'templates/login/src/AGENTS.md', '# Mine\n');
    stage(root);
    const problems = problemsOf(root);
    const guides = problems.filter(p =>
      /an agent working in this repository loads any (CLAUDE|AGENTS|claude)\.md as its own instructions/.test(
        p
      )
    );
    assert.deepEqual(guides.map(p => p.split(':')[0]).sort(), [
      'templates/_base/preview/CLAUDE.md',
      'templates/_blocks/hero/CLAUDE.md',
      'templates/_blocks/hero/src/claude.md',
      'templates/_scenes/sky/root/AGENTS.md',
      'templates/login/CLAUDE.md',
      'templates/login/src/AGENTS.md',
    ]);
    assert.match(guides[0], /so give its notes that name$/);
    assert.match(guides[0], /written from CLAUDE\.project\.md/);
    // Each is named once, as a guide, and nothing else says it again.
    assert.ok(
      !problems.some(p =>
        /written for each project|is not part of a block's folder/.test(p)
      ),
      problems.join('\n')
    );
  });

  it("checks a part's notes once, used or not, for a fence left open", () => {
    const root = tree({
      before: r => {
        writePart(r, 'block:high', {
          files: {
            [PROJECT_GUIDE]: '## High\n\n```md\n# in a fence\n```\n',
          },
        });
        writePart(r, 'block:open', {
          files: { [PROJECT_GUIDE]: '### Usage\n\n```tsx\n<Open />\n' },
        });
        writePart(r, 'block:last', {
          files: { [PROJECT_GUIDE]: '### Usage\n\n```' },
        });
        writePart(r, 'block:fine', {
          files: { [PROJECT_GUIDE]: '### Usage\n\n```tsx\n<Fine />\n```\n' },
        });
      },
    });
    const { problems, broken } = readParts(root);
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.match(
      problems[0],
      /last\/CLAUDE\.project\.md opens a code fence on line 3 and never closes it/
    );
    assert.match(
      problems[1],
      /open\/CLAUDE\.project\.md opens a code fence on line 3/
    );
    assert.deepEqual([...broken].sort(), ['block:last', 'block:open']);
  });

  it("takes a part's headings down beneath its own section", () => {
    // The highest heading lands at ###, and the rest keep their distance.
    assert.equal(
      partNotes('# Top\n\n## Next\n\nText #1\n\n```md\n# code\n```\n#### Deep'),
      '### Top\n\n#### Next\n\nText #1\n\n```md\n# code\n```\n###### Deep'
    );
    assert.equal(partNotes('## A\n\n##### B\n'), '### A\n\n###### B\n');
    // Notes already at ### or below, or with no heading, keep theirs.
    assert.equal(partNotes('### A\n#### B'), '### A\n#### B');
    assert.equal(partNotes('Plain text.\n#hashtag'), 'Plain text.\n#hashtag');
  });

  it("refuses a part's root/ that would be a project's guide or record", () => {
    const root = tree({
      before: r =>
        writePart(r, 'block:hero', {
          files: {
            'root/CLAUDE.project.md': '',
            'root/image-provenance.json': '{}',
          },
        }),
    });
    const problems = readParts(root).problems;
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.ok(
      problems.every(p =>
        /is written for it, so a part gives its notes in CLAUDE\.project\.md/.test(
          p
        )
      )
    );
  });

  it('writes a guide from a manifest that breaks its schema', () => {
    const made = projectGuide(REPO, `${BASE_DIR}/${PROJECT_GUIDE}`, {
      manifest: { title: 'T', pages: [null, { path: '/', title: 'Home' }] },
      parts: [],
      paths: [],
    });
    assert.match(made.text, /^# T\n/);
    assert.match(made.text, /- `\/`: Home/);
    assert.match(
      projectGuide(REPO, `${BASE_DIR}/${PROJECT_GUIDE}`, {
        manifest: null,
        parts: [],
        paths: [],
      }).text,
      /^# \n/
    );
  });

  it('reads a guide that is gone as empty', () => {
    const made = projectGuide(scratch(), 'nowhere.md', {
      parts: [],
      paths: [],
    });
    assert.match(made.problems[0], /nowhere\.md has no region for title/);
    assert.equal(made.text, '\n');
  });
});

describe("a template's record of images, with its scenes'", () => {
  const drawing = {
    path: 'test/sky.svg',
    sha256: 'a'.repeat(64),
    origin: 'original',
    made: '2026-12-15',
    madeBy: 'bestax',
    method: 'Written as an SVG component.',
    depicts: 'A night sky over a city.',
    license: "MIT, under this template's LICENSE",
  };
  const withSky = (record, own) =>
    tree({
      before: r => {
        writePart(r, 'scene:sky', {
          files: {
            'src/index.tsx': 'export const Sky = () => null;\n',
            'test/sky.svg': '<svg/>',
            ...(record === undefined
              ? {}
              : { 'image-provenance.json': JSON.stringify(record) }),
          },
        });
        if (own !== undefined) {
          write(r, 'templates/login/image-provenance.json', own);
        }
      },
      slugs: ['login'],
      fields: { login: { scenes: ['sky'] } },
    });
  const recordOf = async root =>
    JSON.parse(
      (await projectFiles(root, 'login'))
        .find(file => file.path === 'image-provenance.json')
        .content.toString()
    );
  const shipped = {
    ...drawing,
    path: 'src/scenes/sky/index.tsx',
    sha256: createHash('sha256')
      .update('export const Sky = () => null;\n')
      .digest('hex'),
  };

  it('gets an entry for each scene, hashed as it ships', async () => {
    const root = withSky({ scene: 'sky', images: [drawing] });
    assert.deepEqual(await recordOf(root), {
      template: 'login',
      images: [shipped],
    });
  });

  it("carries every field of a third-party drawing's entry", async () => {
    const credited = {
      path: 'test/sky.svg',
      sha256: 'a'.repeat(64),
      origin: 'third-party',
      source: 'https://example.com/sky',
      author: 'A. Painter',
      licenseName: 'CC0 1.0',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      retrieved: '2026-12-15',
      depicts: 'A sky.',
      license: 'CC0 1.0',
    };
    const root = withSky({ scene: 'sky', images: [credited] });
    assert.deepEqual((await recordOf(root)).images, [
      { ...credited, path: shipped.path, sha256: shipped.sha256 },
    ]);
  });

  it("ships a template's record that is no record as it is", async () => {
    for (const own of ['null', '[]', '"x"']) {
      const root = withSky({ scene: 'sky', images: [drawing] }, own);
      const files = await projectFiles(root, 'login');
      assert.equal(
        files.find(f => f.path === 'image-provenance.json').content.toString(),
        own
      );
    }
  });

  it("keeps the template's own entries ahead of them", async () => {
    const mine = { path: 'public/x.svg', sha256: 'b'.repeat(64) };
    const root = withSky(
      { scene: 'sky', images: [drawing] },
      JSON.stringify({ template: 'login', images: [mine] })
    );
    assert.deepEqual((await recordOf(root)).images, [mine, shipped]);
  });

  it('ships the record as it is when no scene has one, or it is no JSON', async () => {
    const none = withSky(undefined, '{"template":"login","images":[]}');
    const files = await projectFiles(none, 'login');
    assert.equal(
      files.find(f => f.path === 'image-provenance.json').content.toString(),
      '{"template":"login","images":[]}'
    );
    // A template's record that is no JSON ships as it is, for the image
    // check to name.
    const broken = withSky({ scene: 'sky', images: [drawing] }, '{');
    assert.equal(
      (await projectFiles(broken, 'login'))
        .find(f => f.path === 'image-provenance.json')
        .content.toString(),
      '{'
    );
    const bad = sceneRecord(scratch(), 'login', { source: 'gone.json' }, [
      {
        kind: 'scene',
        name: 'sky',
        dir: 'nowhere',
        files: ['image-provenance.json', 'src/index.tsx'],
      },
    ]);
    assert.deepEqual(bad, { text: undefined, problems: [] });
  });

  describe('of a scene with kinds', () => {
    const kinds = {
      city: 'A night sky over a city.',
      sea: 'A night sky over the sea.',
    };
    const sea = {
      ...drawing,
      path: 'test/sky-sea.svg',
      made: '2026-12-18',
      depicts: kinds.sea,
    };
    const withKinds = images =>
      tree({
        before: r =>
          writePart(r, 'scene:sky', {
            fields: { description: kinds.city, kinds },
            files: {
              'src/index.tsx': 'export const Sky = () => null;\n',
              'test/sky.svg': '<svg/>',
              'test/sky-sea.svg': '<svg/>',
              'image-provenance.json': JSON.stringify({ scene: 'sky', images }),
            },
          }),
        slugs: ['login'],
        fields: { login: { scenes: ['sky'] } },
      });

    it('gets one entry for the file that draws them all, naming each kind, dated by the newest', async () => {
      const root = withKinds([drawing, sea]);
      assert.deepEqual((await recordOf(root)).images, [
        {
          ...shipped,
          made: '2026-12-18',
          depicts:
            "Its kind prop picks one of these pictures, the first when it's " +
            'given none. city: A night sky over a city. sea: A night sky over the sea.',
        },
      ]);
      assert.equal(
        kindsDepicted([{ kind: 'a', depicts: 'An a.' }]),
        "Its kind prop picks one of these pictures, the first when it's given none. a: An a."
      );
    });

    it('names a kind whose drawing has no entry', () => {
      const root = withKinds([drawing]);
      assert.ok(
        readTemplates(root).problems.some(p =>
          /_scenes\/sky\/image-provenance\.json has no entry for test\/sky-sea\.svg/.test(
            p
          )
        )
      );
    });
  });

  it('names a scene record with no entry for its drawing', () => {
    const root = withSky({ scene: 'sky', images: [] });
    assert.ok(
      readTemplates(root).problems.some(p =>
        /_scenes\/sky\/image-provenance\.json has no entry for test\/sky\.svg/.test(
          p
        )
      )
    );
  });
});

describe('the base', () => {
  it('refuses tooling files, and needs a package.json that is an object', () => {
    const root = tree({
      slugs: ['login'],
      before: r => {
        write(r, `${BASE_DIR}/yarn.lock`, '');
        write(r, `${BASE_DIR}/${BASE_PACKAGE}`, '[]');
      },
    });
    const { base, problems } = readShared(root);
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.match(problems[0], /templates\/_base carries yarn\.lock/);
    assert.match(problems[1], /_base\/package\.json is not a JSON object/);
    assert.ok(!base.files.includes('yarn.lock'));
    // With no package.json to start from, a project has none.
    assert.ok(
      checkTemplates(root).some(p =>
        /login is missing package\.json in the project/.test(p)
      )
    );
  });

  it('reaches no project when the fixture has none', () => {
    const root = fixtureRepo();
    roots.push(root);
    const shared = readShared(root);
    assert.deepEqual(shared.problems, []);
    assert.equal(shared.base.pkg, undefined);
    const project = composeProject(root, 'nope', shared, {});
    assert.deepEqual(project.files, []);
  });
});

describe('no Tailwind CSS and no shadcn', () => {
  const TAILWIND = /no template, block or scene uses Tailwind CSS or shadcn/;

  it('knows each of their packages, and none of bestax', () => {
    const banned = name => BANNED_PACKAGES.some(p => p.test(name));
    for (const name of [
      'tailwindcss',
      'tailwindcss-animate',
      '@tailwindcss/vite',
      'tailwind-merge',
      'tw-animate-css',
      'class-variance-authority',
      'shadcn',
      'shadcn-ui',
      '@shadcn/ui',
      '@radix-ui/react-dialog',
    ]) {
      assert.ok(banned(name), name);
    }
    for (const name of [
      '@allxsmith/bestax-bulma',
      'react',
      'tailwind',
      'my-tailwindcss',
      'radix-ui-colors',
    ]) {
      assert.ok(!banned(name), name);
    }
  });

  it("refuses them in a template's manifest", () => {
    const root = tree({
      slugs: ['login'],
      fields: {
        login: {
          dependencies: { tailwindcss: '^4.1.0' },
          devDependencies: { '@radix-ui/react-slot': '^1.2.0' },
        },
      },
    });
    const problems = problemsOf(root).filter(p => TAILWIND.test(p));
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.match(
      problems[0],
      /login\/template\.json names tailwindcss in `dependencies`/
    );
    assert.match(
      problems[1],
      /login\/template\.json names @radix-ui\/react-slot in `devDependencies`/
    );
  });

  it("refuses them in a part's manifest and its preview's packages", () => {
    const root = tree({
      before: r => {
        writePart(r, 'block:card', {
          fields: { dependencies: { 'class-variance-authority': '^0.7.1' } },
        });
        writePart(r, 'scene:sky', {
          fields: { preview: { devDependencies: { shadcn: '^3.5.0' } } },
        });
      },
    });
    const { problems, broken } = readParts(root);
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.match(
      problems[0],
      /_blocks\/card\/block\.json names class-variance-authority in `dependencies`; no template/
    );
    assert.match(
      problems[1],
      /_scenes\/sky\/block\.json names shadcn in `preview\.devDependencies`/
    );
    assert.deepEqual([...broken].sort(), ['block:card', 'scene:sky']);
  });

  it("refuses them in the base's package.json", () => {
    const root = tree({
      before: r => {
        const at = join(r, BASE_DIR, BASE_PACKAGE);
        const pkg = JSON.parse(readFileSync(at, 'utf8'));
        pkg.devDependencies['@tailwindcss/vite'] = '^4.1.0';
        write(r, `${BASE_DIR}/${BASE_PACKAGE}`, JSON.stringify(pkg));
      },
    });
    assertOne(
      readShared(root).problems,
      /_base\/package\.json names @tailwindcss\/vite in `devDependencies`/
    );
  });

  it('refuses a Tailwind directive in any stylesheet under templates/', () => {
    const root = tree({
      slugs: ['login'],
      before: r => {
        write(
          r,
          'templates/_blocks/hero/src/hero.css',
          '.a {\n  @apply p-4;\n}\n'
        );
        write(r, 'templates/_scenes/sky/src/sky.scss', '@tailwind base;\n');
        write(r, 'templates/_base/preview/v4.css', "@import 'tailwindcss';\n");
        write(r, 'templates/_base/preview/conf.css', '@config "./tw.js";\n');
        // A Sass line comment is no code; a CSS file has none.
        write(r, 'templates/_base/preview/note.scss', '// no @apply here\n');
        write(r, 'templates/_base/preview/slash.css', '.a {} // @apply x;\n');
        // Only a directive counts: a comment, a word or a near name don't.
        write(
          r,
          'templates/_base/preview/fine.css',
          [
            '/* never @apply here, nor @tailwind */',
            '.applied { content: "apply"; }',
            "@import './tailwindcss-free.css';",
            '@media (min-width: 40em) { .a { color: var(--bulma-text); } }',
            '',
          ].join('\n')
        );
      },
    });
    const paths = trackedTemplates(root);
    const problems = styleProblems(root, paths);
    assert.equal(problems.length, 5, problems.join('\n'));
    assert.match(problems[0], /_base\/preview\/conf\.css uses `@config`/);
    assert.match(problems[1], /_base\/preview\/slash\.css uses `@apply`/);
    assert.match(
      problems[2],
      /_base\/preview\/v4\.css uses `@import 'tailwindcss'`, which only Tailwind CSS reads/
    );
    assert.match(problems[3], /_blocks\/hero\/src\/hero\.css uses `@apply`/);
    assert.match(problems[4], /_scenes\/sky\/src\/sky\.scss uses `@tailwind`/);
    // The checks run it over the tree.
    write(root, 'templates/login/src/index.css', '@tailwind utilities;\n');
    stage(root);
    assert.ok(
      problemsOf(root).some(p =>
        /templates\/login\/src\/index\.css uses `@tailwind`/.test(p)
      )
    );
  });

  it('finds none of either in the repo', () => {
    const tracked = trackedTemplates(REPO);
    assert.deepEqual(styleProblems(REPO, tracked), []);
    assert.deepEqual(
      checkTemplates(REPO).filter(p => TAILWIND.test(p)),
      []
    );
  });
});

describe("Bulma's stylesheet, ahead of a project's own", () => {
  const CSS = "import '@allxsmith/bestax-bulma/bestax.css';\n";
  const APP = "import App from './App.tsx';\n";
  const ORDER =
    /src\/main\.tsx must import @allxsmith\/bestax-bulma\/bestax\.css ahead of/;
  const SPLIT = /must keep a build's stylesheets in one file/;

  /** The problems of a template whose `file` holds `text`. */
  function withFile(file, text) {
    const root = tree({ slugs: ['one'] });
    write(root, `templates/${file}`, text);
    stage(root);
    return problemsOf(root);
  }
  const withMain = text => withFile('one/src/main.tsx', text);

  it('comes first in src/main.tsx, after packages that bring no styles', () => {
    assert.deepEqual(
      withMain(`import { StrictMode } from 'react';\n${CSS}${APP}`),
      []
    );
    assert.deepEqual(withMain(`${CSS}import './index.css';\n${APP}`), []);
  });

  it("names a main.tsx where the project's own code or styles come first", () => {
    for (const text of [
      `${APP}${CSS}`,
      `import './index.css';\n${CSS}${APP}`,
      `import '@fontsource/inter/400.css';\n${CSS}${APP}`,
      APP,
      `// ${CSS}${APP}`,
    ]) {
      assert.ok(
        withMain(text).some(p => ORDER.test(p)),
        text
      );
    }
  });

  it('names a Vite config that lets a build split the stylesheets', () => {
    const config = `import { defineConfig } from 'vite';\nexport default defineConfig({ build: { ${STYLES_GROUP}] } } } } });\n`;
    const problems = withFile('_base/vite.config.ts', config);
    assert.deepEqual(problems, []);
    for (const text of [
      'export default {};\n',
      // Grouping some of the stylesheets, or none, leaves the rest split.
      config.replace(/test: \/.*?\$\//, 'test: /bulma/'),
      `/* ${config} */ export default {};\n`,
      `// ${STYLES_GROUP}\nexport default {};\n`,
    ]) {
      assert.match(withFile('_base/vite.config.ts', text)[0], SPLIT, text);
    }
  });

  it("holds a config that takes the base's place to it, in every project", () => {
    const root = tree({
      before: r =>
        writePart(r, 'block:hero', {
          files: { ...HERO, 'root/vite.config.ts': 'export default {};\n' },
        }),
      slugs: ['one', 'two'],
      fields: { one: { blocks: ['hero'] } },
    });
    const problems = problemsOf(root);
    assert.equal(problems.length, 2, problems.join('\n'));
    for (const at of ['templates/one', 'templates/_blocks/hero']) {
      assert.ok(
        problems.some(p =>
          p.startsWith(
            `templates/_blocks/hero/root/vite.config.ts, which ${at} ships,`
          )
        ),
        at
      );
    }
  });

  it('holds in every project the repo ships', () => {
    assert.deepEqual(
      checkTemplates(REPO).filter(p => ORDER.test(p) || SPLIT.test(p)),
      []
    );
  });
});

describe('the page viewer every template holds', () => {
  /** The viewer's folder, with a preview, as its block holds it. */
  const VIEWER = {
    'src/index.ts': "export { page } from './handle.ts';\n",
    'src/handle.ts': 'export const page = (title: string) => ({ title });\n',
    'preview/App.tsx': 'export default function App() {}\n',
  };
  const START =
    "void import('./blocks/page-viewer').then(v => v.showPageViewer());\n";

  /** A fixture with the viewer and `slugs`, each starting it unless `idle`. */
  function viewerTree({ slugs = ['one'], fields = {}, idle = [], files } = {}) {
    const root = tree({
      before: r =>
        writePart(r, PAGE_VIEWER, {
          files: { ...VIEWER, ...files },
          fields: { internal: true },
        }),
      slugs,
      fields,
    });
    for (const slug of slugs) {
      if (idle.includes(slug)) continue;
      write(
        root,
        `templates/${slug}/src/main.tsx`,
        `import '@allxsmith/bestax-bulma/bestax.css';\nimport App from './App.tsx';\n${START}`
      );
    }
    stage(root);
    return root;
  }

  /** The data a project's PAGE_VIEWER_INFO holds. */
  const infoOf = files => {
    const file = files.find(f => f.path === PAGE_VIEWER_INFO);
    const text = file.content.toString();
    assert.match(text, /^\/\/ What the page viewer knows/);
    return JSON.parse(
      text.slice(text.indexOf('= ') + 2, text.lastIndexOf(';'))
    );
  };

  it("joins every template's project, though no manifest names it", async () => {
    const root = viewerTree({ slugs: ['one', 'two'] });
    assert.deepEqual(problemsOf(root), []);
    for (const record of readTemplates(root).templates) {
      assert.deepEqual(record.blocks, []);
      assert.deepEqual(record.parts, [PAGE_VIEWER]);
      const paths = await listTemplateFiles(root, record.slug);
      assert.ok(paths.includes('src/blocks/page-viewer/handle.ts'));
      assert.ok(paths.includes(PAGE_VIEWER_INFO));
    }
  });

  it('joins no project in a checkout without its folder', async () => {
    const root = tree({ slugs: ['one'] });
    assert.deepEqual(problemsOf(root), []);
    assert.deepEqual(readTemplates(root).templates[0].parts, []);
    const paths = await listTemplateFiles(root, 'one');
    assert.ok(!paths.some(path => path.startsWith('src/blocks/')), paths);
  });

  it("tells the viewer each template's title, links, schemes and pages", async () => {
    const root = viewerTree({
      fields: {
        one: {
          title: 'One',
          scheme: 'both',
          pages: [
            { path: '/', title: 'Home' },
            { path: '/#/fruits', title: 'Fruits' },
          ],
        },
      },
    });
    assert.deepEqual(problemsOf(root), []);
    assert.deepEqual(infoOf(await projectFiles(root, 'one')), {
      title: 'One',
      gallery: 'https://bestax.io/templates/one',
      stackblitz: stackblitzFolder('one'),
      scheme: 'both',
      pages: [
        { path: '/', title: 'Home' },
        { path: '/#/fruits', title: 'Fruits' },
      ],
      demo: false,
      schemeSwitch: false,
    });
    assert.equal(
      stackblitzFolder('one'),
      'https://stackblitz.com/github/allxsmith/bestax-templates/tree/main/one'
    );
  });

  it("tells it its own project's title, with no StackBlitz link and no pages", async () => {
    const root = viewerTree();
    assert.deepEqual(infoOf(await projectFiles(root, PAGE_VIEWER)), {
      title: 'page-viewer',
      gallery: 'https://bestax.io/templates/blocks',
      stackblitz: null,
      scheme: 'both',
      pages: [],
      demo: false,
      schemeSwitch: false,
    });
    // A part's own project that doesn't hold the viewer gets no such file.
    const hero = tree({
      before: r => writePart(r, 'block:hero', { files: HERO }),
    });
    const paths = await listTemplateFiles(hero, 'block:hero');
    assert.ok(!paths.includes(PAGE_VIEWER_INFO), paths);
  });

  it('says the demo paths answer once a part it holds has a mock for them', async () => {
    const root = viewerTree({ fields: { one: { blocks: ['accounts'] } } });
    writePart(root, 'block:accounts', {
      fields: { demoApi: true, blocks: ['page-viewer'] },
      files: { 'preview/App.tsx': 'export default function App() {}\n' },
    });
    stage(root);
    assert.deepEqual(problemsOf(root), []);
    assert.equal(infoOf(await projectFiles(root, 'one')).demo, true);
    assert.equal(infoOf(await projectFiles(root, 'block:accounts')).demo, true);
    assert.equal(infoOf(await projectFiles(root, PAGE_VIEWER)).demo, false);
  });

  it('lets it switch the scheme only where the template keeps it in the store', async () => {
    const root = viewerTree({
      slugs: ['own', 'store', 'pinned'],
      fields: {
        own: { scheme: 'both' },
        store: { scheme: 'both', blocks: ['color-scheme'] },
        pinned: { scheme: 'light', blocks: ['color-scheme'] },
      },
    });
    writePart(root, 'block:color-scheme', {
      files: { 'preview/App.tsx': 'export default function App() {}\n' },
    });
    writePart(root, 'block:accounts', {
      fields: { blocks: ['page-viewer'] },
      files: { 'preview/App.tsx': 'export default function App() {}\n' },
    });
    // The viewer brings the store into every project, as the real one does.
    write(
      root,
      'templates/_blocks/page-viewer/block.json',
      JSON.stringify(
        partManifest(PAGE_VIEWER, { internal: true, blocks: ['color-scheme'] })
      )
    );
    stage(root);
    assert.deepEqual(problemsOf(root), []);
    const switches = async target =>
      infoOf(await projectFiles(root, target)).schemeSwitch;
    // A switch of its own, which the viewer's would fall out of step with.
    assert.equal(await switches('own'), false);
    assert.equal(await switches('store'), true);
    // One scheme, pinned: nothing to switch.
    assert.equal(await switches('pinned'), false);
    // The viewer's own project names the store, and shows the switch. A part
    // that holds the store only through the viewer sets its scheme itself.
    assert.equal(await switches(PAGE_VIEWER), true);
    assert.equal(await switches('block:accounts'), false);
  });

  it('writes what a broken manifest leaves, for the checks to name', () => {
    const text = pageViewerInfo('one', {
      pages: [{ path: '/' }, 'x', { path: '/a', title: 'A' }],
    });
    assert.match(text, /"title": "one"/);
    assert.match(text, /"scheme": "both"/);
    assert.match(text, /"pages": \[\n {4}\{\n {6}"path": "\/a"/);
    assert.match(text, /import type \{ TemplateInfo \} from '\.\/info\.ts';/);
  });

  it('refuses a manifest that names it, and a copy of its written file', () => {
    assertOne(
      problemsOf(viewerTree({ fields: { one: { blocks: ['page-viewer'] } } })),
      /one\/template\.json names the page viewer in `blocks`, which every template's project holds already/
    );
    const copied = problemsOf(
      viewerTree({ files: { 'src/template.ts': 'export {};\n' } })
    );
    assert.ok(copied.length > 0);
    for (const problem of copied) {
      assert.match(
        problem,
        /page-viewer\/src\/template\.ts: src\/blocks\/page-viewer\/template\.ts is written for each project, so delete this one/
      );
    }
  });

  it('names a template whose own code never starts it', () => {
    assertOne(
      problemsOf(viewerTree({ slugs: ['one', 'two'], idle: ['two'] })),
      /^templates\/two\/src\/ never starts the page viewer, which every template ships: add the line templates\/_blocks\/page-viewer\/CLAUDE\.project\.md gives/
    );
    // A call in a file outside src/, or in a stylesheet, starts nothing.
    const root = viewerTree({ idle: ['one'] });
    write(
      root,
      'templates/one/README.md',
      `${START}\n\n${devCommand('one')}\n`
    );
    write(root, 'templates/one/src/index.css', `/* ${START} */`);
    stage(root);
    assertOne(problemsOf(root), /one\/src\/ never starts the page viewer/);
  });

  it('reaches every template when it changes', () => {
    const root = viewerTree({ slugs: ['one', 'two'] });
    const { templates } = readTemplates(root);
    const bySlug = new Map(templates.map(t => [t.slug, t]));
    assert.deepEqual(
      touchedTemplates(
        ['templates/_blocks/page-viewer/src/handle.ts'],
        [...bySlug.keys()],
        slug => bySlug.get(slug).parts
      ),
      { slugs: ['one', 'two'], recapture: false }
    );
  });

  it("keeps the key and value that hide it in one place with the viewer's", () => {
    const entry = readFileSync(
      join(REPO, partDir(PAGE_VIEWER), 'src', 'index.ts'),
      'utf8'
    );
    assert.ok(
      entry.includes(`HIDE_KEY = '${PAGE_VIEWER_HIDDEN.key}'`),
      'the viewer reads the key the screenshots write'
    );
    assert.ok(
      entry.includes(`=== '${PAGE_VIEWER_HIDDEN.value}'`),
      'and the value'
    );
  });

  it('is in every template of the repo, which starts it', async () => {
    const tracked = trackedTemplates(REPO);
    const { templates, shared } = readTemplates(REPO, { tracked });
    assert.ok(shared.parts.has(PAGE_VIEWER), 'the viewer passes its checks');
    for (const record of templates) {
      assert.ok(record.parts.includes(PAGE_VIEWER), record.slug);
      const files = await projectFiles(REPO, record.slug, { tracked, shared });
      // A template with a light and dark switch of its own, and no store,
      // keeps the scheme to itself.
      assert.equal(
        infoOf(files).schemeSwitch,
        record.scheme === 'both' && record.blocks.includes('color-scheme'),
        record.slug
      );
    }
  });
});

describe('the gate: one block change reaches every template that uses it', () => {
  /** Commits what is staged in `root`. */
  const commit = (root, message) =>
    git(
      root,
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.invalid',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '--quiet',
      '-m',
      message
    );

  /** Each template's project, by slug, as `{ path, mode, content }` files. */
  const projects = async root => {
    const tracked = trackedTemplates(root);
    const out = {};
    for (const slug of templatePaths(tracked).slugs) {
      out[slug] = await projectFiles(root, slug, { tracked });
    }
    return out;
  };

  /** The paths whose content differs between two projects. */
  const changed = (before, after) => {
    const old = new Map(before.map(f => [f.path, f.content]));
    return after
      .filter(f => !old.get(f.path)?.equals(f.content))
      .map(f => f.path);
  };

  it('changes those templates in that file, and no other template', async () => {
    const root = tree({
      before: r => {
        writePart(r, 'block:hero', { files: HERO });
        write(r, 'LICENSE', 'MIT\n');
        write(r, 'NOTICE', 'Notice\n');
      },
      slugs: ['one', 'two', 'three'],
      fields: { one: { blocks: ['hero'] }, two: { blocks: ['hero'] } },
    });
    assert.deepEqual(problemsOf(root), []);
    commit(root, 'templates');
    const before = await projects(root);
    const mirrorBefore = buildTree(await readSources(root));

    write(
      root,
      'templates/_blocks/hero/src/Hero.tsx',
      `${HERO['src/Hero.tsx']}// fixed\n`
    );
    stage(root);
    commit(root, 'fix the hero');

    // The run that captures screenshots and demos reaches the two.
    const paths = git(root, 'diff', '--name-only', 'HEAD~1', 'HEAD')
      .trim()
      .split('\n');
    const { templates } = readTemplates(root);
    const bySlug = new Map(templates.map(t => [t.slug, t]));
    assert.deepEqual(
      touchedTemplates(
        paths,
        [...bySlug.keys()],
        slug => bySlug.get(slug).parts
      ),
      { slugs: ['one', 'two'], recapture: false }
    );

    // Each one's project changes in the block's file alone, and the third's
    // source, which its captures are taken from, stays the same.
    const after = await projects(root);
    for (const slug of ['one', 'two']) {
      assert.deepEqual(changed(before[slug], after[slug]), [
        'src/blocks/hero/Hero.tsx',
      ]);
    }
    assert.deepEqual(changed(before.three, after.three), []);
    assert.equal(sourceHash(before.three, []), sourceHash(after.three, []));

    // The mirror changes in those two files and nothing else.
    const mirrorAfter = buildTree(await readSources(root));
    const differs = [...mirrorAfter.keys()].filter(
      path =>
        !mirrorBefore.get(path)?.content.equals(mirrorAfter.get(path).content)
    );
    assert.deepEqual(differs, [
      'one/src/blocks/hero/Hero.tsx',
      'two/src/blocks/hero/Hero.tsx',
    ]);
  });

  it("ships a CLAUDE.md in each of the repo's templates, from the base", async () => {
    const tracked = trackedTemplates(REPO);
    const { templates, shared } = readTemplates(REPO, { tracked });
    for (const record of templates) {
      const files = await projectFiles(REPO, record.slug, { tracked, shared });
      const guide = files.find(file => file.path === 'CLAUDE.md');
      assert.ok(
        guide?.content.toString().startsWith(`# ${record.title}\n`),
        `${record.slug} ships its guide`
      );
      assert.ok(!files.some(file => file.path === PROJECT_GUIDE));
    }
  });

  it('keeps no copy of a part in any template of the repo', () => {
    const tracked = trackedTemplates(REPO);
    const { templates, problems } = readTemplates(REPO, { tracked });
    assert.deepEqual(problems, []);
    for (const file of templatePaths(tracked).files) {
      assert.doesNotMatch(
        file.path,
        /^[^/]+\/src\/(?:blocks|scenes)\//,
        file.path
      );
    }
    // Every part a template names is one the reader knows.
    const { parts } = readParts(REPO, { tracked });
    for (const record of templates) {
      for (const id of record.parts) assert.ok(parts.has(id), id);
    }
    assert.ok(partManifest('block:x').title === 'x');
  });
});

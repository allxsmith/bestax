/**
 * Every skill example compiles in the app create-bestax scaffolds.
 *
 * The skills hand an agent their `examples/*.tsx` to copy into the user's app,
 * and the vite-ts scaffold's build starts with `tsc -b` under the template's
 * own compiler options, `noUnusedLocals` and the automatic JSX runtime among
 * them. An example that compiles only somewhere looser breaks that build the
 * moment it is copied in: a default `import React` that the automatic runtime
 * never reads is a TS6133 error there (#951).
 *
 * So each example is type-checked with the options of the template project
 * that compiles `src/`, as `appCompilerOptions` in lib/template-tsconfig.mjs
 * reads them from the template. Its imports resolve the way a scaffold's
 * would: `react` to React's published types, each entry in the library's
 * `exports` map to the built declarations it names, which is why the library
 * has to be built first, and a stylesheet or asset import to the ambient
 * modules of the typings the template names in `types` (`vite/client`).
 *
 * The templates (templates/CLAUDE.md) go through the same program, each as
 * the standalone project the reader writes out (`projectFiles` in
 * lib/templates.mjs), with the blocks and scenes it uses, and so does each
 * block's and scene's own project, the one its preview runs in. Each is a
 * vite-ts scaffold, and StackBlitz runs its build, so a template that does
 * not compile here does not open there either. A project whose code imports
 * a package beyond React and the library, other than a stylesheet or an
 * asset, can't resolve it here, so it is left to its own build's `tsc -b`;
 * a test names each one and holds its build to that. Template previews runs
 * that build for each template and each part's own project a change
 * reaches.
 */
import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, it } from 'vitest';
import ts from 'typescript';
import { appCompilerOptions } from './lib/template-tsconfig.mjs';
import {
  LIBRARY,
  hasPreview,
  importSpecifiers,
  importedPackage,
  projectFiles,
  readShared,
  scriptCommands,
  templatePaths,
  trackedTemplates,
} from './lib/templates.mjs';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const BULMA_UI = join(REPO, 'bulma-ui');
const LIBRARY_TYPES = join(BULMA_UI, 'dist', 'types', 'index.d.ts');

/** Every `.ts` and `.tsx` file under `dir`, but declarations. */
function typeScriptFiles(dir) {
  const out = [];
  const visit = current => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
        out.push(path);
      }
    }
  };
  visit(dir);
  return out.sort();
}

/**
 * Every TypeScript file anywhere under `skills/`, over the same tree the lint
 * gate in `eslint-plugin-docs.test.mjs` walks for its `.tsx`/`.jsx` examples.
 * A `.jsx` example is the one it reads that this leaves out: the vite-ts
 * project compiles no JavaScript (the template sets no `allowJs`), and the
 * vite template runs no type-check, so no scaffold checks one.
 */
function skillExamples() {
  return typeScriptFiles(join(REPO, 'skills'));
}

/** The packages this program resolves, from bulma-ui's install. */
const RESOLVED = ['react', 'react-dom', LIBRARY];

/**
 * An import the scaffold's `vite/client` typings declare a module for, so it
 * resolves here whatever package it names: a stylesheet or an asset.
 */
const AMBIENT =
  /\.(?:css|scss|sass|less|svg|png|jpe?g|gif|webp|avif|ico|woff2?)$/;

/**
 * Each project the reader writes out, into a folder of `root`: every
 * template, and every block and scene with a project of its own, a scene's
 * written preview included. `{ checked, onOwn }`:
 * the TypeScript files of the projects this program compiles, declarations
 * included, each with the project it is from, and the projects left to their
 * own build, each with a package its code imports beyond RESOLVED and the
 * package.json it ships.
 */
async function projectSources(root) {
  const tracked = trackedTemplates(REPO);
  const shared = readShared(REPO, tracked);
  const targets = [
    ...templatePaths(tracked).slugs,
    ...[...shared.parts.values()].filter(hasPreview).map(part => part.id),
  ];
  const checked = new Map();
  const onOwn = [];
  for (const target of targets) {
    const files = await projectFiles(REPO, target, { tracked, shared });
    const code = files.filter(file => /^src\/.*\.tsx?$/.test(file.path));
    const beyond = code
      .flatMap(file => importSpecifiers(file.content.toString('utf8')))
      .find(
        specifier =>
          importedPackage(specifier) &&
          !RESOLVED.includes(importedPackage(specifier)) &&
          !AMBIENT.test(specifier)
      );
    if (beyond) {
      const pkg = files.find(file => file.path === 'package.json');
      onOwn.push({ target, beyond, pkg: JSON.parse(pkg.content) });
      continue;
    }
    // Templates and parts in folders of their own, so no two meet.
    const dir = join(
      root,
      target.includes(':') ? 'parts' : 'templates',
      target.replace(':', '-')
    );
    for (const file of code) {
      const full = join(dir, ...file.path.split('/'));
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, file.content);
      checked.set(full, `${target}: ${file.path}`);
    }
  }
  return { checked, onOwn };
}

/**
 * Each specifier the library publishes typings for, with the declaration file
 * a bundler-mode import of it reads, taken from its own `exports` map so a new
 * subpath reaches this program with no edit here.
 */
function libraryEntries() {
  const pkg = JSON.parse(readFileSync(join(BULMA_UI, 'package.json'), 'utf8'));
  return Object.entries(pkg.exports)
    .filter(([, target]) => target?.import?.types)
    .map(([subpath, target]) => [
      subpath === '.' ? pkg.name : `${pkg.name}/${subpath.slice(2)}`,
      join(BULMA_UI, target.import.types),
    ]);
}

/**
 * The declaration file of each ambient package the template's `types` names,
 * resolved from bulma-ui's install the way the scaffold's tsconfig resolves it
 * from the app's. `vite/client` is what gives a stylesheet or image import
 * a module to resolve to.
 */
function scaffoldTypes(options) {
  return (options.types ?? []).map(name => {
    const { resolvedTypeReferenceDirective: resolved } =
      ts.resolveTypeReferenceDirective(
        name,
        join(BULMA_UI, 'package.json'),
        options,
        ts.sys
      );
    assert.ok(
      resolved?.resolvedFileName,
      `the template's tsconfig names ${name} in \`types\`, which does not ` +
        'resolve from bulma-ui, where this check looks for it'
    );
    return resolved.resolvedFileName;
  });
}

/** Where a scaffold's installed packages would resolve these imports. */
function scaffoldPaths() {
  const require = createRequire(join(BULMA_UI, 'package.json'));
  const typesOf = name =>
    dirname(require.resolve(`@types/${name}/package.json`));
  const react = typesOf('react');
  const reactDom = typesOf('react-dom');
  return {
    ...Object.fromEntries(
      libraryEntries().map(([specifier, types]) => [specifier, [types]])
    ),
    react: [join(react, 'index.d.ts')],
    'react/*': [join(react, '*')],
    'react-dom': [join(reactDom, 'index.d.ts')],
    'react-dom/*': [join(reactDom, '*')],
  };
}

const written = mkdtempSync(join(tmpdir(), 'template-projects-'));
afterAll(() => rmSync(written, { recursive: true, force: true }));
const projects = await projectSources(written);

describe('skill examples and templates compile in a vite-ts scaffold', () => {
  const examples = skillExamples();
  // The base's scene preview stands on its own, so it compiles here even
  // while no scene without a preview of its own holds it.
  const sceneShell = typeScriptFiles(
    join(REPO, 'templates', '_base', 'scene-preview')
  );
  const checked = [...examples, ...sceneShell, ...projects.checked.keys()];
  const label = file => projects.checked.get(file) ?? relative(REPO, file);

  it('finds the examples', () => {
    assert.ok(examples.length > 0, 'no .ts or .tsx file under skills/');
  });

  it('can see the library declarations', () => {
    assert.ok(
      existsSync(LIBRARY_TYPES),
      'bulma-ui/dist is absent, so the examples cannot be checked against the ' +
        "library's declarations. Build first, or run `pnpm all`."
    );
  });

  const templateOptions = appCompilerOptions();
  const options = {
    ...templateOptions,
    // The template's own src/ is not part of this program, and an
    // incremental build-info file would be written somewhere real.
    incremental: false,
    tsBuildInfoFile: undefined,
    // Ambient packages are the scaffold's, not this repo's: the ones its
    // `types` names go in as root files instead.
    types: [],
    paths: scaffoldPaths(),
  };
  const ambient = scaffoldTypes(templateOptions);
  const program = existsSync(LIBRARY_TYPES)
    ? ts.createProgram([...checked, ...ambient], options)
    : null;
  const diagnostics = program ? ts.getPreEmitDiagnostics(program) : [];
  const host = {
    getCanonicalFileName: file => file,
    getCurrentDirectory: () => REPO,
    getNewLine: () => '\n',
  };

  // A scaffold resolves every typed entry in the library's `exports`, so an
  // example importing a subpath such as `/constants` must resolve here too,
  // or it fails this gate while compiling in the app.
  it('resolves every entry the library publishes typings for', () => {
    const specifiers = Object.entries(
      JSON.parse(readFileSync(join(BULMA_UI, 'package.json'), 'utf8')).exports
    )
      .filter(([, target]) => target?.import?.types)
      .map(([subpath]) =>
        subpath === '.'
          ? '@allxsmith/bestax-bulma'
          : `@allxsmith/bestax-bulma/${subpath.slice(2)}`
      );
    assert.ok(specifiers.includes('@allxsmith/bestax-bulma'));
    const dir = mkdtempSync(join(tmpdir(), 'skill-examples-'));
    try {
      const file = join(dir, 'imports.ts');
      writeFileSync(
        file,
        specifiers
          .map((s, i) => `import * as entry${i} from '${s}';\nvoid entry${i};`)
          .join('\n')
      );
      const imports = ts.createProgram([file], options);
      assert.equal(
        ts.formatDiagnostics(ts.getPreEmitDiagnostics(imports), host),
        ''
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // A scaffold's main.tsx imports stylesheets for their side effects, the
  // library's, an icon font's and its own, and TypeScript holds a side-effect
  // import to resolving like any other. Each resolves to the ambient modules
  // of the template's `types`, so a template's entry point compiles here only
  // while those typings are in the program, as it does in the app.
  it('resolves the stylesheet and asset imports a scaffold makes', () => {
    const dir = mkdtempSync(join(tmpdir(), 'skill-examples-'));
    try {
      const file = join(dir, 'main.tsx');
      writeFileSync(
        file,
        [
          "import '@allxsmith/bestax-bulma/bestax.css';",
          "import '@fortawesome/fontawesome-free/css/all.min.css';",
          "import './index.css';",
          "import logo from './logo.svg';",
          'void logo;',
        ].join('\n')
      );
      const imports = ts.createProgram([file, ...ambient], options);
      assert.equal(
        ts.formatDiagnostics(ts.getPreEmitDiagnostics(imports), host),
        ''
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('raises nothing outside the examples and templates themselves', () => {
    const elsewhere = diagnostics.filter(
      d => !d.file || !checked.includes(d.file.fileName)
    );
    assert.equal(
      ts.formatDiagnostics(elsewhere, host),
      '',
      'the compile failed before reaching the examples'
    );
  });

  for (const file of checked) {
    it(label(file), () => {
      const own = diagnostics.filter(d => d.file?.fileName === file);
      assert.equal(ts.formatDiagnostics(own, host), '');
    });
  }

  it('checks every template that needs nothing beyond React and the library', () => {
    const slugs = templatePaths(trackedTemplates(REPO)).slugs;
    const own = new Set(projects.onOwn.map(project => project.target));
    for (const slug of slugs.filter(slug => !own.has(slug))) {
      assert.ok(
        [...projects.checked.values()].some(name =>
          name.startsWith(`${slug}: `)
        ),
        `${slug} has code here`
      );
    }
  });

  // Most scenes have no preview/ of their own, and the reader writes them one,
  // so a list of the parts that keep a preview/ would leave those out.
  it('checks every scene the library has', () => {
    const { parts } = readShared(REPO, trackedTemplates(REPO));
    const scenes = [...parts.values()].filter(
      part => part.kind === 'scene' && hasPreview(part)
    );
    assert.ok(scenes.length > 0, 'no scene under templates/_scenes/');
    const own = new Set(projects.onOwn.map(project => project.target));
    const files = new Set(projects.checked.values());
    for (const { id } of scenes.filter(({ id }) => !own.has(id))) {
      const entry = `src/scenes/${id.slice('scene:'.length)}/index.tsx`;
      assert.ok(files.has(`${id}: ${entry}`), `${id} is not type-checked`);
    }
  });

  // A project this program can't resolve is type-checked by its own build,
  // so that build must run tsc.
  for (const { target, beyond, pkg } of projects.onOwn) {
    it(`${target} imports ${beyond}, so its own build type-checks it`, () => {
      assert.ok(
        scriptCommands(pkg.scripts?.build ?? '').includes('tsc'),
        `the package.json ${target} ships builds without tsc`
      );
    });
  }
});

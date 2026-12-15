/**
 * The scene library, `templates/_scenes/` (#2723): pictures drawn as React
 * components, which a template picks by name and gets copied into its
 * `src/scenes/`. Each scene is a folder of its own, with `src/index.tsx`
 * exporting one component named after the folder (`key-shield` exports
 * `KeyShield`), and the shared drawing pieces live in the kit beside them,
 * `scene-kit`. A folder whose name ends in `-kit` draws nothing itself.
 *
 * Every scene is held to the picture it last drew, the way the ported
 * templates' images are held to their scenes in docs/scripts/template-art:
 * `test/<name>.svg` in its folder is its reference picture, the component's
 * markup at its default props, and `image-provenance.json` beside its
 * `block.json` records that picture in the format templates/CLAUDE.md gives,
 * keyed by `scene` where a template's is keyed by `template`. So a drawing
 * can only change when its code does, and `drawScene` is how the picture and
 * its record follow.
 *
 * A scene is TypeScript and JSX, which Node can't load, so compileScenes
 * transpiles the library with the repo's own TypeScript into a cache laid out
 * as `src/scenes/` is in a visitor's copy, where each scene's imports resolve
 * as they will there (`../scene-kit`). The cache sits under the root
 * `node_modules`, so a scene's `react` is the repo's, the same one this
 * module renders with.
 */
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { entryFieldProblems, RECORD, sha256 } from './template-images.mjs';

const REPO = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

/** Where the library lives, from the repo's root. */
export const SCENES_DIR = 'templates/_scenes';

/** Who draws the library's pictures, for each record entry. */
export const MADE_BY = 'Alex Smith, for the bestax scene library';

/** The license each picture is under, wherever it is copied. */
export const LICENSE = 'MIT, under the LICENSE of the bestax repository';

/** Whether the folder `name` is a kit, which draws nothing itself. */
export const isKit = name => name.endsWith('-kit');

/** The component a scene folder exports: `city-skyline` is CitySkyline. */
export const componentName = name =>
  name
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');

/** A scene's reference picture, from its folder. */
export const referencePath = name => `test/${name}.svg`;

/** How every picture in the library was made, naming the code that draws it. */
export function method(name) {
  return (
    `Drawn by code: ${SCENES_DIR}/${name}/src/index.tsx draws every shape as SVG paths, ` +
    `gradients and filters with the scene kit in ${SCENES_DIR}/scene-kit, and places every ` +
    'scattered detail from a fixed seed. No photograph, stock image or other third-party ' +
    'image was used as an input or as a tracing reference.'
  );
}

/** The folders in the library, kits included, by name. */
export function sceneFolders(root) {
  const dir = join(root, SCENES_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort();
}

/** The scenes that draw a picture, kits left out. */
export const pictureScenes = root =>
  sceneFolders(root).filter(name => !isKit(name));

/** A scene's `block.json`, parsed. */
export function readBlock(root, name) {
  return JSON.parse(
    readFileSync(join(root, SCENES_DIR, name, 'block.json'), 'utf8')
  );
}

/** Every `.ts` and `.tsx` file under `dir`, as paths relative to it. */
function sources(dir, prefix = '') {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .flatMap(entry => {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) return sources(join(dir, entry.name), rel);
      return /\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')
        ? [rel]
        : [];
    });
}

/** `scene-kit/index.ts` as the cache names it: `scene-kit/index.mjs`. */
const compiledPath = path => path.replace(/\.tsx?$/, '.mjs');

/**
 * The library's source, as a visitor's `src/scenes/` lays it out: a map from
 * each file's path there (`key-shield/index.tsx`) to its text.
 */
export function shippedSources(root) {
  const files = new Map();
  for (const name of sceneFolders(root)) {
    const src = join(root, SCENES_DIR, name, 'src');
    for (const rel of sources(src)) {
      files.set(`${name}/${rel}`, readFileSync(join(src, rel), 'utf8'));
    }
  }
  return files;
}

/**
 * Where `specifier`, imported by the file at `from`, lands among `files`:
 * the path itself if it names a `.ts` or `.tsx` file, else the first of it
 * with `.ts` or `.tsx` added, or its folder's index, as Vite and TypeScript
 * resolve it. Null when none is there.
 */
export function resolveSpecifier(files, from, specifier) {
  const target = posix.normalize(posix.join(posix.dirname(from), specifier));
  const candidates = /\.tsx?$/.test(target)
    ? [target]
    : [
        `${target}.ts`,
        `${target}.tsx`,
        `${target}/index.ts`,
        `${target}/index.tsx`,
      ];
  return candidates.find(candidate => files.has(candidate)) ?? null;
}

const RELATIVE_IMPORT =
  /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(["'])(\.\.?\/[^"']*)\2/g;

/**
 * One file of the library as JavaScript: TSX transpiled with the repo's
 * TypeScript, each relative import pointed at the compiled file it resolves
 * to. Throws, naming the file, for an import that resolves to nothing in the
 * library, since a visitor's copy would fail on it too.
 */
export function compileFile(files, path) {
  const { outputText } = ts.transpileModule(files.get(path), {
    fileName: path,
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      verbatimModuleSyntax: true,
    },
  });
  return outputText.replace(
    RELATIVE_IMPORT,
    (match, lead, quote, specifier) => {
      const found = resolveSpecifier(files, path, specifier);
      if (!found) {
        throw new Error(
          `${SCENES_DIR}/${path.replace('/', '/src/')} imports "${specifier}", ` +
            'which resolves to no file in the library. A scene imports the kit ' +
            'as "../scene-kit", where it sits in a visitor\'s src/scenes/.'
        );
      }
      let rel = posix.relative(posix.dirname(path), compiledPath(found));
      if (!rel.startsWith('.')) rel = `./${rel}`;
      return `${lead}${quote}${rel}${quote}`;
    }
  );
}

/**
 * The library compiled into the cache: returns the folder that holds it, one
 * per version of the source, so a changed scene never loads stale code. A
 * second process compiling the same source writes the same files, and the
 * rename means neither sees half of the other's.
 */
export function compileScenes(root, { cacheRoot = REPO } = {}) {
  const files = shippedSources(root);
  // This module's own text is in the key, so a change to how it compiles
  // never loads what the last version wrote.
  const hash = createHash('sha256')
    .update(ts.version)
    .update(readFileSync(fileURLToPath(import.meta.url)));
  for (const [path, text] of files) hash.update(`\0${path}\0${text}`);
  const cache = join(cacheRoot, 'node_modules', '.cache', 'template-scenes');
  const dir = join(cache, hash.digest('hex').slice(0, 16));
  if (existsSync(dir)) return dir;
  pruneCache(cache);
  const staging = `${dir}.${process.pid}`;
  rmSync(staging, { recursive: true, force: true });
  for (const path of files.keys()) {
    const out = join(staging, compiledPath(path));
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, compileFile(files, path));
  }
  try {
    renameSync(staging, dir);
  } catch (err) {
    // Another process got there first with the same files.
    rmSync(staging, { recursive: true, force: true });
    if (!existsSync(dir)) throw err;
  }
  return dir;
}

/** How long a compiled copy of the library is kept once nothing writes it. */
export const CACHE_DAYS = 2;

/**
 * Removes the compiled copies older than CACHE_DAYS, which an edit to a scene
 * leaves behind. A newer one is left alone, since another process may be
 * loading it.
 */
export function pruneCache(cache, now = Date.now()) {
  if (!existsSync(cache)) return;
  for (const entry of readdirSync(cache)) {
    const path = join(cache, entry);
    if (now - statSync(path).mtimeMs > CACHE_DAYS * 86400000) {
      rmSync(path, { recursive: true, force: true });
    }
  }
}

/** A scene's component, loaded from the compiled library. */
export async function loadScene(root, name) {
  const dir = compileScenes(root);
  const entry = join(dir, name, 'index.mjs');
  if (!existsSync(entry)) {
    throw new Error(
      `${SCENES_DIR}/${name}/src/index.tsx is missing; a scene's entry is its src/index.tsx`
    );
  }
  const mod = await import(pathToFileURL(entry).href);
  const component = mod[componentName(name)];
  if (typeof component !== 'function') {
    throw new Error(
      `${SCENES_DIR}/${name}/src/index.tsx exports no ${componentName(name)}; ` +
        'a scene exports one component named after its folder'
    );
  }
  return component;
}

/**
 * A scene's markup with `props`. Its ids start with the scene's name unless
 * `props` gives another prefix, so the bytes never depend on how React
 * numbers its generated ids.
 */
export async function renderScene(root, name, props = {}) {
  const component = await loadScene(root, name);
  return renderToStaticMarkup(
    createElement(component, { idPrefix: name, ...props })
  );
}

/** A scene's reference picture, as its file holds it. */
export async function drawReference(root, name) {
  return `${await renderScene(root, name)}\n`;
}

/**
 * Draws a scene's reference picture and writes its record, keeping the
 * date the picture was made while it stays the same. Returns whether the
 * picture changed.
 */
export async function drawScene(
  root,
  name,
  today = new Date().toISOString().slice(0, 10)
) {
  const folder = join(root, SCENES_DIR, name);
  const path = referencePath(name);
  const file = join(folder, path);
  const svg = await drawReference(root, name);
  const old = existsSync(file) ? readFileSync(file, 'utf8') : null;
  if (old !== svg) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, svg);
  }
  const recordPath = join(folder, RECORD);
  const prev = existsSync(recordPath)
    ? JSON.parse(readFileSync(recordPath, 'utf8')).images?.find(
        entry => entry.path === path
      )
    : undefined;
  const hash = sha256(svg);
  const record = {
    scene: name,
    images: [
      {
        path,
        sha256: hash,
        origin: 'original',
        made: prev?.sha256 === hash && prev.made ? prev.made : today,
        madeBy: MADE_BY,
        method: method(name),
        depicts: readBlock(root, name).description,
        license: LICENSE,
      },
    ],
  };
  writeFileSync(recordPath, `${JSON.stringify(record, null, 2)}\n`);
  return old !== svg;
}

/**
 * Problems with a scene's record, read against its reference picture's
 * bytes (`svg`, or null when the file is missing): its shape, which
 * template-images.mjs holds every image entry to, and that it names the
 * reference, by its hash, as drawn by the scene's code.
 */
export function recordProblems(root, name, svg) {
  const at = `${SCENES_DIR}/${name}/${RECORD}`;
  const recordPath = join(root, SCENES_DIR, name, RECORD);
  if (!existsSync(recordPath)) {
    return [`${at} is missing; run pnpm draw:scenes ${name}`];
  }
  let record;
  try {
    record = JSON.parse(readFileSync(recordPath, 'utf8'));
  } catch {
    return [`${at} is not valid JSON`];
  }
  const problems = [];
  if (record.scene !== name) {
    problems.push(`${at}: \`scene\` must be "${name}", its folder's name`);
  }
  const images = Array.isArray(record.images) ? record.images : [];
  const path = referencePath(name);
  if (images.length !== 1 || images[0]?.path !== path) {
    problems.push(`${at} must hold one entry, for ${path}`);
    return problems;
  }
  const [entry] = images;
  problems.push(...entryFieldProblems(`${at}, "${path}"`, entry));
  if (svg !== null && entry.sha256 !== sha256(svg)) {
    problems.push(
      `${at}: the recorded sha256 is not ${path}'s; run pnpm draw:scenes ${name}`
    );
  }
  if (entry.method !== method(name)) {
    problems.push(`${at}: \`method\` must name the scene's own code`);
  }
  const description = readBlock(root, name).description;
  if (entry.depicts !== description) {
    problems.push(
      `${at}: \`depicts\` must be block.json's description; run pnpm draw:scenes ${name}`
    );
  }
  return problems;
}

/**
 * Words a scene's description may not use: colors, and the light or time of
 * day. Every scene takes a palette, so its description, which is both its
 * label and its record's `depicts`, names what it shows and stays true in
 * every palette. A template that pins a palette can say more in `label`.
 */
export const PALETTE_WORDS = [
  'black',
  'blue',
  'bright',
  'brown',
  'cyan',
  'dark',
  'dawn',
  'day',
  'daytime',
  'dusk',
  'evening',
  'gold',
  'golden',
  'gray',
  'green',
  'grey',
  'indigo',
  'morning',
  'navy',
  'night',
  'orange',
  'pale',
  'peach',
  'pink',
  'plum',
  'purple',
  'red',
  'rose',
  'silver',
  'sunny',
  'sunrise',
  'sunset',
  'teal',
  'violet',
  'white',
  'yellow',
];

/** The words of PALETTE_WORDS that `text` uses, each once. */
export function paletteWords(text) {
  const words = new Set(text.toLowerCase().match(/[a-z]+/g) ?? []);
  return PALETTE_WORDS.filter(word => words.has(word));
}

/** The Math functions an engine may round differently from another. */
const UNSTABLE_MATH = new Set([
  'acos',
  'acosh',
  'asin',
  'asinh',
  'atan',
  'atan2',
  'atanh',
  'cbrt',
  'cos',
  'cosh',
  'exp',
  'expm1',
  'hypot',
  'log',
  'log10',
  'log1p',
  'log2',
  'pow',
  'sin',
  'sinh',
  'tan',
  'tanh',
]);

/**
 * What one source file breaks of the rules that keep a scene's bytes the
 * same everywhere, read from its syntax tree so a comment or a string never
 * hides or fakes a call: `Math.random` (a seed gives every choice), the Math
 * functions in UNSTABLE_MATH, `**`, which computes through them, and `Math`
 * reached any other way than by a plain name (`Math['sin']`, or taken apart),
 * which no check could follow.
 */
export function codeProblems(fileName, text) {
  const source = ts.createSourceFile(
    fileName,
    text,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  const random = new Set();
  const unstable = new Set();
  let power = false;
  let indirect = false;
  const visit = node => {
    if (ts.isIdentifier(node) && node.text === 'Math') {
      const parent = node.parent;
      if (ts.isPropertyAccessExpression(parent) && parent.expression === node) {
        const name = parent.name.text;
        if (name === 'random') random.add(name);
        else if (UNSTABLE_MATH.has(name)) unstable.add(`Math.${name}`);
      } else {
        indirect = true;
      }
    }
    if (
      ts.isBinaryExpression(node) &&
      (node.operatorToken.kind === ts.SyntaxKind.AsteriskAsteriskToken ||
        node.operatorToken.kind === ts.SyntaxKind.AsteriskAsteriskEqualsToken)
    ) {
      power = true;
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  const problems = [];
  if (random.size) {
    problems.push('calls Math.random; take each choice from a seed');
  }
  if (unstable.size) {
    problems.push(
      `uses ${[...unstable].sort().join(', ')}, which an engine may round ` +
        "differently; use the kit's sin and cos, and plain arithmetic"
    );
  }
  if (power) problems.push('uses **; multiply instead');
  if (indirect) {
    problems.push(
      'reaches Math other than as Math.<name>, which this check cannot follow; ' +
        'call Math.sqrt, Math.round and the rest by name'
    );
  }
  return problems;
}

/** Every file of the library that breaks the rules codeProblems reads, each problem naming it. */
export function sourceProblems(root) {
  const problems = [];
  for (const [path, text] of shippedSources(root)) {
    const at = `${SCENES_DIR}/${path.replace('/', '/src/')}`;
    for (const problem of codeProblems(path, text)) {
      problems.push(`${at} ${problem}`);
    }
  }
  return problems;
}

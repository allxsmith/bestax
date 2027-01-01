/**
 * Type-checks the code the templates give against the packages' source, with
 * the compiler options of the app `npm create bestax` makes, so a snippet that
 * a reader could not paste into that app is an error here. Nothing is built.
 */
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { appCompilerOptions } from '../../../scripts/lib/template-tsconfig.mjs';
import { compile, instanceOf, print } from './run.mjs';
import { PACKAGES, ROOT } from './specs.mjs';
import { walk } from './tree.mjs';

const ts = createRequire(join(ROOT, 'package.json'))('typescript');
/** Where the snippets are said to be, so they find React's types. Nothing is written there. */
const AT = join(ROOT, 'bulma-ui/src/figma-kit');

/**
 * The variants of a set to check: the one Figma shows first, that one with
 * every boolean on and off, and one for each other value of each axis.
 */
export function variantsToCheck({ set, text }) {
  const axes = Object.entries(set.axes ?? {}).map(([k, v]) => [
    k,
    v.map(String),
  ]);
  const show = Object.entries(set.show ?? {});
  const first = Object.fromEntries(axes.map(([k, [v]]) => [k, v]));
  const all = x => Object.fromEntries(show.map(([k]) => [k, x]));
  const shown = Object.fromEntries(show.map(([k, x]) => [k, x?.def ?? true]));
  const icon = props =>
    Object.fromEntries(Object.keys(set.swap ?? {}).map(k => [k, props]));
  const rest = {
    text,
    icons: icon({ name: 'star' }),
    slots: Object.keys(set.slots ?? {}),
  };
  return [
    { variant: first, on: shown, ...rest },
    {
      variant: first,
      on: all(true),
      ...rest,
      icons: icon({ name: 'github', variant: 'brands' }),
    },
    { variant: first, on: all(false), ...rest },
    ...axes.flatMap(([k, values]) =>
      values
        .slice(1)
        .map(v => ({ variant: { ...first, [k]: v }, on: all(true), ...rest }))
    ),
  ];
}

/**
 * The types of the names in a snippet. `In` picks the props a component has in
 * one `selectionMode`, as its `value` is another type in each. `Known` is false
 * for a type that takes anything or nothing, which would hide a mistake.
 */
const TYPES = `
type In<P, M> = [Extract<P, M>] extends [never] ? P : Extract<P, M>;
type Known<T> = 0 extends 1 & T ? false : [T] extends [never] ? false : true;
export type Used = [ReactNode, ComponentProps<'a'>, In<1, 1>, Known<1>];`;

/** The type of a name that stands for a value: that of the prop it is for. */
function typeOf({ prop, of }, code) {
  if (!of) return 'ReactNode';
  const element = /^[a-z]/.test(of) ? `'${of}'` : `typeof ${of}`;
  const mode = /selectionMode="([^"]+)"/.exec(code)?.[1] ?? 'single';
  return `NonNullable<In<ComponentProps<${element}>, { selectionMode?: '${mode}' }>['${prop}']>`;
}

/** A snippet as a module of an app. */
function toModule({ code, imports, refs }) {
  const names = [...refs.values()].filter(r =>
    new RegExp(`[{ ]${r.v}[},]`).test(code)
  );
  return [
    ...(names.length
      ? [`import type { ComponentProps, ReactNode } from 'react';`, TYPES]
      : []),
    ...imports,
    ...names.flatMap(r => [
      `export declare const ${r.v}: ${typeOf(r, code)};`,
      `export const ${r.v}IsKnown: Known<typeof ${r.v}> = true;`,
    ]),
    `export default function Example() {`,
    `  return (`,
    code,
    `  );`,
    `}`,
  ].join('\n');
}

/**
 * Checks sets that generate() gave. Returns every snippet, `{ set, env, code,
 * first, errors }`, where `first` is the variant Figma shows first.
 */
export async function typeCheck({ files, sets }) {
  const run = await compile(files);
  const all = [];
  const add = (snippet, refs = new Map()) =>
    all.push({
      ...snippet,
      source: toModule({ ...snippet, refs }),
      file: join(AT, `${all.length}.tsx`),
    });
  // one icon of each style, as they differ in nothing but their name
  const icons = JSON.parse(
    files['Icons.figma.batch.json'] ?? '{"components":[]}'
  ).components;
  for (const icon of icons.filter(
    (x, i) => icons.findIndex(y => y.variant === x.variant) === i
  )) {
    const { example, imports } = run('Icons.figma.batch.ts', undefined, icon);
    add({
      set: 'Icons',
      env: { variant: icon },
      code: print(example),
      imports,
    });
  }
  for (const s of sets) {
    if (!s.file) continue;
    const refs = new Map();
    for (const { tree } of s.cases)
      walk(tree, n => n.t === 'ref' && !refs.has(n.v) && refs.set(n.v, n));
    const seen = new Set();
    for (const [i, env] of variantsToCheck(s).entries()) {
      const { example, imports } = run(s.file, instanceOf(env));
      const code = print(example, () => '<></>');
      const key = imports.join() + code;
      if (seen.has(key)) continue;
      seen.add(key);
      add({ set: s.name, env, code, imports, first: i === 0 }, refs);
    }
  }

  const options = {
    ...appCompilerOptions(),
    noEmit: true,
    skipLibCheck: true,
    types: [],
    paths: Object.fromEntries(
      Object.entries(PACKAGES).map(([name, dir]) => [
        name,
        [join(ROOT, dir, 'src/index.ts')],
      ])
    ),
  };
  const host = ts.createCompilerHost(options);
  const sources = new Map(all.map(s => [s.file, s.source]));
  const { getSourceFile, fileExists, readFile } = host;
  host.fileExists = f => sources.has(f) || fileExists(f);
  host.readFile = f => sources.get(f) ?? readFile(f);
  host.getSourceFile = (f, version, ...more) =>
    sources.has(f)
      ? ts.createSourceFile(f, sources.get(f), version, true)
      : getSourceFile(f, version, ...more);
  const program = ts.createProgram([...sources.keys()], options, host);
  for (const s of all) {
    const file = program.getSourceFile(s.file);
    s.errors = [
      ...program.getSyntacticDiagnostics(file),
      ...program.getSemanticDiagnostics(file),
    ].map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n'));
  }
  return all;
}

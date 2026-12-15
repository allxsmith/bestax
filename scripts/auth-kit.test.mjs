/**
 * The auth kit (templates/_blocks/auth-kit, #2722): what its passkeys rely
 * on, held where a slip would break every template with accounts at once.
 * Its flows run in a browser (test/browser.mjs, `browser-test block:auth-kit`
 * in the docs package), which needs an npm install; these read its files and
 * the project the reader writes, so they run anywhere.
 *
 * - The tiny-cbor override, which SimpleWebAuthn's server code needs in a
 *   browser (the kit's README says why), in the block's manifest and in the
 *   project the reader writes from it, for npm, yarn and pnpm.
 * - The mock's relying party: the algorithms pinned, StackBlitz accepted as
 *   a top origin, and both handed to every SimpleWebAuthn call that takes
 *   them.
 * - Cookies that stay host-only, and a database only the mock opens.
 *
 * Each check is a function over source text, so each is also tested on a
 * source that breaks it.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';
import { describe, it } from 'vitest';
import { PART_KINDS, projectFiles, readParts } from './lib/templates.mjs';

const REPO = join(import.meta.dirname, '..');
const KIT = join(REPO, PART_KINDS.block.dir, 'auth-kit');
const ID = 'block:auth-kit';
const CBOR = '@levischuck/tiny-cbor';

/** Every TypeScript file under the kit's src/, as `{ path, text }`. */
function kitSources(dir = join(KIT, 'src')) {
  return readdirSync(dir).flatMap(name => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return kitSources(full);
    if (!/\.tsx?$/.test(name)) return [];
    return [{ path: relative(KIT, full), text: readFileSync(full, 'utf8') }];
  });
}

const parse = text =>
  ts.createSourceFile('x.tsx', text, ts.ScriptTarget.Latest, true);

/** The initializer of a top-level `const name = …`, or undefined. */
function constInit(text, name) {
  let found;
  parse(text).forEachChild(node => {
    if (!ts.isVariableStatement(node)) return;
    for (const decl of node.declarationList.declarations) {
      if (decl.name.getText() === name) found = decl.initializer;
    }
  });
  return found;
}

/** The elements of a top-level array `const`, as source text. */
function arrayConst(text, name) {
  const init = constInit(text, name);
  return init && ts.isArrayLiteralExpression(init)
    ? init.elements.map(element => element.getText())
    : null;
}

/**
 * Each call to one of `callees` whose first argument is an object literal
 * that lacks one of `properties`: `{ callee, missing }`.
 */
function callsLacking(text, callees, properties) {
  const out = [];
  const visit = node => {
    if (
      ts.isCallExpression(node) &&
      callees.includes(node.expression.getText())
    ) {
      const [options] = node.arguments;
      const names =
        options && ts.isObjectLiteralExpression(options)
          ? options.properties.map(p => p.name?.getText() ?? '')
          : [];
      for (const property of properties) {
        if (!names.includes(property))
          out.push({ callee: node.expression.getText(), missing: property });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(parse(text));
  return out;
}

/** The string and template literals in `text` that set a cookie Domain. */
function cookieDomains(text) {
  const out = [];
  const visit = node => {
    if (
      (ts.isStringLiteralLike(node) || ts.isTemplateLiteral(node)) &&
      /;\s*domain=/i.test(node.getText())
    ) {
      out.push(node.getText());
    }
    ts.forEachChild(node, visit);
  };
  visit(parse(text));
  return out;
}

/** The modules `text` imports, by specifier. */
function importsOf(text) {
  return parse(text)
    .statements.filter(ts.isImportDeclaration)
    .map(node => node.moduleSpecifier.text);
}

describe('the tiny-cbor override', () => {
  it("is in the block's manifest, beside SimpleWebAuthn's server code", () => {
    const { parts, problems } = readParts(REPO);
    assert.deepEqual(problems, []);
    const kit = parts.get(ID);
    assert.ok(kit, `${ID} is missing`);
    assert.ok(kit.dependencies['@simplewebauthn/server']);
    assert.equal(kit.overrides?.[CBOR], '0.4.2');
  });

  it('reaches npm, yarn and pnpm in the project the reader writes', async () => {
    const files = await projectFiles(REPO, ID);
    const text = path =>
      files.find(file => file.path === path)?.content.toString('utf8');
    const pkg = JSON.parse(text('package.json'));
    assert.equal(pkg.overrides?.[CBOR], '0.4.2', 'npm reads overrides');
    assert.equal(pkg.resolutions?.[CBOR], '0.4.2', 'yarn reads resolutions');
    assert.match(
      text('pnpm-workspace.yaml') ?? '',
      /'@levischuck\/tiny-cbor': '0\.4\.2'/,
      'pnpm reads pnpm-workspace.yaml'
    );
    // The demos ship the mock, so its packages install with the app's.
    for (const name of ['msw', '@mswjs/interceptors', 'idb']) {
      assert.ok(pkg.dependencies[name], `${name} is in dependencies`);
    }
  });
});

describe("the mock's relying party", () => {
  const rp = readFileSync(join(KIT, 'src/mocks/rp.ts'), 'utf8');

  it('pins the algorithms to ES256, EdDSA and RS256', () => {
    assert.deepEqual(arrayConst(rp, 'supportedAlgorithmIDs'), [
      'COSEALG.ES256',
      'COSEALG.EdDSA',
      'COSEALG.RS256',
    ]);
    assert.equal(
      arrayConst(
        'const supportedAlgorithmIDs = [COSEALG.ES256];',
        'supportedAlgorithmIDs'
      ).length,
      1
    );
  });

  it('accepts StackBlitz as the top-level site', () => {
    assert.ok(
      arrayConst(rp, 'allowedTopOrigins')?.includes("'https://stackblitz.com'")
    );
  });

  it('hands both to every SimpleWebAuthn call that takes them', () => {
    const problems = kitSources().flatMap(({ path, text }) =>
      [
        ...callsLacking(
          text,
          ['generateRegistrationOptions', 'verifyRegistrationResponse'],
          ['supportedAlgorithmIDs']
        ),
        ...callsLacking(
          text,
          ['verifyRegistrationResponse', 'verifyAuthenticationResponse'],
          ['expectedTopOrigin', 'requireUserVerification']
        ),
      ].map(problem => `${path}: ${problem.callee} without ${problem.missing}`)
    );
    assert.deepEqual(problems, []);
    assert.deepEqual(
      callsLacking(
        'verifyRegistrationResponse({ response, supportedAlgorithmIDs });',
        ['verifyRegistrationResponse'],
        ['expectedTopOrigin']
      ),
      [{ callee: 'verifyRegistrationResponse', missing: 'expectedTopOrigin' }]
    );
  });
});

describe('what stays put', () => {
  it('sets no cookie Domain, so a session stays with its host', () => {
    const found = kitSources().flatMap(({ path, text }) =>
      cookieDomains(text).map(literal => `${path}: ${literal}`)
    );
    assert.deepEqual(found, []);
    assert.equal(
      cookieDomains('const c = `sid=${id}; Path=/; Domain=pages.dev`;').length,
      1
    );
  });

  it('opens the mock database from the mock only', () => {
    const outside = kitSources()
      .filter(({ path }) => !path.startsWith('src/mocks/'))
      .filter(({ text }) =>
        importsOf(text).some(
          spec => spec === 'idb' || /\/mocks\/db\.ts$/.test(spec)
        )
      )
      .map(({ path }) => path);
    assert.deepEqual(outside, []);
    assert.deepEqual(importsOf("import { openDB } from 'idb';"), ['idb']);
  });
});

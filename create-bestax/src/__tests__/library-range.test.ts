import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'fs';
import os from 'os';
import path from 'path';

const { LIBRARY, libraryRange, formsRange } =
  await import('../library-range.js');
const { FORMS_PACKAGE } = await import('../constants.js');

function readVersion(relativePath: string): string {
  return (
    JSON.parse(
      readFileSync(new URL(relativePath, import.meta.url), 'utf8')
    ) as { version: string }
  ).version;
}

function writeManifest(dir: string, manifest: object): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'package.json'), JSON.stringify(manifest));
}

describe('libraryRange (#1240)', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(path.join(os.tmpdir(), 'create-bestax-range-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('floors a scaffold from this checkout at the bulma-ui release it links', () => {
    const linked = readVersion(
      '../../node_modules/@allxsmith/bestax-bulma/package.json'
    );
    expect(linked).toBe(readVersion('../../../bulma-ui/package.json'));
    expect(libraryRange()).toBe(`^${linked}`);
  });

  it("returns a published manifest's range as written, reading nothing else", () => {
    // What pnpm publish leaves in the tarball, with no node_modules beside it.
    writeManifest(root, {
      version: '4.2.18',
      dependencies: { [LIBRARY]: '^5.37.0' },
    });

    expect(libraryRange(root)).toBe('^5.37.0');
  });

  it.each([
    ['workspace:^', '^5.43.0'],
    ['workspace:~', '~5.43.0'],
    ['workspace:*', '5.43.0'],
    ['workspace:^5.1.0', '^5.1.0'],
  ])('resolves %s as pnpm publish does, to %s', (declared, expected) => {
    writeManifest(root, {
      version: '0.0.0',
      dependencies: { [LIBRARY]: declared },
    });
    writeManifest(path.join(root, 'node_modules', LIBRARY), {
      version: '5.43.0',
    });

    expect(libraryRange(root)).toBe(expected);
  });

  it('names the manifest when it declares no library', () => {
    writeManifest(root, { version: '0.0.0', dependencies: {} });

    expect(() => libraryRange(root)).toThrow(
      `${path.join(root, 'package.json')} declares no ${LIBRARY} dependency.`
    );
  });
});

describe('formsRange', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(path.join(os.tmpdir(), 'create-bestax-range-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('floors a scaffold from this checkout at the bestax-forms release it links', () => {
    const linked = readVersion(
      '../../node_modules/@allxsmith/bestax-forms/package.json'
    );
    expect(linked).toBe(readVersion('../../../bestax-forms/package.json'));
    expect(formsRange()).toBe(`^${linked}`);
  });

  it("returns a published manifest's devDependency range as written", () => {
    // pnpm publish rewrites workspace: in devDependencies too, and the
    // tarball's manifest keeps the section though nothing installs it.
    writeManifest(root, {
      version: '4.8.0',
      dependencies: { [LIBRARY]: '^5.93.0' },
      devDependencies: { [FORMS_PACKAGE]: '^1.3.0' },
    });

    expect(formsRange(root)).toBe('^1.3.0');
  });

  it('resolves workspace:^ as pnpm publish does', () => {
    writeManifest(root, {
      version: '0.0.0',
      devDependencies: { [FORMS_PACKAGE]: 'workspace:^' },
    });
    writeManifest(path.join(root, 'node_modules', FORMS_PACKAGE), {
      version: '1.4.2',
    });

    expect(formsRange(root)).toBe('^1.4.2');
  });

  it('reads devDependencies only, and names the manifest when it has none', () => {
    writeManifest(root, {
      version: '0.0.0',
      dependencies: { [FORMS_PACKAGE]: '^1.0.0' },
    });

    expect(() => formsRange(root)).toThrow(
      `${path.join(root, 'package.json')} declares no ${FORMS_PACKAGE} devDependency.`
    );
  });
});

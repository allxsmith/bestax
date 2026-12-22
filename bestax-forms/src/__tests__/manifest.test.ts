/**
 * The package's manifest, held to the design in its CLAUDE.md: React Hook
 * Form is the app's copy, a validator is the app's choice, and the two
 * packages an install brings with it are the resolver and the types it's
 * written against.
 */
import resolvers from '@hookform/resolvers/package.json';
import manifest from '../../package.json';

describe('the @allxsmith/bestax-forms manifest', () => {
  it('takes React, bestax-bulma and React Hook Form as peers, all required', () => {
    expect(Object.keys(manifest.peerDependencies).sort()).toEqual([
      '@allxsmith/bestax-bulma',
      'react',
      'react-dom',
      'react-hook-form',
    ]);
    expect(manifest).not.toHaveProperty('peerDependenciesMeta');
  });

  it('takes React Hook Form over one caret arm', () => {
    expect(manifest.peerDependencies['react-hook-form']).toMatch(
      /^\^\d+\.\d+\.\d+$/
    );
  });

  it('asks for a React Hook Form the resolver it installs takes, and no older than 7.88', () => {
    const floor = (range: string) =>
      range.replace(/^\^/, '').split('.').map(Number);
    const [major, minor] = floor(manifest.peerDependencies['react-hook-form']);
    const [theirMajor, theirMinor] = floor(
      resolvers.peerDependencies['react-hook-form']
    );
    // The resolver is a dependency, so its peer range binds an app whatever
    // this package says. A lower floor here would promise a React Hook Form
    // the resolver refuses.
    expect(resolvers.peerDependencies['react-hook-form']).toMatch(
      /^\^\d+\.\d+\.\d+$/
    );
    expect(major).toBe(theirMajor);
    expect(minor).toBeGreaterThanOrEqual(theirMinor);
    // Before 7.88.0, `handleSubmit` dropped an error a resolver put on
    // `root`, so a form whose only issue had no path submitted, with empty
    // values. useForm.test.tsx holds the behavior; this holds the floor.
    expect(major).toBe(7);
    expect(minor).toBeGreaterThanOrEqual(88);
  });

  it('installs the resolver and the Standard Schema types, and no validator', () => {
    expect(Object.keys(manifest.dependencies).sort()).toEqual([
      '@hookform/resolvers',
      '@standard-schema/spec',
    ]);
    for (const section of [
      'optionalDependencies',
      'bundleDependencies',
      'bundledDependencies',
    ]) {
      expect(manifest).not.toHaveProperty(section);
    }
  });

  it('keeps zod for its own tests, stories and docs examples', () => {
    expect(manifest.devDependencies).toHaveProperty('zod');
  });
});

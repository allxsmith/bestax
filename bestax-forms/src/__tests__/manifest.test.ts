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

  it('asks for the React Hook Form the resolver it installs asks for', () => {
    // The resolver is a dependency, so its peer range binds an app whatever
    // this package says. A lower floor here would promise a React Hook Form
    // the resolver refuses.
    expect(manifest.peerDependencies['react-hook-form']).toBe(
      resolvers.peerDependencies['react-hook-form']
    );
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

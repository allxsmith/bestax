/**
 * The package's manifest, held to the design in its CLAUDE.md: the AI kit
 * installs nothing of its own. Everything it renders with comes from the
 * app's copies of React and bestax-bulma, which it takes as peers, and the
 * markdown renderer and the chat hook are written here rather than pulled in.
 */
import manifest from '../../package.json';

/** The manifest sections an app's installer reads and installs from. */
const INSTALLED = [
  'dependencies',
  'optionalDependencies',
  'bundleDependencies',
  'bundledDependencies',
] as const;

describe('the @allxsmith/bestax-ai manifest', () => {
  it('installs no runtime dependency of its own', () => {
    const declared = Object.fromEntries(
      INSTALLED.map(section => [
        section,
        (manifest as Record<string, unknown>)[section] ?? null,
      ])
    );
    expect(declared).toEqual(
      Object.fromEntries(INSTALLED.map(section => [section, null]))
    );
  });

  it('takes React, React DOM and bestax-bulma as peers, and nothing else', () => {
    expect(Object.keys(manifest.peerDependencies).sort()).toEqual([
      '@allxsmith/bestax-bulma',
      'react',
      'react-dom',
    ]);
  });
});

// Types that trigger a semantic-release in the per-package release configs
// (each package's release.config.js). Those configs key releases off the
// scope, and their catch-alls release nothing for an unscoped commit of these
// types, which would otherwise fall back to the angular defaults and bump
// EVERY package. So a recognized scope is mandatory here, or the change lands
// with no release at all. `revert` is a second fence behind the configs'
// revert catch-all: commit-analyzer detects a `revert: …` header with git's
// revert body, and its default rules would patch every package for one.
// (commitlint's default ignores skip git-revert-style `Revert "..."` messages
// entirely, so keep reverts conventional and scoped.)
const RELEASE_TYPES = ['feat', 'fix', 'perf', 'refactor', 'style', 'revert'];
const RELEASE_SCOPES = [
  'bulma-ui',
  'docs',
  'create-bestax',
  'bestax-migrate',
  'bestax-mcp',
  'eslint-plugin',
  'bestax-charts',
  'bestax-ai',
  'bestax-forms',
];

export default {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    {
      rules: {
        'release-scope-required': ({ type, scope }) => {
          if (!RELEASE_TYPES.includes(type)) return [true];
          if (RELEASE_SCOPES.includes(scope)) return [true];
          return [
            false,
            `commits of type "${type}" affect package releases and must use one of these scopes: ${RELEASE_SCOPES.join(', ')}`,
          ];
        },
      },
    },
  ],
  // semantic-release's @semantic-release/git makes a "chore(release): <version>
  // [skip ci]" commit whose body is the full changelog (long lines, URLs). That
  // machine commit must not be linted — otherwise the husky commit-msg hook
  // (installed in CI by `npm ci`) fails the release on body/footer-max-line-length.
  ignores: [message => message.startsWith('chore(release):')],
  rules: {
    'release-scope-required': [2, 'always'],
  },
};

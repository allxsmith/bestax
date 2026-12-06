/**
 * How every package's release config parses a commit (#2484).
 *
 * The angular preset reads a header only in the `type(scope): subject` form,
 * so a breaking change written `feat(create-bestax)!: …` came out with no
 * type or scope, and none of a config's scoped rules could match it. With a
 * `BREAKING CHANGE:` footer the analyzer fell back to its default rules, which
 * gave every package a major; without one it released nothing, not even the
 * package it named. commitlint reads the `!` form, so such commits land.
 *
 * `breakingHeaderPattern` is the parser's own option for that form. A header
 * it matches gives its type, scope and subject as the plain form does, and a
 * commit with no `BREAKING CHANGE:` footer gets a breaking note made from its
 * subject, so the `!` alone marks the change breaking, as Conventional Commits
 * has it. It needs a type, so `(bulma-ui)!: x` stays unread. The scope stops
 * at its closing parenthesis, and this pattern is tried before the plain one,
 * so a plain header whose subject holds `)!: ` still reads as the plain header
 * it is.
 *
 * The commit analyzer and the release notes generator both take these, so a
 * commit that decides a release is written into its notes the same way.
 */
export const parserOpts = {
  breakingHeaderPattern: /^(\w+)(?:\(([^()]*)\))?!: (.*)$/,
};

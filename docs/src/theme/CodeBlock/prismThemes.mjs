/**
 * The site's Prism themes (#2208): Prism's `github` in the light scheme and
 * `dracula` in the dark one, with each token color that falls short of 4.5:1
 * on its theme's background (WCAG 1.4.3) moved just far enough to reach it.
 * A moved color keeps its hue and saturation and changes only in lightness,
 * darker on the light background and lighter on the dark one, so a block
 * still reads as the theme it came from. The colors that already pass are
 * Prism's.
 *
 * `docusaurus.config.js` sets them as `prism.theme` and `prism.darkTheme`, so
 * every static code block draws in them, and the live editor takes the one
 * for the current scheme through `usePrismTheme()` (see `index.js` here).
 * `scripts/prism-themes.test.mjs` holds every color a token can take in
 * either theme to 4.5:1.
 *
 * Measured on the block's own background only. A highlighted line (a `{2}` in
 * a fence's info string, or a `highlight-next-line` comment) paints
 * `--docusaurus-highlighted-code-line-bg` under its tokens, which in the light
 * scheme darkens it enough to take these colors back under 4.5:1.
 */
import { themes } from 'prism-react-renderer';

/**
 * `theme` with each color that `colors` names swapped for its replacement in
 * every token type the theme draws in it, and with no token faded: `github`
 * draws namespace prefixes (the `xlink:` of `xlink:href`) at 70% opacity,
 * which takes a prefix in the text color, or in an attribute name's color,
 * under 4.5:1.
 */
function withColors(theme, colors) {
  return {
    ...theme,
    styles: theme.styles.map(({ types, style }) => {
      const unfaded = Object.fromEntries(
        Object.entries(style).filter(([property]) => property !== 'opacity')
      );
      return {
        types,
        style: Object.hasOwn(colors, style.color)
          ? { ...unfaded, color: colors[style.color] }
          : unfaded,
      };
    }),
  };
}

/** Prism's `github`, on its `#f6f8fa`. */
export const lightCodeTheme = withColors(themes.github, {
  // Comments, prolog, doctype and cdata.
  '#999988': '#737363',
  // Strings and attribute values.
  '#e3116c': '#dd1169',
  // Numbers, booleans, constants, properties and variables, and entities,
  // URLs, symbols, regexes and inserted lines.
  '#36acaa': '#287e7d',
  // Attribute names and at-rules.
  '#00a4db': '#007ba5',
  // Function names, and deleted lines.
  '#d73a49': '#d53342',
});

/** Prism's `dracula`, on its `#282A36`. */
export const darkCodeTheme = withColors(themes.dracula, {
  // Comments.
  'rgb(98, 114, 164)': 'rgb(131, 144, 183)',
});

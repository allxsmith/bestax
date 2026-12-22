`src/blocks/code-highlight/` holds `prismHighlighter`, the syntax highlighter for every CodeBlock
in the app. Set it once, at the app's root:

```tsx
<ConfigProvider codeHighlighter={prismHighlighter}>{app}</ConfigProvider>
```

- Prism tokenizes the code, and the adapter maps its token names to CodeBlock's token types. The
  colors are CodeBlock's own, from Bulma's colors in both schemes, so there is no theme
  stylesheet. Change one through CodeBlock's `--bulma-code-block-token-<type>-color` variables.
- The block loads a fixed set of languages: markup, css, clike, javascript, jsx, typescript, tsx,
  json, bash, sql, python, go, yaml and diff. A fence's short names (`ts`, `js`, `sh`, `py`,
  `yml`, `html`) map to those. For another, import its component from `prismjs/components/` in
  your own code; the highlighter reads Prism's languages as it tokenizes. Some components build
  on another and throw when it isn't loaded yet, so import those first, in order: `prism-c`
  before `prism-cpp`, for one. Prism's `components.json` lists what each one requires.
- A language Prism doesn't know renders plain, with its label still showing.
- Code always renders as text, highlighted or not, never as HTML.
- Prism also highlights by itself once the page loads: any `code` with a `language-` or `lang-`
  class, or inside an element with one. CodeBlock and bestax-ai's Markdown render no such class,
  so it touches nothing of theirs. Give no element React renders such a class, or Prism rewrites
  it under React.

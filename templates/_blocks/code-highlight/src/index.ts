/**
 * The syntax highlighter for every CodeBlock in an app, through
 * ConfigProvider's `codeHighlighter`: Prism tokenizes, and this maps its
 * token names to CodeBlock's token types and splits its token tree into
 * lines. The colors are CodeBlock's own, never a Prism theme. After the
 * Prism adapter in bestax's CodeBlock docs ("A Prism Highlighter").
 */
import Prism from 'prismjs';
// In Prism's own order, since each builds on the ones before it.
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-diff';
import type {
  CodeBlockHighlighter,
  CodeBlockToken,
  CodeBlockTokenType,
} from '@allxsmith/bestax-bulma';

/** Prism's token names, and the type each is in CodeBlock. */
const TYPES: Record<string, CodeBlockTokenType> = {
  keyword: 'keyword',
  boolean: 'keyword',
  string: 'string',
  'template-string': 'string',
  char: 'string',
  regex: 'string',
  number: 'number',
  comment: 'comment',
  function: 'function',
  'class-name': 'type',
  builtin: 'type',
  property: 'property',
  tag: 'tag',
  'attr-name': 'attribute',
  operator: 'operator',
  punctuation: 'punctuation',
  variable: 'variable',
};

/** A fence's short names, as Prism names the language. */
export const ALIASES: Record<string, string> = {
  ts: 'typescript',
  js: 'javascript',
  sh: 'bash',
  shell: 'bash',
  py: 'python',
  yml: 'yaml',
  html: 'markup',
};

/** Walks Prism's token tree, starting a new line at each newline. */
function toLines(
  stream: Prism.TokenStream,
  type: CodeBlockTokenType | undefined,
  lines: CodeBlockToken[][]
) {
  if (typeof stream === 'string') {
    stream.split('\n').forEach((text, i) => {
      if (i > 0) lines.push([]);
      if (text) lines[lines.length - 1].push({ content: text, type });
    });
  } else if (Array.isArray(stream)) {
    for (const part of stream) toLines(part, type, lines);
  } else {
    toLines(stream.content, TYPES[stream.type] ?? type, lines);
  }
  return lines;
}

/** The highlighter, for ConfigProvider's `codeHighlighter` or a CodeBlock's `highlighter`. */
export const prismHighlighter: CodeBlockHighlighter = {
  tokenize(code, language) {
    // Own keys only, so a fence named after one of Prism's helpers, or an
    // object's built-ins, is a language it doesn't know.
    const name = Object.hasOwn(ALIASES, language)
      ? ALIASES[language]
      : language;
    const grammar = Object.hasOwn(Prism.languages, name)
      ? Prism.languages[name]
      : undefined;
    if (!grammar || typeof grammar !== 'object') return null;
    return { lines: toLines(Prism.tokenize(code, grammar), undefined, [[]]) };
  },
};

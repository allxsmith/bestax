import React, {
  forwardRef,
  memo,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import {
  classNames,
  prefixedClassNames,
  usePrefixedClassNames,
} from '../helpers/classNames';
import {
  useBulmaClasses,
  BulmaClassesProps,
  validColors,
} from '../helpers/useBulmaClasses';
import { useConfig } from '../helpers/Config';
import { useControlled } from '../helpers/useControlled';
import { useLatestRef } from '../helpers/useLatestRef';
import { useIsHydrated } from '../helpers/useIsHydrated';
import { useClientLayoutEffect } from '../helpers/useClientLayoutEffect';
import { moveFocusOut } from '../helpers/moveFocusOut';
import {
  clippingAncestors,
  scrollsOverflow,
} from '../helpers/clippingAncestors';
import { whenFontsLoad } from '../helpers/whenFontsLoad';
import { warnOnce } from '../helpers/devWarnings';
import { isGiven } from '../helpers/isGiven';
import { Pre } from '../elements/Pre';
import { Button } from '../elements/Button';
import { CopyButton } from '../elements/CopyButton';
import { ToggleButton } from '../elements/ToggleButton';
import { Icon } from '../elements/Icon';

// Spelled out rather than read off a list, so the API page can show the
// values. The record below is held to it both ways by the compiler.
/**
 * What a token is, which picks its color: each has a class of CodeBlock's own,
 * `code-block-token-<type>`, colored by a `--bulma-code-block-token-<type>-color`
 * variable.
 */
export type CodeBlockTokenType =
  | 'keyword'
  | 'string'
  | 'number'
  | 'comment'
  | 'function'
  | 'type'
  | 'property'
  | 'tag'
  | 'attribute'
  | 'operator'
  | 'punctuation'
  | 'variable';

/** Every token type, a key each. */
const codeBlockTokenTypes: Record<CodeBlockTokenType, true> = {
  keyword: true,
  string: true,
  number: true,
  comment: true,
  function: true,
  type: true,
  property: true,
  tag: true,
  attribute: true,
  operator: true,
  punctuation: true,
  variable: true,
};

/** A run of text in one line of code, and what it is. */
export interface CodeBlockToken {
  /** The text, rendered as text, never as HTML. */
  content: string;
  /**
   * What the text is, which picks its color. Without one, or with a type
   * CodeBlock doesn't know, the text renders in the code's own color.
   */
  type?: CodeBlockTokenType | undefined;
}

/** What a highlighter's `tokenize` returns for the code it was given. */
export interface CodeBlockTokenizeResult {
  /**
   * The tokens of each line of the code, one array per line and in order, so
   * there are as many as the code has lines. A line's tokens together hold
   * its text, without the newline that ends it. A result with a different
   * number of lines renders that code plain.
   */
  lines: CodeBlockToken[][];
  /**
   * Where the grammar stopped at the end of the code, such as inside a block
   * comment. CodeBlock hands it back with the lines that follow, so as the
   * code grows, while it streams in, only the new lines are tokenized. Return
   * one, `null` included, whenever lines tokenized from it come out as they
   * would inside the whole code, such as when no line depends on the ones
   * before it. Left out, CodeBlock tokenizes the whole code each time it
   * changes.
   */
  state?: unknown;
}

/**
 * Splits code in a language into lines of typed tokens, or returns `null` for
 * a language it doesn't know, which renders the code plain. It's called while
 * CodeBlock renders, so it must not wait on anything: a language that loads
 * later goes in the highlighter's `load`. `state` is what an earlier call
 * returned for the lines before this code, or `undefined` at the start.
 */
export type CodeBlockTokenize = (
  code: string,
  language: string,
  state?: unknown
) => CodeBlockTokenizeResult | null;

/**
 * A highlighter: a `tokenize` function, and an optional `load` for a language
 * that isn't ready when CodeBlock first renders. Pass this object, or the
 * `tokenize` function on its own, as CodeBlock's `highlighter` or
 * `ConfigProvider`'s `codeHighlighter`. Both are called as methods of the
 * object, so a class instance keeps its `this`. A plain object is told apart
 * by its `tokenize`, so a new one written inline around the same function is
 * the same highlighter, and a class instance by itself, so another instance
 * of the class is another highlighter.
 */
export interface CodeBlockHighlighter {
  /** Splits code in a language into lines of typed tokens. */
  tokenize: CodeBlockTokenize;
  /**
   * Gets a language ready, such as by importing its grammar. CodeBlock calls
   * it after it renders, when `tokenize` returns `null` for the block's
   * language, and tokenizes again once it settles, once for each language and
   * highlighter. Meanwhile the code renders plain, and stays plain if
   * it rejects or `tokenize` still returns `null`.
   * With `load` given, the server render and the render that hydrates it are
   * plain too, so they match whatever the server had loaded.
   */
  load?: (language: string) => Promise<unknown>;
}

/**
 * The strings CodeBlock's buttons show and announce, each with an English
 * default. A key left out, or set to an empty string, keeps its default.
 */
export interface CodeBlockLabels {
  /**
   * The copy button's name.
   * @defaultValue 'Copy code'
   */
  copy?: string;
  /**
   * Announced after a copy.
   * @defaultValue 'Copied to the clipboard'
   */
  copiedStatus?: string;
  /**
   * Announced when the copy fails.
   * @defaultValue "Couldn't copy to the clipboard"
   */
  failedStatus?: string;
  /**
   * The wrap toggle's name, which stays the same pressed or not.
   * @defaultValue 'Wrap lines'
   */
  wrap?: string;
  /**
   * The text of the button under collapsed code, which shows the rest.
   * @defaultValue 'Show more'
   */
  showMore?: string;
  /**
   * The text of the button under code shown in full, which collapses it.
   * @defaultValue 'Show less'
   */
  showLess?: string;
}

const validCodeBlockSizes = ['small', 'medium', 'large'] as const;

/**
 * Props for the CodeBlock component. The helper props, the other attributes
 * and the `ref` land on the root `<div>`. The native `title` attribute isn't
 * one of them, since `title` here is the caption.
 *
 * @extraProp {React.Ref<HTMLDivElement>} [ref] - Ref forwarded to the root `<div>`.
 */
export interface CodeBlockProps
  extends
    Omit<React.HTMLAttributes<HTMLDivElement>, 'color' | 'title'>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Additional CSS classes to apply. */
  className?: string | undefined;
  /**
   * The code, rendered as text and never as HTML. A line break at the very
   * end isn't drawn as a line of its own.
   */
  code: string;
  /**
   * The language's name, such as `tsx`. It's what the highlighter is asked
   * to tokenize and the label's text. Without one, nothing is tokenized.
   */
  language?: string | undefined;
  /**
   * A caption, such as a file name, at the start of the header. It names the
   * code, which is a region a keyboard can scroll while its lines run past
   * the edge. Without one, the language label names it, and with that
   * hidden too, the language.
   */
  title?: React.ReactNode;
  /** Shows `language` in the header. */
  showLanguage?: boolean;
  /** Shows each line's number beside it, kept out of a copy and out of what a screen reader reads. */
  showLineNumbers?: boolean;
  /** The first line's number, for an excerpt that starts partway through a file. */
  startLine?: number;
  /**
   * Whether long lines wrap, when you hold the state. Setting it makes the
   * wrapping controlled: the wrap toggle only calls `onWrapChange`, and
   * nothing changes until you pass the new value. Unwrapped, a long line runs
   * past the edge, and the code scrolls sideways.
   */
  wrap?: boolean | undefined;
  /** Whether long lines wrap to begin with, when the block holds the state. */
  defaultWrap?: boolean;
  /** Called with the new state each time the wrap toggle is pressed. */
  onWrapChange?: (wrap: boolean) => void;
  /** Adds a toggle to the header that wraps and unwraps long lines. */
  showWrapToggle?: boolean;
  /**
   * Adds a button to the header that copies `code`, without one line break
   * at its very end, so a pasted command doesn't run as it lands. It's held
   * while that leaves nothing to copy or the code is streaming: drawn
   * disabled and `aria-disabled`,
   * and a press does nothing, but it stays focusable, so a block that starts
   * streaming doesn't drop the focus of someone on its button.
   */
  showCopyButton?: boolean;
  /**
   * Lines to highlight, counting the code's own lines from 1 whatever
   * `startLine` is. Each is a `<mark>`. A line also in `addedLines` or
   * `removedLines` is drawn as that instead.
   */
  highlightLines?: number[] | undefined;
  /**
   * Lines added in a diff, counting from 1 like `highlightLines`. Each is an
   * `<ins>`, with a `+` beside it that's kept out of a copy and out of what a
   * screen reader reads. A line in both `addedLines` and `removedLines` is
   * added.
   */
  addedLines?: number[] | undefined;
  /**
   * Lines removed in a diff, counting from 1 like `highlightLines`. Each is a
   * `<del>`, with a `-` beside it, kept out of a copy and out of what a screen
   * reader reads.
   */
  removedLines?: number[] | undefined;
  /**
   * The height the code grows to, then scrolls past. A number is pixels, and
   * a string is any CSS length. The header stays above it. With
   * `isCollapsible`, it's the height the code collapses to instead.
   */
  maxHeight?: number | string | undefined;
  /**
   * Collapses code taller than `maxHeight` to that height, with a "Show
   * more" button under it that shows the rest, and then "Show less". It needs
   * `maxHeight`, and without one the code shows in full, with no button.
   * Collapsed, the code is cut off at that height rather than scrolling down
   * past it, though a long line still scrolls sideways, and code that fits
   * gets no button. Something that scrolls it down anyway, such as the
   * browser's find showing a match past the cut, shows it in full, the way a
   * `<details>` opens. The button is a real button, with `aria-expanded` and
   * `aria-controls`, and its text comes from `labels`. Pressing it leaves
   * focus where it is, and collapsing the code while focus is in it moves
   * focus to the button. Until the page measures the code, such as in the
   * server's render, the button shows.
   */
  isCollapsible?: boolean;
  /**
   * Whether the code shows in full, past `maxHeight`, when you hold the
   * state, with `isCollapsible`. Setting it makes the state controlled: the
   * button only calls `onOpenChange`, and nothing changes until you pass the
   * new value.
   */
  open?: boolean | undefined;
  /** Whether the code shows in full to begin with, when the block holds the state, with `isCollapsible`. */
  defaultOpen?: boolean;
  /**
   * Called with the new state each time the "Show more" or "Show less"
   * button is pressed, and with `true` when something scrolls collapsed code
   * down, such as the browser's find.
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * Tokenizes the code: a highlighter object, or its `tokenize` function on
   * its own. `null` renders plain text. Left out, it's the `ConfigProvider`'s
   * `codeHighlighter`, and without one the code renders plain. Pass one that
   * stays the same from render to render, defined at module scope or in a
   * `useMemo`: CodeBlock remembers the lines it tokenized, and the languages
   * it loaded, only while it's the same highlighter, so a `tokenize` written
   * inline tokenizes the whole code, and tries `load` again, every render. A
   * plain object is the same while its `tokenize` is, and a class instance
   * is its own: another instance of the class starts over.
   * Code with a line over 5,000 characters, such as minified code, renders
   * plain without a call to it.
   */
  highlighter?: CodeBlockHighlighter | CodeBlockTokenize | null | undefined;
  /**
   * Set while the code is still arriving, such as in a chat reply. The block
   * says it's busy through `aria-busy`, so a screen reader doesn't read each
   * change, and holds the copy button until it's cleared. While the code
   * only grows, streaming or not, the lines already tokenized are kept and
   * only new ones are tokenized, when the highlighter's `tokenize` returns a
   * `state`. When it doesn't, the whole code is tokenized each time.
   */
  isStreaming?: boolean;
  /** Sizes the code, the header and its buttons together. */
  size?: 'small' | 'medium' | 'large' | undefined;
  /** More buttons for the header, placed before the wrap toggle and the copy button. */
  actions?: React.ReactNode;
  /** Translations for the buttons' names and text, and the copy's announcements. */
  labels?: CodeBlockLabels;
  /** Text color helper. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Background color helper. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
}

// Code with a line longer than this renders plain rather than being
// tokenized, since a grammar's patterns can take far longer on a line of
// minified code than the rest of the code put together, and a line left out
// would leave the grammar's state wrong for the lines after it.
const LONGEST_TOKENIZED_LINE = 5000;

/**
 * What tells one highlighter from another. A function is itself. A plain
 * object, such as `{ tokenize, load }` written inline, is its `tokenize`, so
 * a new object around the same function each render is the same highlighter.
 * Any other object, such as a class instance, is itself, since every instance
 * of a class shares the class's `tokenize`.
 */
function highlighterKey(
  highlighter: CodeBlockHighlighter | CodeBlockTokenize
): unknown {
  if (typeof highlighter === 'function') return highlighter;
  const prototype: unknown = Object.getPrototypeOf(highlighter);
  return prototype === Object.prototype || prototype === null
    ? highlighter.tokenize
    : highlighter;
}

/** What the block keeps of the lines it tokenized, to carry on from. */
interface TokenCache {
  /** The highlighter they were tokenized with, as `highlighterKey` tells it. */
  key: unknown;
  language: string;
  /** Whether `tokenize` hands back a state; unknown until it's called. */
  resumable: boolean | undefined;
  /** The lines tokenized so far, each followed by its newline. */
  text: string;
  /** Their tokens. */
  lines: CodeBlockToken[][];
  /** The state `tokenize` returned at the end of them. */
  state: unknown;
}

/** What `tokenize` returning `null` comes to: a language it doesn't know yet. */
const UNKNOWN = 'unknown';

/** What one call to `tokenize` gave. */
interface Tokenized {
  lines: CodeBlockToken[][];
  state: unknown;
  resumable: boolean;
}

/**
 * Tokenizes lines from `state`. `UNKNOWN` when `tokenize` returns `null`, and
 * `null` when it throws or returns another number of lines than it was given.
 * Either renders the code plain, but only an unknown language is loaded.
 */
function tokenizeLines(
  highlighter: CodeBlockHighlighter | CodeBlockTokenize,
  language: string,
  lines: string[],
  state: unknown
): Tokenized | typeof UNKNOWN | null {
  const code = lines.join('\n');
  let result: CodeBlockTokenizeResult | null;
  try {
    // A method call on an object, so a highlighter that's a class instance
    // keeps its `this`.
    result =
      typeof highlighter === 'function'
        ? highlighter(code, language, state)
        : highlighter.tokenize(code, language, state);
  } catch (error) {
    warnOnce(
      'CodeBlock:tokenize-threw',
      `[bestax-bulma] A CodeBlock highlighter threw while tokenizing ` +
        `"${language}", so the code renders plain: ${String(error)}`
    );
    return null;
  }
  if (result === null) return UNKNOWN;
  if (result?.lines?.length !== lines.length) return null;
  return {
    lines: result.lines,
    state: result.state,
    resumable: result.state !== undefined,
  };
}

/**
 * The tokens of each line, or `UNKNOWN` or `null` when the code renders plain,
 * as `tokenizeLines` says. A
 * highlighter that hands back a state carries on from what the cache holds
 * while the code only grows: the lines before the last are kept, with the
 * state at their end, and the last, which may still be growing, is tokenized
 * each time. One that doesn't tokenizes the whole code each time. Whether it
 * does is learned from its first result, and only a stream, which tokenizes
 * its lines apart, starts out as though it does.
 */
function tokensFor(
  box: { current: TokenCache | null },
  highlighter: CodeBlockHighlighter | CodeBlockTokenize,
  key: unknown,
  language: string,
  code: string,
  lines: string[],
  streaming: boolean
): CodeBlockToken[][] | typeof UNKNOWN | null {
  if (lines.some(line => line.length > LONGEST_TOKENIZED_LINE)) return null;
  let cache = box.current;
  if (!cache || cache.key !== key || cache.language !== language) {
    cache = box.current = {
      key,
      language,
      resumable: undefined,
      text: '',
      lines: [],
      state: undefined,
    };
  }
  if (cache.resumable ?? streaming) {
    if (!code.startsWith(cache.text)) {
      cache.text = '';
      cache.lines = [];
      cache.state = undefined;
    }
    const finished = lines.slice(cache.lines.length, -1);
    if (finished.length > 0) {
      const done = tokenizeLines(highlighter, language, finished, cache.state);
      if (!done || done === UNKNOWN) return done;
      cache.resumable = done.resumable;
      if (done.resumable) {
        cache.lines = cache.lines.concat(done.lines);
        cache.text += finished.join('\n') + '\n';
        cache.state = done.state;
      }
    }
    if (cache.resumable !== false) {
      const last = tokenizeLines(
        highlighter,
        language,
        lines.slice(-1),
        cache.state
      );
      if (!last || last === UNKNOWN) return last;
      return cache.lines.concat(last.lines);
    }
  }
  const whole = tokenizeLines(highlighter, language, lines, undefined);
  if (!whole || whole === UNKNOWN) return whole;
  cache.resumable = whole.resumable;
  return whole.lines;
}

/** How a line is marked. */
type LineKind = 'added' | 'removed' | 'highlighted' | undefined;

const lineTags = {
  added: 'ins',
  removed: 'del',
  highlighted: 'mark',
} as const;

interface CodeBlockLineProps {
  text: string;
  /** Its tokens, or `null` to render the text plain. */
  tokens: CodeBlockToken[] | null;
  kind: LineKind;
  number: number | undefined;
  /** Whether the line ends with its newline: all but the last, and an empty last. */
  newline: boolean;
  /** The line's classes, prefixed. */
  className: string;
  /** Each token type's class, prefixed. */
  tokenClasses: ReadonlyMap<string, string>;
}

/**
 * One line, a block of its own: its tokens as text in CodeBlock's token
 * classes, then its newline, so the code's text, and a copy of it, keeps its
 * line breaks. It takes its classes from the block rather than reading the
 * class prefix itself, so it renders again only when what it shows changes,
 * not each time a `ConfigProvider` above does, and lines a stream has
 * finished keep their nodes as later ones arrive.
 */
const CodeBlockLine = memo(function CodeBlockLine({
  text,
  tokens,
  kind,
  number,
  newline,
  className,
  tokenClasses,
}: CodeBlockLineProps) {
  const Tag = kind ? lineTags[kind] : 'span';
  return (
    <Tag className={className} data-line={number}>
      {tokens
        ? tokens.map((token, index) => {
            const tokenClass = token.type && tokenClasses.get(token.type);
            return tokenClass ? (
              <span key={index} className={tokenClass}>
                {token.content}
              </span>
            ) : (
              <React.Fragment key={index}>{token.content}</React.Fragment>
            );
          })
        : text}
      {newline ? '\n' : null}
    </Tag>
  );
});

/** Lines of text, the last one bent back under them: wrapping. */
const WrapGlyph = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    width="1em"
    height="1em"
    focusable="false"
  >
    <path d="M2 3.5h12M2 12.5h3.5M2 8h9a2.25 2.25 0 0 1 0 4.5H8.5" />
    <path d="M10 11l-1.5 1.5L10 14" />
  </svg>
);

/** A chevron, pointing down to show more and up to show less. */
const ChevronGlyph = ({ up }: { up: boolean }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    width="1em"
    height="1em"
    focusable="false"
  >
    <path d={up ? 'M4 10l4-4 4 4' : 'M4 6l4 4 4-4'} />
  </svg>
);

/** What a collapsible block found when it measured its code. */
interface CodeFit {
  /** The code runs past the collapsed height. */
  clips: boolean;
  /** A line runs past the edge, so the collapsed code scrolls sideways. */
  sideways: boolean;
}

// Layout can land a fraction of a pixel short of an edge, so anything closer
// than this fits.
const FIT_SLACK = 1;

/**
 * Measures the code in its `<pre>` against the collapsed height. Collapsed,
 * it's measured as it is. Shown in full, it's collapsed for the moment it
 * takes to measure and put back at once, before the browser paints, so no
 * one sees it.
 */
function measureFit(
  pre: HTMLElement,
  collapsed: boolean,
  height: string
): CodeFit {
  const style = pre.style;
  const saved = { maxHeight: style.maxHeight, overflowY: style.overflowY };
  if (!collapsed) {
    style.maxHeight = height;
    style.overflowY = 'hidden';
  }
  const fit = {
    clips: pre.scrollHeight - pre.clientHeight > FIT_SLACK,
    sideways: pre.scrollWidth - pre.clientWidth > FIT_SLACK,
  };
  style.maxHeight = saved.maxHeight;
  style.overflowY = saved.overflowY;
  return fit;
}

/**
 * Scrolls what holds `element` down by `by`: its nearest ancestor that
 * scrolls up and down and has more to scroll, or else the page.
 */
function scrollHolderBy(element: Element, by: number): void {
  for (const { element: holder, style } of clippingAncestors(element)) {
    if (
      scrollsOverflow(style.overflowY) &&
      holder.scrollHeight > holder.clientHeight
    ) {
      holder.scrollTop += by;
      return;
    }
  }
  element.ownerDocument.defaultView?.scrollBy(0, by);
}

/** The buttons' size for each of the block's. */
const buttonSizes = {
  small: 'small',
  medium: undefined,
  large: 'medium',
} as const;

/**
 * The `CodeBlock` component renders a block of code with a header that labels its language and copies it, and lines a highlighter can color.
 *
 * The code renders through `Pre`, so while its lines run past the edge it's
 * a tab stop a keyboard can scroll, named by the `title` or the language.
 * It's always left to right, while the header follows the page. Highlighting
 * is a highlighter you pass, here or on `ConfigProvider` as
 * `codeHighlighter`, that splits the code into lines of typed tokens:
 * CodeBlock renders them as text in its own classes, colored from Bulma's
 * `*-on-scheme` colors, and never as HTML. bestax ships no highlighter, and
 * the docs show one built on Prism and one on Shiki. Line numbers and diff
 * markers are drawn by CSS, so they're never copied or read out, and
 * highlighted, added and removed lines are `<mark>`, `<ins>` and `<del>`.
 * With `isCollapsible`, long code collapses to `maxHeight` under a "Show
 * more" button.
 *
 * @function
 * @param {CodeBlockProps} props - Props for the CodeBlock component.
 * @param {React.Ref<HTMLDivElement>} ref - Forwarded ref to the root `<div>`.
 * @returns {JSX.Element} The rendered code block.
 *
 * @example
 * <CodeBlock code="npm install @allxsmith/bestax-bulma" language="bash" />
 *
 * @example
 * <CodeBlock
 *   code={source}
 *   language="tsx"
 *   title="App.tsx"
 *   showLineNumbers
 *   highlightLines={[3]}
 *   highlighter={prismHighlighter}
 * />
 */
export const CodeBlock = forwardRef<HTMLDivElement, CodeBlockProps>(
  function CodeBlock(
    {
      className,
      textColor,
      bgColor,
      code,
      language,
      title,
      showLanguage = true,
      showLineNumbers = false,
      startLine = 1,
      wrap: controlledWrap,
      defaultWrap = false,
      onWrapChange,
      showWrapToggle = false,
      showCopyButton = true,
      highlightLines,
      addedLines,
      removedLines,
      maxHeight,
      isCollapsible = false,
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      highlighter: highlighterProp,
      isStreaming = false,
      size,
      actions,
      labels,
      ...props
    },
    ref
  ) {
    const { bulmaHelperClasses, rest } = useBulmaClasses({
      color: textColor,
      backgroundColor: bgColor,
      ...props,
    });
    const { codeHighlighter, classPrefix } = useConfig();
    const id = useId();

    const [wrap, setWrap] = useControlled(controlledWrap, defaultWrap);
    const handleWrapChange = (next: boolean) => {
      setWrap(next);
      onWrapChange?.(next);
    };

    // The code as it's drawn: line breaks as newlines, and no line of its own
    // for a line break at the very end, which is also what a copy leaves off.
    const copied = code.replace(/(\r\n?|\n)$/, '');
    const shown = useMemo(() => copied.replace(/\r\n?/g, '\n'), [copied]);
    const lines = useMemo(() => shown.split('\n'), [shown]);

    // Collapsing needs a height to collapse to, and without one the block
    // is what it would be without `isCollapsible`.
    if (isCollapsible && maxHeight === undefined) {
      warnOnce(
        'CodeBlock:collapsible-without-maxHeight',
        '[bestax-bulma] <CodeBlock isCollapsible> needs a maxHeight, the ' +
          'height it collapses to, so it shows the whole code with no button.'
      );
    }
    const collapsible = isCollapsible && maxHeight !== undefined;
    const [open, setOpen] = useControlled(controlledOpen, defaultOpen);
    const collapsed = collapsible && !open;
    const collapsedHeight =
      typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight;

    // The `<code>`, whose parent is the `<pre>`, which `Pre` takes no ref to.
    const codeRef = useRef<HTMLElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);
    const preOf = () => codeRef.current!.parentElement!;

    // Asks for the other state, and renders what the caller makes of it at
    // once, so a handler can tell whether the code is cut off now: a caller
    // holding `open` may keep it as it was. Collapsed code is the only kind
    // with a `max-height` of its own.
    const requestOpen = (next: boolean) => {
      // eslint-disable-next-line @eslint-react/dom-no-flush-sync -- the handler reads the state the caller settled on, and scrolls by it, before the browser paints
      flushSync(() => {
        setOpen(next);
        onOpenChange?.(next);
      });
      return preOf().style.maxHeight !== '';
    };
    // The button that collapses the code keeps itself in view, which the code
    // shrinking above it could carry it out of. A click focuses no button in
    // Safari, so this doesn't wait on focus.
    const handleToggleClick = () => {
      if (requestOpen(!open) && open) {
        toggleRef.current?.scrollIntoView?.({ block: 'nearest' });
      }
    };
    // Something other than the reader scrolled collapsed code down, such as
    // the browser's find showing a match past the cut, which no wheel or key
    // could scroll back. The code goes back to its top, where a caller that
    // keeps it collapsed leaves it, and shows in full, as a `<details>` opens.
    // What the scroll brought into view is then that much further down the
    // page, so what holds the block scrolls down with it.
    const handleCollapsedScroll = (event: React.UIEvent<HTMLPreElement>) => {
      const pre = event.currentTarget;
      const by = pre.scrollTop;
      if (by <= 0) return;
      pre.scrollTop = 0;
      if (!requestOpen(true)) scrollHolderBy(pre, by);
    };

    // Whether the code runs past the collapsed height, measured on the
    // client, and again whenever it or the room it has changes size, or the
    // page's fonts load. Until then, as on the server, it's taken to, since a
    // block is made collapsible for code that's long, and a block that stops
    // being collapsible forgets what it measured.
    const [fit, setFit] = useState<CodeFit | null>(null);
    if (fit && !collapsible) setFit(null);
    // Where there's no ResizeObserver, what measures it again as it changes.
    const remeasureRef = useRef<(() => void) | null>(null);
    useClientLayoutEffect(() => {
      if (!collapsible) return;
      const code = codeRef.current!;
      const pre = code.parentElement!;
      const remeasure = () => {
        const next = measureFit(pre, collapsed, collapsedHeight!);
        setFit(prev =>
          prev?.clips === next.clips && prev.sideways === next.sideways
            ? prev
            : next
        );
      };
      remeasure();
      const unfont = whenFontsLoad(pre.ownerDocument, remeasure);
      if (typeof ResizeObserver === 'undefined') {
        remeasureRef.current = remeasure;
        return () => {
          unfont();
          remeasureRef.current = null;
        };
      }
      const resizes = new ResizeObserver(remeasure);
      resizes.observe(pre);
      resizes.observe(code);
      return () => {
        unfont();
        resizes.disconnect();
      };
    }, [collapsible, collapsed, collapsedHeight]);
    // The code and its wrapping are all that change its size here.
    useClientLayoutEffect(() => {
      remeasureRef.current?.();
    }, [shown, wrap]);

    // The button shows while there's more to show, and while it has focus,
    // so code that stops running past the height doesn't drop that focus.
    const [toggleFocused, setToggleFocused] = useState(false);
    // Only a block that stops being collapsible takes the button away while
    // it has focus, and a removed button may fire no blur.
    if (toggleFocused && !collapsible) setToggleFocused(false);
    const hasToggle = collapsible && (fit?.clips !== false || toggleFocused);
    // Collapsed code that's cut off and doesn't run past the edge has nothing
    // for the keyboard to scroll, so it's no tab stop, and no region either,
    // which a page of collapsed blocks would fill with landmarks.
    const stillCode = collapsed && !!fit && !fit.sideways;

    // Collapsing while focus is in the code, which is what's cut off, moves
    // it to the button, which focusing brings into view.
    useClientLayoutEffect(() => {
      if (collapsed) moveFocusOut([preOf()], toggleRef.current, null);
    }, [collapsed]);

    const highlighter =
      highlighterProp === undefined ? codeHighlighter : highlighterProp;
    const tokenize =
      typeof highlighter === 'function' ? highlighter : highlighter?.tokenize;
    const load =
      typeof highlighter === 'function' ? undefined : highlighter?.load;
    // Which highlighter it is, which the lines it tokenized, and the
    // languages it tried to load, are kept for.
    const key = highlighter ? highlighterKey(highlighter) : undefined;

    // A highlighter that loads its languages may have loaded more on the
    // client than on the server, so with one, the code stays plain until
    // the page has hydrated. What it last tried to load, keyed on the
    // language and the highlighter rather than `load`, so a highlighter
    // object written inline around a `tokenize` that stays the same isn't
    // asked again each render, while another highlighter is.
    const hydrated = useIsHydrated();
    const [tried, setTried] = useState<{ key: unknown; language: string }>();
    const loaded = tried?.key === key && tried?.language === language;
    // The object `load` is called on, the latest one, so an object written
    // inline doesn't run the effect again each render.
    const loaderRef = useLatestRef(
      typeof highlighter === 'function' ? undefined : highlighter
    );

    // What the block tokenized last, for the highlighter and language it
    // was tokenized with, so a stream tokenizes only the lines it adds.
    const cacheRef = useRef<TokenCache | null>(null);
    const canTokenize = !!tokenize && !!language && (hydrated || !load);
    const tokenized = useMemo(
      () =>
        canTokenize
          ? tokensFor(
              // eslint-disable-next-line react-hooks/refs -- read and written in render on purpose: it's a memo checked against the highlighter, the language and the code it was made from, so a render it's stale for starts over rather than showing what it holds
              cacheRef,
              highlighter!,
              key,
              language!,
              shown,
              lines,
              isStreaming
            )
          : null,
      // `isStreaming` only says how to start with a highlighter that hasn't
      // been called yet, so it's left out: a stream that ends tokenizes
      // nothing more. So is `highlighter`, which `key` stands for. `loaded`
      // tokenizes again once a language loads.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [canTokenize, key, language, shown, lines, loaded]
    );
    const tokens = Array.isArray(tokenized) ? tokenized : null;

    const needsLoad = !!load && tokenized === UNKNOWN && !loaded;
    useEffect(() => {
      if (!needsLoad) return;
      let live = true;
      const attempt = { key, language: language! };
      Promise.resolve()
        // A method call, so a class instance keeps its `this`.
        .then(() => loaderRef.current?.load?.(attempt.language))
        .then(undefined, error => {
          warnOnce(
            `CodeBlock:load-failed:${attempt.language}`,
            `[bestax-bulma] A CodeBlock highlighter couldn't load ` +
              `"${attempt.language}", so its code renders plain: ${String(error)}`
          );
        })
        .then(() => {
          if (live) setTried(attempt);
        });
      return () => {
        live = false;
      };
    }, [needsLoad, key, language, loaderRef]);

    const added = new Set(addedLines);
    const removed = new Set(removedLines);
    const highlighted = new Set(highlightLines);
    const hasDiff = added.size > 0 || removed.size > 0;
    const drawsLines = showLineNumbers || hasDiff || highlighted.size > 0;

    const lastNumber = startLine + lines.length - 1;
    const gutterWidth =
      (showLineNumbers
        ? Math.max(String(startLine).length, String(lastNumber).length)
        : 0) + (hasDiff ? (showLineNumbers ? 2 : 1) : 0);

    const rootClass = usePrefixedClassNames('code-block', {
      [`is-${size}`]: size && validCodeBlockSizes.includes(size),
      'is-wrapped': wrap,
      'is-streaming': isStreaming,
      'has-line-numbers': showLineNumbers,
      'has-diff': hasDiff,
      'is-collapsible': collapsible,
      'is-collapsed': collapsed,
    });
    const headerClass = usePrefixedClassNames('code-block-header');
    const footerClass = usePrefixedClassNames('code-block-footer');
    const titleClass = usePrefixedClassNames('code-block-title');
    const languageClass = usePrefixedClassNames('code-block-language');
    const actionsClass = usePrefixedClassNames('code-block-actions');
    const bodyClass = usePrefixedClassNames('code-block-body');
    const codeClass = usePrefixedClassNames('code-block-code');
    // Worked out once per prefix, so the lines' props stay the same.
    const lineClasses = useMemo(
      () => ({
        plain: prefixedClassNames(classPrefix, 'code-block-line'),
        added: prefixedClassNames(classPrefix, 'code-block-line is-added'),
        removed: prefixedClassNames(classPrefix, 'code-block-line is-removed'),
        highlighted: prefixedClassNames(
          classPrefix,
          'code-block-line is-highlighted'
        ),
      }),
      [classPrefix]
    );
    const tokenClasses = useMemo(
      () =>
        new Map(
          (Object.keys(codeBlockTokenTypes) as CodeBlockTokenType[]).map(
            type => [
              type,
              prefixedClassNames(classPrefix, `code-block-token-${type}`),
            ]
          )
        ),
      [classPrefix]
    );

    // Held rather than disabled, so a button that has focus keeps it.
    const copyHeld = isStreaming || copied === '';
    const copyHeldClass = usePrefixedClassNames({ 'is-disabled': copyHeld });

    const hasTitle = isGiven(title);
    const hasLanguage = showLanguage && !!language;
    const titleId = `${id}-title`;
    const languageId = `${id}-language`;
    const codeId = `${id}-code`;
    const buttonSize =
      size && validCodeBlockSizes.includes(size) ? buttonSizes[size] : 'small';
    const hasActions = isGiven(actions);
    const hasHeader =
      hasTitle || hasLanguage || hasActions || showWrapToggle || showCopyButton;

    const kindOf = (number: number): LineKind =>
      added.has(number)
        ? 'added'
        : removed.has(number)
          ? 'removed'
          : highlighted.has(number)
            ? 'highlighted'
            : undefined;

    return (
      <div
        className={classNames(rootClass, bulmaHelperClasses, className)}
        {...rest}
        aria-busy={isStreaming || rest['aria-busy']}
        ref={ref}
      >
        {hasHeader && (
          <div className={headerClass}>
            {hasTitle && (
              <div className={titleClass} id={titleId}>
                {title}
              </div>
            )}
            {hasLanguage && (
              <span className={languageClass} id={languageId}>
                {language}
              </span>
            )}
            {(hasActions || showWrapToggle || showCopyButton) && (
              <div className={actionsClass}>
                {actions}
                {showWrapToggle && (
                  <ToggleButton
                    size={buttonSize}
                    aria-label={labels?.wrap || 'Wrap lines'}
                    pressed={wrap}
                    onPressedChange={handleWrapChange}
                  >
                    <Icon>
                      <WrapGlyph />
                    </Icon>
                  </ToggleButton>
                )}
                {showCopyButton && (
                  <CopyButton
                    value={copied}
                    showLabel={false}
                    size={buttonSize}
                    className={copyHeldClass || undefined}
                    aria-disabled={copyHeld || undefined}
                    onClick={
                      copyHeld ? event => event.preventDefault() : undefined
                    }
                    labels={{
                      copy: labels?.copy || 'Copy code',
                      copiedStatus: labels?.copiedStatus,
                      failedStatus: labels?.failedStatus,
                    }}
                  />
                )}
              </div>
            )}
          </div>
        )}
        <Pre
          className={bodyClass}
          dir="ltr"
          aria-labelledby={
            stillCode
              ? undefined
              : hasTitle
                ? titleId
                : hasLanguage
                  ? languageId
                  : undefined
          }
          // With neither shown, the language still names it.
          aria-label={
            (!stillCode && !hasTitle && !hasLanguage && language) || undefined
          }
          id={collapsible ? codeId : undefined}
          style={
            maxHeight !== undefined && (collapsed || !collapsible)
              ? { maxHeight }
              : undefined
          }
          tabIndex={stillCode ? -1 : undefined}
          onScroll={collapsed ? handleCollapsedScroll : undefined}
        >
          <code
            ref={codeRef}
            className={codeClass}
            style={
              gutterWidth > 0
                ? ({
                    '--code-block-gutter-width': `${gutterWidth}ch`,
                  } as React.CSSProperties)
                : undefined
            }
          >
            {drawsLines || tokens
              ? lines.map((text, index) => {
                  const kind = kindOf(index + 1);
                  return (
                    <CodeBlockLine
                      key={index}
                      text={text}
                      tokens={tokens ? tokens[index] : null}
                      kind={kind}
                      number={showLineNumbers ? startLine + index : undefined}
                      newline={index < lines.length - 1 || text === ''}
                      className={kind ? lineClasses[kind] : lineClasses.plain}
                      tokenClasses={tokenClasses}
                    />
                  );
                })
              : // A line break at the very end of a <pre> starts no line, so
                // an empty last line gets one of its own, as a drawn line has.
                shown === '' || shown.endsWith('\n')
                ? `${shown}\n`
                : shown}
          </code>
        </Pre>
        {hasToggle && (
          <div className={footerClass}>
            <Button
              ref={toggleRef}
              // A block inside a form must not submit it.
              type="button"
              size={buttonSize}
              aria-expanded={open}
              aria-controls={codeId}
              onClick={handleToggleClick}
              onFocus={() => setToggleFocused(true)}
              onBlur={() => setToggleFocused(false)}
            >
              <span>
                {open
                  ? labels?.showLess || 'Show less'
                  : labels?.showMore || 'Show more'}
              </span>
              <Icon>
                <ChevronGlyph up={open} />
              </Icon>
            </Button>
          </div>
        )}
      </div>
    );
  }
);

CodeBlock.displayName = 'CodeBlock';

export default CodeBlock;

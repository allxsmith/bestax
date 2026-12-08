import React, {
  createContext,
  memo,
  useContext,
  useId,
  useMemo,
  useState,
} from 'react';
import {
  CodeBlock,
  Content,
  Link,
  Span,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
  type BulmaClassesProps,
  type CodeBlockHighlighter,
  type CodeBlockProps,
  type CodeBlockTokenize,
  type validColors,
} from '@allxsmith/bestax-bulma';
import type {
  MdAlign,
  MdBlock,
  MdInline,
  MdListItem,
  MdTableRow,
} from '../internal/markdown/ast';
import { MarkdownStream } from '../internal/markdown/stream';
import { checkUrl, pageAddress } from '../internal/markdown/urls';

/** A heading element, for `topHeadingAs`. */
export type MarkdownHeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

/** What an address is for, as `allowUrl` is told. */
export type MarkdownUrlKind = 'link' | 'image';

/**
 * The strings Markdown adds for assistive technology, each with an English
 * default. A key left out, or set to an empty string, keeps its default.
 */
export interface MarkdownLabels {
  /**
   * Read after a link that opens in a new tab, and visually hidden.
   * @defaultValue '(opens in a new tab)'
   */
  newTab?: string;
  /**
   * Names each table, which scrolls sideways as a region while it's wider
   * than the reply.
   * @defaultValue 'Table'
   */
  table?: string;
  /**
   * The text of a link to an image that has no description, while images
   * are off.
   * @defaultValue 'Image'
   */
  image?: string;
}

/**
 * The CodeBlock props Markdown passes to every code block it renders. Each
 * block holds its own state, so `open`, `onOpenChange`, `wrap` and
 * `onWrapChange` aren't among them: one value can't hold every block's. To
 * hold a block's state yourself, render it through `components.pre`. A
 * block's state stays with its place in the reply, so a Markdown whose
 * `content` is replaced by another reply keeps it for the block now in that
 * place: give that Markdown a new `key` to start its blocks afresh.
 */
export type MarkdownCodeBlockProps = Pick<
  CodeBlockProps,
  | 'showLanguage'
  | 'showLineNumbers'
  | 'showWrapToggle'
  | 'showCopyButton'
  | 'defaultWrap'
  | 'maxHeight'
  | 'isCollapsible'
  | 'defaultOpen'
  | 'size'
  | 'labels'
>;

/** What a component in `components` gets beside its element's own props. */
export interface MarkdownPartProps {
  /**
   * Whether the block it's in is still arriving: the last block of a reply
   * while `isStreaming` is set.
   */
  isPending: boolean;
}

/** A component that renders one kind of element in place of Markdown's own. */
export type MarkdownPart<Props> = React.ComponentType<
  Props & MarkdownPartProps
>;

/**
 * Components that render elements in place of the ones Markdown uses, by the
 * element's name. Each gets the props Markdown would give the element, its
 * `children` included, plus `isPending`.
 */
export interface MarkdownComponents {
  /** A link, with its checked `href`, `rel` and `target`. */
  a?: MarkdownPart<React.ComponentPropsWithoutRef<'a'>>;
  /** A block quote. */
  blockquote?: MarkdownPart<React.ComponentPropsWithoutRef<'blockquote'>>;
  /** Inline code. A code block is `pre`. */
  code?: MarkdownPart<React.ComponentPropsWithoutRef<'code'>>;
  /** Strikethrough text. */
  del?: MarkdownPart<React.ComponentPropsWithoutRef<'del'>>;
  /** Emphasis. */
  em?: MarkdownPart<React.ComponentPropsWithoutRef<'em'>>;
  /** A heading of the top level, after `topHeadingAs` shifts it. */
  h1?: MarkdownPart<React.ComponentPropsWithoutRef<'h1'>>;
  /** A second-level heading. */
  h2?: MarkdownPart<React.ComponentPropsWithoutRef<'h2'>>;
  /** A third-level heading. */
  h3?: MarkdownPart<React.ComponentPropsWithoutRef<'h3'>>;
  /** A fourth-level heading. */
  h4?: MarkdownPart<React.ComponentPropsWithoutRef<'h4'>>;
  /** A fifth-level heading. */
  h5?: MarkdownPart<React.ComponentPropsWithoutRef<'h5'>>;
  /** A sixth-level heading, which deeper ones stay at. */
  h6?: MarkdownPart<React.ComponentPropsWithoutRef<'h6'>>;
  /** A thematic break. */
  hr?: MarkdownPart<React.ComponentPropsWithoutRef<'hr'>>;
  /** An image, while `showImages` is set, with its checked `src`. */
  img?: MarkdownPart<React.ComponentPropsWithoutRef<'img'>>;
  /** A list item. */
  li?: MarkdownPart<React.ComponentPropsWithoutRef<'li'>>;
  /** A numbered list. */
  ol?: MarkdownPart<React.ComponentPropsWithoutRef<'ol'>>;
  /** A paragraph. */
  p?: MarkdownPart<React.ComponentPropsWithoutRef<'p'>>;
  /** A code block, given the props Markdown would give `CodeBlock`. */
  pre?: MarkdownPart<CodeBlockProps>;
  /** Strong emphasis. */
  strong?: MarkdownPart<React.ComponentPropsWithoutRef<'strong'>>;
  /** A table, given its name and its head and body as children. */
  table?: MarkdownPart<React.ComponentPropsWithoutRef<'table'>>;
  /** A body cell. */
  td?: MarkdownPart<React.ComponentPropsWithoutRef<'td'>>;
  /** A header cell. */
  th?: MarkdownPart<React.ComponentPropsWithoutRef<'th'>>;
  /** A bulleted list. */
  ul?: MarkdownPart<React.ComponentPropsWithoutRef<'ul'>>;
}

/**
 * Props for the Markdown component. The helper props and the other
 * attributes land on the root, a `Content`. The native `content` attribute
 * isn't one of them, since `content` here is the markdown.
 */
export interface MarkdownProps
  extends
    Omit<
      React.HTMLAttributes<HTMLDivElement>,
      'color' | 'content' | 'children'
    >,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Additional CSS classes to apply. */
  className?: string | undefined;
  /**
   * The markdown, such as a model's reply so far. It renders as React
   * elements and text, never as HTML: raw HTML in it shows as the text it
   * was written as, except a bare `<br>`, which breaks the line.
   */
  content: string;
  /**
   * Set while `content` is still arriving. Each update that only adds to the
   * end parses again just the last block, and markup that's half-written
   * waits: a link shows its text and no address until its `)` arrives, an
   * image shows nothing until then, and markers that don't mean anything yet
   * are held back. The root says it's busy through `aria-busy`, so a screen
   * reader doesn't read each change. Clear it when the reply ends, which
   * renders the whole of it as written.
   */
  isStreaming?: boolean;
  /**
   * The element a top-level `#` heading renders as, which shifts every level
   * with it: with `'h3'`, `##` is an `h4`. A level past `h6` stays `h6`.
   * Headings get no ids, so a reply can't take one the page uses.
   */
  topHeadingAs?: MarkdownHeadingTag;
  /**
   * Components to render elements with in place of Markdown's own, by the
   * element's name, such as `a` for links or `pre` for code blocks. Each gets
   * the element's props plus `isPending`. Pass an object that stays the same
   * from render to render, defined at module scope or in a `useMemo`, or one
   * whose components do: a new component each render remounts what it
   * renders.
   */
  components?: MarkdownComponents;
  /**
   * The highlighter for code blocks, as CodeBlock's `highlighter` takes it.
   * Left out, it's the `ConfigProvider`'s `codeHighlighter`, and `null`
   * renders code plain. Pass one that stays the same from render to render,
   * or every block renders again on each update.
   */
  highlighter?: CodeBlockHighlighter | CodeBlockTokenize | null | undefined;
  /**
   * Props for every code block, such as `showLineNumbers` or `maxHeight`.
   * With `isCollapsible` as well, each block taller than `maxHeight` is cut
   * off there under a "Show more" button of its own, as CodeBlock's
   * `isCollapsible` describes, and `defaultOpen` starts each one in full. A
   * block still streaming in starts collapsed too, unless `defaultOpen` is
   * set: its code fills the height and the rest arrives out of view below
   * the cut, so the code in view stays put, and focus stays where it is, as
   * the block crosses `maxHeight` and as the reply ends.
   */
  codeBlockProps?: MarkdownCodeBlockProps;
  /**
   * Where links open. A new tab, the default, adds visually hidden text that
   * says so. Every link gets `rel="noopener noreferrer"` either way, so the
   * page it opens can't reach back to the chat or learn its address.
   */
  linkTarget?: '_blank' | '_self';
  /**
   * The schemes a link may use, such as `['https', 'mailto', 'tel']`.
   * `javascript`, `vbscript`, `data`, `file` and `blob` are refused whatever
   * this says, and an image takes `https` only.
   * @defaultValue ['http', 'https', 'mailto']
   */
  allowedProtocols?: string[] | undefined;
  /**
   * Decides whether an address may be a link's `href` or an image's `src`,
   * after the scheme checks pass, given the URL the element will use. It can
   * only narrow them, except that a relative address is dropped unless it
   * returns `true`: a reply shouldn't link into the app's own pages unasked.
   * Only an address rooted at the site (`/docs`), or only a fragment
   * (`#top`), can be admitted. A path relative to the page (`docs/x`,
   * `../x`) is refused, and so is a query on its own (`?page=2`), which the
   * browser resolves against whatever page it's on when the link is
   * followed, as is one that resolves to another site, such as `//host`,
   * before it's asked. A relative address reaches it resolved against the
   * page's base URL: the document's `baseURI`, which a `<base>` element
   * moves. To admit only your own site's addresses, check the `origin` as
   * well as the `pathname`, since an absolute address elsewhere can have the
   * same path. On the server, which has no base URL, a relative address
   * resolves against a placeholder origin, so there a check that can't know
   * the page's should refuse relative addresses, or the app renders the
   * reply on the client. Otherwise, with `showImages`, a root-relative image
   * on an `http` page can be in the server's HTML and load over `http`
   * before hydration takes it out. A check that runs on both must still
   * check an absolute address's `origin`, since an image in the server's
   * HTML loads before the page hydrates. A refused address renders the
   * link's text, or the image's description, as plain text. Pass one that
   * stays the same from render to render.
   */
  allowUrl?: ((url: URL, kind: MarkdownUrlKind) => boolean) | undefined;
  /**
   * Loads images. Off, an image is a link to it with its description as the
   * text, since an image loads with no click and its address can carry what
   * a reply was tricked into leaking. On, only `https` images load, with no
   * referrer, after `allowUrl` passes them. A relative one is `https` only
   * when the page's base URL is.
   */
  showImages?: boolean;
  /**
   * Draws a caret after the text while `isStreaming` is set. It doesn't
   * blink, and screen readers don't see it.
   */
  showCaret?: boolean;
  /** Text size, as `Content` takes it. */
  size?: 'small' | 'medium' | 'large' | undefined;
  /** Translations for the text Markdown adds for assistive technology. */
  labels?: MarkdownLabels;
  /** Text color helper. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Background color helper. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
}

const DEFAULT_PROTOCOLS = ['http', 'https', 'mailto'];
const BARE_BR = /^<br[ \t]*\/?>$/i;

const HEADING_TAGS: MarkdownHeadingTag[] = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];

const ALIGNMENTS = {
  left: 'left',
  center: 'centered',
  right: 'right',
} as const;

// A caret drawn with inline styles, so it needs no stylesheet, in the text's
// own color. It's a box, not a character, so a copy of the reply leaves it.
const CARET_STYLE: React.CSSProperties = {
  display: 'inline-block',
  width: '0.5em',
  height: '1em',
  verticalAlign: 'text-bottom',
  backgroundColor: 'currentColor',
};

// A task item's checkbox stands in for its bullet.
const TASK_STYLE: React.CSSProperties = { listStyleType: 'none' };

interface RenderContext {
  components: MarkdownComponents | undefined;
  headingOffset: number;
  linkTarget: '_blank' | '_self';
  checkUrl: (url: string, kind: MarkdownUrlKind) => string | null;
  showImages: boolean;
  newTab: string;
  table: string;
  image: string;
  codeBlockProps: MarkdownCodeBlockProps | undefined;
  /** Spread on each CodeBlock: the highlighter, when one was passed. */
  highlighter: Pick<CodeBlockProps, 'highlighter'>;
}

const MarkdownContext = createContext<RenderContext | null>(null);

const useRender = () => useContext(MarkdownContext)!;

/** Renders an element, or the caller's component for it. */
function part<Key extends keyof MarkdownComponents>(
  ctx: RenderContext,
  key: Key,
  props: Record<string, unknown>,
  pending: boolean,
  fallback: React.ElementType = key
): React.ReactElement {
  const Override = ctx.components?.[key] as
    React.ComponentType<Record<string, unknown>> | undefined;
  if (Override) return <Override {...props} isPending={pending} />;
  const Element = fallback;
  return <Element {...props} />;
}

/**
 * The value it was last time while it's shallowly the same, so an object or
 * array written inline doesn't change on every render. One level of nested
 * plain objects is compared too, for `codeBlockProps.labels`.
 */
function useSteady<T>(value: T): T {
  const [kept, setKept] = useState(value);
  if (!sameShallow(kept, value, 1)) {
    setKept(value);
    return value;
  }
  return kept;
}

function sameShallow(a: unknown, b: unknown, depth: number): boolean {
  if (Object.is(a, b)) return true;
  if (
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    a === null ||
    b === null ||
    Array.isArray(a) !== Array.isArray(b)
  ) {
    return false;
  }
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every(key => {
    const x = (a as Record<string, unknown>)[key];
    const y = (b as Record<string, unknown>)[key];
    return depth > 0 ? sameShallow(x, y, depth - 1) : Object.is(x, y);
  });
}

function renderInlines(
  nodes: MdInline[],
  ctx: RenderContext,
  pending: boolean,
  insideLink = false
): React.ReactNode[] {
  return nodes.map((node, index) => {
    switch (node.type) {
      case 'text':
        return <React.Fragment key={index}>{node.value}</React.Fragment>;
      case 'softbreak':
        return <React.Fragment key={index}>{'\n'}</React.Fragment>;
      case 'hardbreak':
        return <br key={index} />;
      case 'code':
        return (
          <React.Fragment key={index}>
            {part(ctx, 'code', { children: node.value }, pending)}
          </React.Fragment>
        );
      case 'html':
        return BARE_BR.test(node.value) ? (
          <br key={index} />
        ) : (
          <React.Fragment key={index}>{node.value}</React.Fragment>
        );
      case 'emphasis':
      case 'strong':
      case 'delete': {
        const key =
          node.type === 'emphasis'
            ? 'em'
            : node.type === 'strong'
              ? 'strong'
              : 'del';
        return (
          <React.Fragment key={index}>
            {part(
              ctx,
              key,
              {
                children: renderInlines(
                  node.children,
                  ctx,
                  pending,
                  insideLink
                ),
              },
              pending
            )}
          </React.Fragment>
        );
      }
      case 'link': {
        const children = renderInlines(node.children, ctx, pending, true);
        const href = insideLink ? null : ctx.checkUrl(node.url, 'link');
        return (
          <React.Fragment key={index}>
            {href ? link(ctx, href, node.title, children, pending) : children}
          </React.Fragment>
        );
      }
      default: {
        // An image.
        if (ctx.showImages) {
          const src = ctx.checkUrl(node.url, 'image');
          return (
            <React.Fragment key={index}>
              {src
                ? part(
                    ctx,
                    'img',
                    {
                      src,
                      alt: node.alt,
                      title: node.title ?? undefined,
                      referrerPolicy: 'no-referrer',
                    },
                    pending
                  )
                : node.alt}
            </React.Fragment>
          );
        }
        const text = node.alt || ctx.image;
        const href = insideLink ? null : ctx.checkUrl(node.url, 'link');
        return (
          <React.Fragment key={index}>
            {href ? link(ctx, href, node.title, [text], pending) : text}
          </React.Fragment>
        );
      }
    }
  });
}

function link(
  ctx: RenderContext,
  href: string,
  title: string | null,
  children: React.ReactNode[],
  pending: boolean
): React.ReactElement {
  const newTab = ctx.linkTarget === '_blank';
  const props = {
    href,
    title: title ?? undefined,
    target: ctx.linkTarget,
    rel: 'noopener noreferrer',
    children: (
      <>
        {children}
        {newTab && <Span visibility="sr-only"> {ctx.newTab}</Span>}
      </>
    ),
  };
  if (ctx.components?.a) return part(ctx, 'a', props, pending);
  // Underlined, as Link asks of a link in running text, so it's told apart
  // from the words around it by more than its color (WCAG 1.4.1).
  return <Link {...props} textTransform="underlined" />;
}

interface BlocksProps {
  blocks: MdBlock[];
  /** Set inside a tight list, whose paragraphs render without `<p>`. */
  tight?: boolean;
  /** Draws the caret after the last block's text. */
  caret?: boolean;
}

/** A run of blocks, each rendered on its own so a finished one keeps its elements. */
function Blocks({ blocks, tight = false, caret = false }: BlocksProps) {
  return (
    <>
      {blocks.map((block, index) => (
        <Block
          key={index}
          block={block}
          tight={tight}
          caret={caret && index === blocks.length - 1}
        />
      ))}
    </>
  );
}

const Caret = () => <span aria-hidden="true" style={CARET_STYLE} />;

const Block = memo(function Block({
  block,
  tight,
  caret,
}: {
  block: MdBlock;
  tight: boolean;
  caret: boolean;
}) {
  const ctx = useRender();
  const pending = block.pending;
  switch (block.type) {
    case 'paragraph': {
      const children = (
        <>
          {renderInlines(block.children, ctx, pending)}
          {caret && <Caret />}
        </>
      );
      return tight ? children : part(ctx, 'p', { children }, pending);
    }
    case 'heading': {
      const tag =
        HEADING_TAGS[Math.min(5, block.level - 1 + ctx.headingOffset)]!;
      return part(
        ctx,
        tag,
        {
          children: (
            <>
              {renderInlines(block.children, ctx, pending)}
              {caret && <Caret />}
            </>
          ),
        },
        pending
      );
    }
    case 'thematicBreak':
      return (
        <>
          {part(ctx, 'hr', {}, pending)}
          {caret && <Caret />}
        </>
      );
    case 'code': {
      const props: CodeBlockProps = {
        ...ctx.codeBlockProps,
        ...ctx.highlighter,
        code: block.value,
        language: block.language || undefined,
        isStreaming: block.open,
      };
      return (
        <>
          {part(
            ctx,
            'pre',
            props as unknown as Record<string, unknown>,
            pending,
            CodeBlock
          )}
          {caret && <Caret />}
        </>
      );
    }
    case 'html': {
      const lines = block.value.split('\n');
      if (lines.every(line => BARE_BR.test(line.trim()))) {
        return (
          <>
            {lines.map((_, index) => (
              <br key={index} />
            ))}
          </>
        );
      }
      return part(
        ctx,
        'p',
        {
          children: (
            <>
              {lines.map((line, index) => (
                <React.Fragment key={index}>
                  {index > 0 && <br />}
                  {line}
                </React.Fragment>
              ))}
              {caret && <Caret />}
            </>
          ),
        },
        pending
      );
    }
    case 'blockquote':
      return part(
        ctx,
        'blockquote',
        { children: <Blocks blocks={block.children} caret={caret} /> },
        pending
      );
    case 'list':
      return part(
        ctx,
        block.ordered ? 'ol' : 'ul',
        {
          start: block.ordered && block.start !== 1 ? block.start : undefined,
          children: block.children.map((item, index) => (
            <Item
              key={index}
              item={item}
              tight={block.tight}
              caret={caret && index === block.children.length - 1}
            />
          )),
        },
        pending
      );
    default:
      // A table.
      return (
        <>
          <TableBlock block={block} />
          {caret && <Caret />}
        </>
      );
  }
});

const Item = memo(function Item({
  item,
  tight,
  caret,
}: {
  item: MdListItem;
  tight: boolean;
  caret: boolean;
}) {
  const ctx = useRender();
  const id = useId();
  const pending = item.pending;
  const [first, ...rest] = item.children;
  if (item.checked === null || first?.type !== 'paragraph') {
    return part(
      ctx,
      'li',
      {
        children: <Blocks blocks={item.children} tight={tight} caret={caret} />,
      },
      pending
    );
  }
  // A task: a checkbox that shows the state and is named by the item's text.
  const box = (
    <input
      type="checkbox"
      checked={item.checked}
      disabled
      readOnly
      aria-labelledby={id}
    />
  );
  const label = (
    <span id={id}>
      {renderInlines(first.children, ctx, first.pending)}
      {caret && rest.length === 0 && <Caret />}
    </span>
  );
  return part(
    ctx,
    'li',
    {
      style: TASK_STYLE,
      children: (
        <>
          {tight ? (
            <>
              {box} {label}
            </>
          ) : (
            part(
              ctx,
              'p',
              {
                children: (
                  <>
                    {box} {label}
                  </>
                ),
              },
              first.pending
            )
          )}
          <Blocks blocks={rest} tight={tight} caret={caret} />
        </>
      ),
    },
    pending
  );
});

const Row = memo(function Row({
  row,
  align,
  pending,
}: {
  row: MdTableRow;
  align: MdAlign[];
  pending: boolean;
}) {
  const ctx = useRender();
  return (
    <Tr>
      {row.cells.map((cell, index) =>
        cellOf(ctx, 'td', Td, cell, align[index] ?? null, index, pending)
      )}
    </Tr>
  );
});

function cellOf(
  ctx: RenderContext,
  key: 'th' | 'td',
  Cell: React.ElementType,
  cell: MdInline[],
  align: MdAlign,
  index: number,
  pending: boolean
): React.ReactElement {
  const props: Record<string, unknown> = {
    children: renderInlines(cell, ctx, pending),
  };
  if (key === 'th') props.scope = 'col';
  if (align) {
    if (ctx.components?.[key]) props.style = { textAlign: align };
    else props.isAligned = ALIGNMENTS[align];
  }
  return (
    <React.Fragment key={index}>
      {part(ctx, key, props, pending, Cell)}
    </React.Fragment>
  );
}

function TableBlock({ block }: { block: Extract<MdBlock, { type: 'table' }> }) {
  const ctx = useRender();
  const pending = block.pending;
  const children = (
    <>
      <Thead>
        <Tr>
          {block.head.map((cell, index) =>
            cellOf(
              ctx,
              'th',
              Th,
              cell,
              block.align[index] ?? null,
              index,
              pending
            )
          )}
        </Tr>
      </Thead>
      {block.rows.length > 0 && (
        <Tbody>
          {block.rows.map((row, index) => (
            <Row key={index} row={row} align={block.align} pending={pending} />
          ))}
        </Tbody>
      )}
    </>
  );
  if (ctx.components?.table) {
    return part(ctx, 'table', { 'aria-label': ctx.table, children }, pending);
  }
  return (
    <Table isResponsive aria-label={ctx.table}>
      {children}
    </Table>
  );
}

/**
 * The `Markdown` component renders markdown, such as a model's reply, as it streams in.
 *
 * It renders CommonMark with GitHub's tables, strikethrough, task lists and
 * bare-URL links, as React elements inside Bulma's `Content`, with code
 * blocks in bestax-bulma's `CodeBlock` and tables in its `Table`. The parser
 * is its own, written for streaming: while `isStreaming` is set, each update
 * parses again only the block that's still arriving, so a long reply costs
 * about as much per chunk as its last block, and half-written markup waits
 * rather than flashing, as `isStreaming` describes.
 *
 * Whatever a reply says is treated as untrusted. Raw HTML shows as text, a
 * link's address must use an allowed scheme once the browser's URL parser
 * has read it, relative links and images are off unless you allow them, and
 * headings get no ids.
 *
 * @function
 * @param {MarkdownProps} props - Props for the Markdown component.
 * @returns {JSX.Element} The rendered markdown.
 *
 * @example
 * <Markdown content={reply} isStreaming={status === 'streaming'} />
 *
 * @example
 * // At module scope, so each render passes the same function.
 * const ownSite = (url: URL) =>
 *   url.hostname === 'example.com' || url.hostname.endsWith('.example.com');
 *
 * <Markdown
 *   content={reply}
 *   topHeadingAs="h3"
 *   codeBlockProps={{ showLineNumbers: true }}
 *   allowUrl={ownSite}
 * />
 */
export function Markdown({
  content,
  isStreaming = false,
  topHeadingAs = 'h2',
  components,
  highlighter,
  codeBlockProps,
  linkTarget = '_blank',
  allowedProtocols,
  allowUrl,
  showImages = false,
  showCaret = false,
  size,
  labels,
  className,
  textColor,
  bgColor,
  ...rest
}: MarkdownProps) {
  const [stream] = useState(() => new MarkdownStream());
  const blocks = useMemo(
    () => stream.update(content, isStreaming),
    [stream, content, isStreaming]
  );

  const steadyComponents = useSteady(components);
  const steadyCodeBlockProps = useSteady(codeBlockProps);
  const steadyLabels = useSteady(labels);
  const protocols = useSteady(allowedProtocols ?? DEFAULT_PROTOCOLS);
  const hasHighlighter = highlighter !== undefined;

  const ctx = useMemo<RenderContext>(() => {
    const allowed = new Set(
      protocols.map(scheme => scheme.toLowerCase().replace(/:$/, ''))
    );
    return {
      components: steadyComponents,
      headingOffset:
        HEADING_TAGS.indexOf(topHeadingAs) >= 0
          ? HEADING_TAGS.indexOf(topHeadingAs)
          : 1,
      linkTarget,
      checkUrl: (url, kind) =>
        checkUrl(url, kind, { allowed, allowUrl, page: pageAddress() }),
      showImages,
      newTab: steadyLabels?.newTab || '(opens in a new tab)',
      table: steadyLabels?.table || 'Table',
      image: steadyLabels?.image || 'Image',
      codeBlockProps: steadyCodeBlockProps,
      highlighter: hasHighlighter ? { highlighter } : {},
    };
  }, [
    steadyComponents,
    topHeadingAs,
    linkTarget,
    protocols,
    allowUrl,
    showImages,
    steadyLabels,
    steadyCodeBlockProps,
    hasHighlighter,
    highlighter,
  ]);

  return (
    <Content
      {...rest}
      className={className}
      textColor={textColor}
      bgColor={bgColor}
      size={size}
      aria-busy={isStreaming || rest['aria-busy']}
    >
      <MarkdownContext.Provider value={ctx}>
        <Blocks blocks={blocks} caret={showCaret && isStreaming} />
        {showCaret && isStreaming && blocks.length === 0 && <Caret />}
      </MarkdownContext.Provider>
    </Content>
  );
}

Markdown.displayName = 'Markdown';

export default Markdown;

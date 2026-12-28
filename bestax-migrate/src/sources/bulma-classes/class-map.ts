/**
 * The bulma-classes table: for a Bulma class on a plain JSX element, which
 * bestax component renders that element, and which prop renders each of its
 * other classes.
 *
 * Every conversion this table allows must render exactly the HTML the raw
 * element rendered. That is a claim about bestax, and the render tests hold
 * it: each root, modifier and helper here is rendered through the built
 * library and compared with the raw markup it replaces. The exceptions are
 * on purpose. Font Awesome's own `<i aria-hidden="true">` alone in a `.icon`
 * that carries nothing assistive tech reads converts to `Icon`, which writes
 * the attribute on the `.icon` instead, since the glyph is hidden either way;
 * a `.icon` around a bare glyph in a link or button its own label names
 * converts too, and `Icon` writes the attribute it doesn't carry, since that
 * label is what assistive tech reads for the control; and Font Awesome 6's
 * long name for a style (`fa-brands`) is written as the skill's `variant`,
 * which `Icon` renders as the short one (`fab`), the same style (see
 * `readsGlyph`). And a Bulma 0.9 helper v1 removed, which styles nothing
 * under v1, converts as the v1 helper that does its job (see
 * `REPLACED_IN_V1`).
 *
 * Data only: `scripts/gen-mcp-index.mjs` imports it directly for the MCP
 * server's `lookup_bulma_classes`, so nothing Node cannot strip (no enums, no
 * namespaces, type imports only), and a change to it wants `pnpm gen:mcp`.
 */

export interface PropWrite {
  readonly prop: string;
  /** Omitted for a bare boolean prop. */
  readonly value?: string;
  /** The prop is typed as a number, so the value is written as one. */
  readonly numeric?: boolean;
}

export type TagSet =
  { readonly on: readonly string[] } | { readonly except: readonly string[] };

export function inTagSet(set: TagSet, tag: string): boolean {
  return 'on' in set ? set.on.includes(tag) : !set.except.includes(tag);
}

export interface Modifier {
  readonly writes: readonly PropWrite[];
  /** The raw tags the writes are exact on (Title's size picks its heading). */
  readonly tagIn?: readonly string[];
  /**
   * The prop renders the class for `true` alone, not for any truthy value
   * (`Field`'s `grouped`), so a condition a joiner adds it under can't be
   * handed to the prop as it is.
   */
  readonly onlyTrue?: boolean;
  /**
   * The prop renders this attribute too, unless the element sets its own
   * (`Pagination.Link`'s `active` and `aria-current`), so the class converts
   * only beside one written out, and stays a class otherwise. On a child the
   * target renders itself (`Menu.Item`'s `<a>`), there is no class to keep,
   * so the element stays markup instead.
   */
  readonly needsAttr?: { readonly name: string; readonly value: string };
  /**
   * Attributes the prop writes over any value the element sets (`Button`'s
   * `isLoading` writes `aria-busy="true"` and `aria-disabled="true"` while it
   * loads), so the class converts only where the element sets none of them,
   * and stays a class otherwise, which renders the element as written. Read
   * on an element's own modifiers; an absorbed child's don't take it.
   */
  readonly overridesAttrs?: readonly string[];
  /**
   * Off the tags in `tagIn`, where the class stays a class, the prop that
   * sizes the element the same without picking its tag (`textSize`, whose
   * `is-size-4` Bulma sizes as it does `Title`'s `is-4`). The MCP lookup reads
   * it, and the truth e2e holds it to Bulma's stylesheet; the codemod writes
   * it nowhere, since its class differs, and names it in a TODO instead.
   */
  readonly offTag?: PropWrite;
  /**
   * Another of the root's modifiers whose prop this one writes another value
   * of, and that value renders that modifier's class too (`Field`'s
   * `hasAddons="centered"` renders `has-addons` beside `has-addons-centered`).
   * The class converts only beside that one, the two as the one value, and
   * stays a class on its own. Beside it, `tagIn` and `needsAttr` hold as they
   * do for any modifier.
   */
  readonly beside?: string;
  /**
   * The tag the target renders with this class's prop and no `as`, in place
   * of the root's `tag` (`Image` puts a ratio on a <figure>), so the element
   * converts with `as` only on another tag. The planner's tag check, which
   * comes before every refusal, reads it, and the render truth test holds it
   * to one of the tags it renders the root on. Only one such class converts
   * on an element; a second stays a class, the way a second class for a prop
   * already written does.
   */
  readonly rendersTag?: string;
}

/**
 * - `mapped`: converts to `target`.
 * - `todo`: bestax has a component, but the markup does not map element by
 *   element yet; the family's outermost class gets a TODO.
 * - `plain`: valid Bulma, left alone with no TODO.
 * - `fold`: a wrapper the `target` renders itself from a prop, so the element
 *   folds into the one `target` inside it (`.table-container` into
 *   `Table isResponsive`).
 */
export type RootStatus = 'mapped' | 'todo' | 'plain' | 'fold';

/**
 * An element whose only child the target renders itself (the `<select>`
 * inside `.select`), so the two convert together: the target is written
 * where the child was, and the element goes.
 */
export interface Absorbs {
  /** The child's tag. */
  readonly tag: string;
  /**
   * Where the target puts the attributes it is given. On the child
   * (`SelectBase`): the child's become the target's, and the element may
   * carry none but a `key`. On the element (`Breadcrumb`): the element's
   * stay, and the child may carry none. Split (`Menu.Item`): the ones in
   * `elementProps` go on the element and the rest on the child, so each may
   * carry only its own share.
   */
  readonly attributesOn: 'child' | 'element' | 'split';
  /**
   * With the attributes split: the ones the target puts on the element. The
   * element's `key` stays with the component in its place.
   */
  readonly elementProps?: readonly string[];
  /**
   * An element the target renders after the child, from among its children
   * (`Menu.Item`'s nested list, a `Menu.List`). The element converts beside
   * one of these after the child, bare, and nothing else: it becomes
   * `target` and moves in after the child's children. That target renders no
   * class of its own only inside another one, so the element converts with
   * it only inside one too.
   */
  readonly after?: { readonly tag: string; readonly target: string };
  /**
   * With the attributes on the element: the child's that the target takes as
   * props of its own and writes back on the child (`Image`'s `src` and `alt`).
   * Any other child attribute refuses.
   */
  readonly childProps?: readonly string[];
  /**
   * When the child can't be absorbed, the target renders the element's
   * children as given, in place of the one it renders itself (`Image`'s
   * `<img>`), so the element converts around them instead. One with no
   * children still refuses.
   */
  readonly elseWraps?: boolean;
  /** The child's classes, as the target's props; any other class refuses. */
  readonly modifiers?: Readonly<Record<string, Modifier>>;
  /**
   * A bare child attribute that one of the element's modifiers writes as a
   * prop (`multiple`, beside `is-multiple`). Each converts only beside the
   * other, and the attribute goes, since the prop renders it.
   */
  readonly pairs?: Readonly<Record<string, string>>;
  /**
   * A child attribute the target reads under another name, only beside a
   * paired attribute (`size` as `multipleSize`, beside `multiple`).
   */
  readonly renames?: Readonly<
    Record<string, { readonly to: string; readonly beside: string }>
  >;
  /**
   * The bestax component that takes a `<label>` beside the child as its own
   * `label` (`Select`, which renders a `Field` and a `Control` around the
   * target, and so takes one only outside a `Field` or `Control`), for the
   * TODO on an element holding one: the target renders no label, so the
   * element stays markup.
   */
  readonly label?: string;
}

/** How a target that renders a glyph from props reads one (`Icon`). */
export interface ReadsGlyph {
  /**
   * The attributes the element may carry and still take Font Awesome's
   * `aria-hidden` up off its `<i>`, or take the one the target writes on an
   * icon in a link or button its own label names: ones the target renders
   * as given that assistive tech doesn't read, a name ending in `*` standing
   * for every attribute it starts. Read by name, whatever the value, since
   * an expression may render as anything. Anything else (a name, a
   * description, a `title`, a `role`, a `tabIndex`, a handler) keeps the
   * element as it is: the attribute would hide what it exposes, and `Icon`
   * writes no `aria-hidden` beside a `role` or `tabIndex` at all.
   */
  readonly hiddenMovesBeside: readonly string[];
}

export interface RootEntry {
  readonly status: RootStatus;
  /**
   * bestax JSX name, dotted for a part (`Hero.Body`). On a `todo` family, the
   * component a person converts the family to by hand.
   */
  readonly target?: string;
  /** The tag the target renders with no `as`. */
  readonly tag?: string;
  /** Tags `as` can reach: a list, any tag, or none (fixed). */
  readonly as?: readonly string[] | 'any';
  /** Title and SubTitle render `h{size}` whatever `as` says, unless `as="p"`. */
  readonly sizeDrivesTag?: boolean;
  readonly modifiers?: Readonly<Record<string, Modifier>>;
  /** The prop that renders `has-text-{color}` here, or null when none does. */
  readonly textColor?: 'textColor' | 'color' | null;
  /** The prop that renders `has-background-{color}` here, or null when none does. */
  readonly bgColor?: 'bgColor' | 'backgroundColor' | null;
  /** Attributes the target renders when the element does not set them. */
  readonly defaults?: Readonly<Record<string, string>>;
  /**
   * What the target renders in place of `defaults` once the element names
   * itself through one of `by`, set to anything but an empty string (`Icon`
   * makes a named icon an image and hides any other, and a pagination link
   * with an `href` is a link, and a button without one). A name given as an
   * expression may render as none, so the element then sets both. `what`
   * says what one of `by` gives the element, in the TODO for that case:
   * `a name` unless it says otherwise. With `emptyCounts`, an empty value
   * gives it too: `href=""` is still a link.
   */
  readonly namedDefaults?: {
    readonly by: readonly string[];
    readonly defaults: Readonly<Record<string, string>>;
    readonly what?: string;
    readonly emptyCounts?: boolean;
  };
  /**
   * Attributes that stop the target rendering `defaults` when the element sets
   * one to a value written out (`Icon` hides an unnamed icon only when it has
   * no `role` or `tabIndex` of its own). An expression may render as nothing,
   * so it stops nothing.
   */
  readonly defaultsUnless?: readonly string[];
  /**
   * An attribute the target always writes on the tags in `on`: `fallback`
   * when the element sets none, or sets it to anything but one of `keeps`
   * (`Card.FooterItem`'s `type` on its <button>). The element converts there
   * only with one of `keeps` written out.
   */
  readonly writesAttr?: Readonly<
    Record<
      string,
      {
        readonly on: readonly string[];
        readonly fallback: string;
        readonly keeps: readonly string[];
        /**
         * `fallback` is the tag's own implicit role (`Menu.List`'s
         * `role="list"` on its <ul>), so an element that sets none is the
         * same list and converts as well; only another value refuses.
         */
        readonly implicit?: boolean;
      }
    >
  >;
  /**
   * Attributes the element may carry that the target's props type rejects.
   * One that is also a default converts at exactly its default value (the
   * target renders it anyway, so it is dropped); otherwise it refuses.
   */
  readonly untypedAttrs?: readonly string[];
  /** The target's props type requires children. */
  readonly requiresChildren?: boolean;
  /**
   * The target picks its render by whether it has children, so the element
   * converts only around HTML elements written out: an expression could come
   * out empty (`Icon` renders from `name` when `children` is `undefined`).
   */
  readonly needsElementChildren?: boolean;
  /**
   * The target renders its children inside an element of its own (`Card`
   * inside `.card-content`) unless one of them is one of these parts, so the
   * element converts only beside a direct child that converts to one.
   * `whenEmpty`: it renders that element with no children too.
   */
  readonly wrapsChildren?: {
    readonly in: string;
    readonly unless: readonly string[];
    readonly whenEmpty?: boolean;
    /** Only when the element carries this class (`Field` with `is-horizontal`). */
    readonly when?: string;
  };
  /**
   * The target provides context the bestax components inside it read (`what`
   * it does, for the TODO), so an element around one already in the file
   * stays markup: that component would render differently. `readBy` names
   * them when not every bestax component does.
   */
  readonly providesContext?: {
    readonly what: string;
    readonly readBy?: readonly string[];
  };
  /**
   * The target renders its root class only when no other of itself is around
   * it (`Menu.List` drops `.menu-list` when nested), so the element converts
   * only with no element around it in the file carrying that class, and no
   * such component.
   */
  readonly topLevelOnly?: boolean;
  /**
   * bestax components already in the file whose own render changes once the
   * target is among their children (`Modal` switches branch when one of its
   * parts is), so the element stays markup inside one.
   */
  readonly changesParent?: readonly string[];
  /**
   * Inside one of these bestax components already in the file, the target
   * takes a generated `id` when the element has none of its own.
   */
  readonly adoptsIdFrom?: readonly string[];
  /**
   * For a `fold` root: the props that render it on the target inside. Its
   * modifiers add their props beside these.
   */
  readonly folds?: readonly PropWrite[];
  /**
   * For a `fold` root: the attributes of the target inside that name what the
   * fold renders (a responsive `Table` names its container after the table's
   * `aria-label` or `aria-labelledby` while it overflows). A fold onto one
   * with none of them, and no spread, gets a `name:` TODO asking for one,
   * whose words describe that container, the only fold that sets this.
   */
  readonly namedFrom?: readonly string[];
  /** The target renders the element's only child itself. */
  readonly absorbs?: Absorbs;
  /**
   * The target renders a bare `<tag>` around the element too
   * (`Pagination.Link`'s `<li>`), so the element converts only as the only
   * child of a bare one, which it takes the place of.
   */
  readonly parent?: { readonly tag: string };
  /**
   * The target renders this text as its content, whatever it's given
   * (`Pagination.Ellipsis`' `…`), so the element converts only holding
   * exactly it, and closes itself.
   */
  readonly rendersText?: string;
  /**
   * The bestax-bulma release from which the target keeps its own class beside
   * a `className` it's given (`5.78.4`). An older one writes the `className`
   * in place of its class, so with another class the element converts only
   * where the run shows the project gets this release or later
   * (`ElementFacts.bestaxFloor`).
   */
  readonly classNameSince?: string;
  /** Props the target needs to render this class at all (`variant="lines"`). */
  readonly writes?: readonly PropWrite[];
  /**
   * The target renders the element's children itself, `prop` of them, each
   * a bare, empty `<tag>`. The element converts only when its children are
   * just that, and they go (`.skeleton-lines`' `<div>`s, as `lines`).
   */
  readonly countsChildren?: { readonly tag: string; readonly prop: string };
  /**
   * The target builds its children from props (`IconText`): each `.icon`
   * inside becomes one icon's props, its glyph's classes read as `library`
   * and `name`, and a bare `<span>` of text right after it becomes that
   * icon's text. The element converts only when its children are just that,
   * and each `.icon` converts on its own; they go.
   */
  readonly buildsIcons?: boolean;
  /**
   * The target renders a glyph from props in place of its children (`Icon`,
   * from `library` and `name`): when the element's only child is one bare,
   * empty `<i>` whose classes `glyph.ts` reads, its classes become those
   * props, the `<i>` goes and the element closes itself. Around anything
   * else, the target renders its children as given. An `<i>` that carries
   * the `aria-hidden` the target writes, as Font Awesome's own markup does,
   * reads too when the element carries nothing assistive tech reads: the
   * attribute moves up onto it, a difference in markup a conversion makes
   * on purpose. So does a bare `<i>` in an element that carries no
   * `aria-hidden` and nothing else assistive tech reads, in a link or button
   * its own label names: the target writes the attribute there.
   */
  readonly readsGlyph?: ReadsGlyph;
  /**
   * The target renders the whole `.file` tree from props (`File`): its
   * `<input>`, button text, icons and file name. The element converts only
   * when its tree is exactly that one, and only inside a `Field`, since
   * outside one the target renders a `.field` of its own around it.
   */
  readonly buildsFile?: boolean;
  /** The target takes no helper props, so every helper class stays a class. */
  readonly noHelpers?: boolean;
  /**
   * Helper props the target does not take as helpers, each with why, so their
   * classes stay classes: its props type leaves the helper out, or a prop of
   * its own by that name renders something else (`Columns`' `gap` is its
   * gutter). The reason is for the MCP lookup.
   */
  readonly helpersLeftOut?: Readonly<Record<string, string>>;
  /**
   * Attributes the target types as numbers, among the ones it is given (the
   * child's, when it `absorbs` the child and puts them there), beside
   * `NUMBER_ATTRS`, which every target types that way. A numeric string
   * (`value="40"`) becomes a number, which renders the same; any other
   * string refuses.
   */
  readonly numberAttrs?: readonly string[];
  /** Attributes the target drops: on these tags, or on all tags except these. */
  readonly dropsAttr?: Readonly<Record<string, TagSet>>;
  /**
   * The target's props a raw attribute of the same name would be read as,
   * and the ones that reach the DOM unchanged. Together they are every prop
   * the target declares; a test holds that.
   */
  readonly ownProps?: readonly string[];
  readonly passThrough?: readonly string[];
  /** For `todo` roots: a part, whose family root carries the TODO. */
  readonly part?: boolean;
  /** Why a `todo` or `plain` root is what it is; `todo` messages quote it. */
  readonly why?: string;
  /**
   * Modifiers left out of `modifiers` on purpose, because the prop that
   * renders the class renders more than the class. They stay in `className`;
   * the reason is for the MCP lookup, which would otherwise say bestax has
   * no prop for them.
   */
  readonly omits?: Readonly<Record<string, string>>;
  /**
   * How to keep this class on an element another root converts, where
   * wrapping or nesting its component is not always the answer: `.container`
   * there is often only centering the element, which `mx="auto"` does. For
   * that element's TODO and the MCP lookup, which otherwise say to wrap or
   * nest it.
   */
  readonly onAnother?: string;
  /**
   * Bulma styles this root's modifiers, and the classes it omits, only on
   * the element that carries the root itself (`.image.is-64x64`), so on an
   * element without it they do nothing, and the planner flags them.
   */
  readonly modifiersNeedRoot?: boolean;
}

/**
 * Whether a root's target renders this tag: the one it renders by itself (or
 * `renders`, the one the element's classes pick: a heading's size, an
 * `Image` ratio's <figure>), or one its `as` takes. A root that doesn't loses
 * to one that does on the same element.
 */
export function reachesTag(
  entry: RootEntry,
  tag: string,
  renders: string = entry.tag!
): boolean {
  if (tag === renders || entry.as === 'any') return true;
  return entry.as?.includes(tag) ?? false;
}

/**
 * How well a root fits an element's tag, for picking one of two: 2 when its
 * target renders the tag with no `as` (`Hero`'s <section>, or `renders`, the
 * tag the element's classes pick: an `Image` ratio's <figure>), 1 when it
 * reaches it only through `as` (`Container`'s <section>), 0 when it can't
 * render it. The higher wins, so `<section className="hero container">` is a
 * `Hero`, and `<div className="media-left image is-1by1">` no `Image`, which
 * that ratio puts on a <figure>.
 */
export function tagFit(
  entry: RootEntry,
  tag: string,
  renders: string = entry.tag!
): number {
  if (tag === renders) return 2;
  return reachesTag(entry, tag, renders) ? 1 : 0;
}

// ---- Value vocabularies (held to @allxsmith/bestax-bulma/constants) --------

export const COLORS = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
  'black',
  'black-bis',
  'black-ter',
  'grey-darker',
  'grey-dark',
  'grey',
  'grey-light',
  'grey-lighter',
  'white',
  'white-bis',
  'white-ter',
  'light',
  'dark',
] as const;
export const COLOR_SHADES = [
  '00',
  '05',
  '10',
  '15',
  '20',
  '25',
  '30',
  '35',
  '40',
  '45',
  '50',
  '55',
  '60',
  '65',
  '70',
  '75',
  '80',
  '85',
  '90',
  '95',
  'invert',
  'light',
  'dark',
  'soft',
  'bold',
  'on-scheme',
] as const;
export const SIZES = ['0', '1', '2', '3', '4', '5', '6', 'auto'] as const;
export const TEXT_SIZES = ['1', '2', '3', '4', '5', '6', '7'] as const;
export const ALIGNMENTS = ['centered', 'justified', 'left', 'right'] as const;
export const TEXT_TRANSFORMS = [
  'capitalized',
  'lowercase',
  'uppercase',
  'italic',
  'underlined',
] as const;
export const TEXT_WEIGHTS = [
  'light',
  'normal',
  'medium',
  'semibold',
  'bold',
] as const;
export const FONT_FAMILIES = [
  'sans-serif',
  'monospace',
  'primary',
  'secondary',
  'code',
] as const;
export const DISPLAYS = [
  'block',
  'flex',
  'inline',
  'inline-block',
  'inline-flex',
  'grid',
] as const;
export const FLEX_DIRECTIONS = [
  'row',
  'row-reverse',
  'column',
  'column-reverse',
] as const;
export const FLEX_WRAPS = ['nowrap', 'wrap', 'wrap-reverse'] as const;
export const JUSTIFY_CONTENTS = [
  'flex-start',
  'flex-end',
  'center',
  'space-between',
  'space-around',
  'space-evenly',
  'start',
  'end',
  'left',
  'right',
] as const;
export const ALIGN_CONTENTS = [
  'flex-start',
  'flex-end',
  'center',
  'space-between',
  'space-around',
  'space-evenly',
  'stretch',
] as const;
export const ALIGN_ITEMS = [
  'stretch',
  'flex-start',
  'flex-end',
  'center',
  'baseline',
  'start',
  'end',
] as const;
export const ALIGN_SELFS = [
  'auto',
  'flex-start',
  'flex-end',
  'center',
  'baseline',
  'stretch',
] as const;
export const FLEX_GROW_SHRINK = ['0', '1', '2', '3', '4', '5'] as const;
/** Bulma's gap scale, whole and half steps, as the gap props take it. */
export const GAPS = [
  '0',
  '0.5',
  '1',
  '1.5',
  '2',
  '2.5',
  '3',
  '3.5',
  '4',
  '4.5',
  '5',
  '5.5',
  '6',
  '6.5',
  '7',
  '7.5',
  '8',
] as const;
export const POSITIONS = [
  'absolute',
  'fixed',
  'relative',
  'static',
  'sticky',
] as const;
/** The CSS keywords `overflow`, `overflowX` and `overflowY` take. */
export const AXIS_OVERFLOWS = [
  'auto',
  'clip',
  'hidden',
  'scroll',
  'visible',
] as const;
export const RADII = [
  'radiusless',
  'small',
  'normal',
  'large',
  'rounded',
] as const;
export const ASPECT_RATIOS = [
  '1by1',
  '5by4',
  '4by3',
  '3by2',
  '5by3',
  '16by9',
  '2by1',
  '3by1',
  '4by5',
  '3by4',
  '2by3',
  '3by5',
  '9by16',
  '1by2',
  '1by3',
] as const;
export const VIEWPORTS = [
  'mobile',
  'tablet',
  'tablet-only',
  'touch',
  'desktop',
  'desktop-only',
  'widescreen',
  'widescreen-only',
  'fullhd',
] as const;

/** The viewports bestax's per-breakpoint size and alignment props cover. */
const SIZE_VIEWPORTS = [
  'mobile',
  'tablet',
  'desktop',
  'widescreen',
  'fullhd',
] as const;

/** Colors Bulma styles on a component (`.button.is-primary`), not just text. */
const COMPONENT_COLORS = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
  'black',
  'white',
  'light',
  'dark',
] as const;

const COLUMN_SIZES = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12',
  'full',
  'half',
  'one-third',
  'two-thirds',
  'one-quarter',
  'three-quarters',
  'one-fifth',
  'two-fifths',
  'three-fifths',
  'four-fifths',
] as const;

const OFFSETS = COLUMN_SIZES.filter(size => size !== 'full');

/** `tablet-only` → `TabletOnly`: the suffix bestax puts on per-viewport props. */
export function viewportSuffix(viewport: string): string {
  return viewport
    .split('-')
    .map(part => part[0].toUpperCase() + part.slice(1))
    .join('');
}

// ---- Builders ---------------------------------------------------------------

const flag = (prop: string): Modifier => ({ writes: [{ prop }] });
const set = (prop: string, value: string): Modifier => ({
  writes: [{ prop, value }],
});

/**
 * `prefix + n + suffix` → `prop={n}` for `n` from 1 to `max`, for a prop
 * typed as a number.
 */
function numbers(
  prefix: string,
  max: number,
  prop: string,
  suffix = ''
): Record<string, Modifier> {
  return Object.fromEntries(
    Array.from({ length: max }, (_, i) => String(i + 1)).map(value => [
      `${prefix}${value}${suffix}`,
      { writes: [{ prop, value, numeric: true }] },
    ])
  );
}

/** `prefix + value + suffix` → `prop = value`, for each value. */
function tokens(
  prefix: string,
  values: readonly string[],
  prop: string,
  suffix = ''
): Record<string, Modifier> {
  return Object.fromEntries(
    values.map(value => [`${prefix}${value}${suffix}`, set(prop, value)])
  );
}

/** The same, once per viewport: `is-6-mobile` → `sizeMobile="6"`. */
function perViewport(
  prefix: string,
  values: readonly string[],
  prop: string,
  viewports: readonly string[]
): Record<string, Modifier> {
  return Object.assign(
    {},
    ...viewports.map(viewport =>
      tokens(
        prefix,
        values,
        `${prop}${viewportSuffix(viewport)}`,
        `-${viewport}`
      )
    )
  );
}

function flags(map: Record<string, string>): Record<string, Modifier> {
  return Object.fromEntries(
    Object.entries(map).map(([token, prop]) => [token, flag(prop)])
  );
}

/**
 * `Title`'s and `SubTitle`'s `is-1` to `is-6`: `size`, exact only on the
 * heading it names (or a <p>), since the size picks the heading. On any
 * other tag the class stays, and `textSize` sizes it the same.
 */
function headingSizes(): Record<string, Modifier> {
  return Object.fromEntries(
    ['1', '2', '3', '4', '5', '6'].map(n => [
      `is-${n}`,
      {
        writes: [{ prop: 'size', value: n }],
        tagIn: [`h${n}`, 'p'],
        offTag: { prop: 'textSize', value: n },
      },
    ])
  );
}

/** The same modifiers, each converting only beside `other`. */
function beside(
  other: string,
  modifiers: Record<string, Modifier>
): Record<string, Modifier> {
  return Object.fromEntries(
    Object.entries(modifiers).map(([token, modifier]) => [
      token,
      { ...modifier, beside: other },
    ])
  );
}

const BASE = {
  status: 'mapped',
  textColor: 'textColor',
  bgColor: 'bgColor',
} as const;

/** Why the column and row gap helpers stay classes on a `.columns`. */
const COLUMNS_AXIS_GAPS =
  'bestax `Columns` leaves the column and row gap helpers out: the gutter is padding inside each column, which CSS `gap` would add to';

// ---- Roots ------------------------------------------------------------------

/**
 * The `dropsAttr` rows for a target whose `as` reaches an `<a>` and a
 * `<button>`: the anchor attributes but `type`, and `rel`, kept on the tags
 * in `anchorOn`, and the button attributes kept on those in `buttonOn`.
 */
function dropsFor(
  anchorOn: readonly string[],
  buttonOn: readonly string[]
): [string, { except: readonly string[] }][] {
  return [
    ...[
      'href',
      'target',
      'download',
      'hrefLang',
      'ping',
      'referrerPolicy',
      'media',
      'rel',
    ].map((name): [string, { except: readonly string[] }] => [
      name,
      { except: anchorOn },
    ]),
    ...[
      'disabled',
      'form',
      'formAction',
      'formEncType',
      'formMethod',
      'formNoValidate',
      'formTarget',
      'name',
      'value',
    ].map((name): [string, { except: readonly string[] }] => [
      name,
      { except: buttonOn },
    ]),
  ];
}

export const ROOTS: Readonly<Record<string, RootEntry>> = {
  block: {
    ...BASE,
    target: 'Block',
    tag: 'div',
    ownProps: ['textColor', 'color', 'bgColor'],
  },
  box: {
    ...BASE,
    target: 'Box',
    tag: 'div',
    ownProps: ['textColor', 'color', 'bgColor', 'hasShadow'],
  },
  button: {
    ...BASE,
    target: 'Button',
    tag: 'button',
    as: 'any',
    modifiers: {
      ...tokens(
        'is-',
        [
          'primary',
          'link',
          'info',
          'success',
          'warning',
          'danger',
          'white',
          'dark',
          'black',
          'text',
          'ghost',
        ],
        'color'
      ),
      ...tokens('is-', ['small', 'normal', 'medium', 'large'], 'size'),
      // `is-light` is both the light color's class and the light variant's, so
      // it becomes `isLight`, which renders it with any color or none.
      ...flags({
        'is-light': 'isLight',
        'is-rounded': 'isRounded',
      }),
      // `isLoading` writes the busy state over the element's own.
      'is-loading': {
        writes: [{ prop: 'isLoading' }],
        overridesAttrs: ['aria-busy', 'aria-disabled'],
      },
      ...flags({
        'is-static': 'isStatic',
        'is-fullwidth': 'isFullwidth',
        'is-outlined': 'isOutlined',
        'is-inverted': 'isInverted',
        'is-focused': 'isFocused',
        'is-active': 'isActive',
        'is-hovered': 'isHovered',
      }),
    },
    omits: {
      'is-disabled':
        'bestax `Button` renders it through `isDisabled`, which also disables the element (`disabled`, or `aria-disabled` on a link)',
    },
    dropsAttr: {
      // Kept only on the elements `disabled` means something on.
      disabled: {
        except: [
          'button',
          'fieldset',
          'input',
          'optgroup',
          'option',
          'select',
          'textarea',
        ],
      },
      // The link attributes render only on the anchor path, which is every
      // tag but a <button>.
      href: { on: ['button'] },
      target: { on: ['button'] },
      rel: { on: ['button'] },
      // The submit overrides are withheld from an <a>.
      ...Object.fromEntries(
        [
          'formAction',
          'formEncType',
          'formMethod',
          'formNoValidate',
          'formTarget',
        ].map(name => [name, { on: ['a'] }])
      ),
    },
    ownProps: [
      'as',
      'color',
      'size',
      'isLight',
      'isRounded',
      'isLoading',
      'isStatic',
      'isFullwidth',
      'isFullWidth',
      'isOutlined',
      'isInverted',
      'isFocused',
      'isActive',
      'isHovered',
      'isDisabled',
      'textColor',
      'bgColor',
    ],
  },
  buttons: {
    ...BASE,
    target: 'Buttons',
    tag: 'div',
    requiresChildren: true,
    modifiers: {
      ...flags({
        'is-centered': 'isCentered',
        'is-right': 'isRight',
        'has-addons': 'hasAddons',
      }),
      ...tokens('are-', ['small', 'medium', 'large'], 'size'),
    },
    ownProps: [
      'textColor',
      'color',
      'bgColor',
      'isCentered',
      'isRight',
      'hasAddons',
      'size',
    ],
  },
  // `Card` checks its children for a part (`hasCompoundComponents` in
  // bulma-ui's Card.tsx), and `Card.Header` for a `Card.Header.Title`
  // (`hasHeaderTitle`), and wraps them when there is none.
  card: {
    ...BASE,
    target: 'Card',
    tag: 'div',
    wrapsChildren: {
      in: 'card-content',
      unless: [
        'Card.Header',
        'Card.Header.Icon',
        'Card.Image',
        'Card.Content',
        'Card.Footer',
        'Card.FooterItem',
      ],
    },
    ownProps: [
      'textColor',
      'color',
      'bgColor',
      'hasShadow',
      'header',
      'headerCentered',
      'headerIcon',
      'footer',
      'image',
      'imageAlt',
    ],
  },
  'card-header': {
    ...BASE,
    target: 'Card.Header',
    tag: 'header',
    wrapsChildren: {
      in: 'card-header-title',
      unless: ['Card.Header.Title'],
      whenEmpty: true,
    },
    ownProps: ['color', 'bgColor', 'textColor', 'centered'],
  },
  'card-header-title': {
    ...BASE,
    target: 'Card.Header.Title',
    tag: 'div',
    as: ['div', 'p', 'h2', 'h3', 'h4'],
    modifiers: flags({ 'is-centered': 'centered' }),
    ownProps: ['as', 'color', 'bgColor', 'textColor', 'centered'],
  },
  'card-header-icon': {
    ...BASE,
    target: 'Card.Header.Icon',
    tag: 'button',
    defaults: { 'aria-label': 'more options' },
    writesAttr: {
      type: {
        on: ['button'],
        fallback: 'button',
        keeps: ['button', 'submit', 'reset'],
      },
    },
    ownProps: ['color', 'bgColor', 'textColor'],
  },
  'card-image': {
    ...BASE,
    target: 'Card.Image',
    tag: 'div',
    ownProps: ['color', 'bgColor', 'textColor'],
  },
  'card-content': {
    ...BASE,
    target: 'Card.Content',
    tag: 'div',
    ownProps: ['color', 'bgColor', 'textColor'],
  },
  'card-footer': {
    ...BASE,
    target: 'Card.Footer',
    tag: 'footer',
    ownProps: ['color', 'bgColor', 'textColor'],
  },
  'card-footer-item': {
    ...BASE,
    target: 'Card.FooterItem',
    tag: 'span',
    as: ['span', 'a', 'button'],
    writesAttr: {
      type: {
        on: ['button'],
        fallback: 'button',
        keeps: ['button', 'submit', 'reset'],
      },
    },
    // The anchor attributes but `type`, and `rel`, reach only an <a>, and the
    // button attributes only a <button> (`STRIP_FROM_NON_ANCHOR` and
    // `STRIP_FROM_NON_BUTTON` in bulma-ui's Card.tsx).
    dropsAttr: Object.fromEntries([...dropsFor(['a'], ['button'])]),
    ownProps: ['as', 'color', 'bgColor', 'textColor'],
  },
  columns: {
    ...BASE,
    target: 'Columns',
    tag: 'div',
    modifiers: {
      ...flags({
        'is-centered': 'isCentered',
        'is-gapless': 'isGapless',
        'is-multiline': 'isMultiline',
        'is-vcentered': 'isVCentered',
        'is-mobile': 'isMobile',
        'is-desktop': 'isDesktop',
      }),
      ...tokens('is-', ['0', '1', '2', '3', '4', '5', '6', '7', '8'], 'gap'),
      ...perViewport(
        'is-',
        ['0', '1', '2', '3', '4', '5', '6', '7', '8'],
        'gap',
        SIZE_VIEWPORTS
      ),
    },
    ownProps: [
      'textColor',
      'color',
      'bgColor',
      'isCentered',
      'isGapless',
      'isMultiline',
      'isVCentered',
      'isMobile',
      'isDesktop',
      'gap',
      'gapMobile',
      'gapTablet',
      'gapDesktop',
      'gapWidescreen',
      'gapFullhd',
      'gapSize',
      'gapSizeMobile',
      'gapSizeTablet',
      'gapSizeDesktop',
      'gapSizeWidescreen',
      'gapSizeFullhd',
    ],
    helpersLeftOut: {
      gap: "bestax `Columns`' own `gap` is the columns gutter (`is-<value>`), not the gap helper",
      columnGap: COLUMNS_AXIS_GAPS,
      rowGap: COLUMNS_AXIS_GAPS,
    },
  },
  column: {
    ...BASE,
    target: 'Column',
    tag: 'div',
    modifiers: {
      ...tokens('is-', COLUMN_SIZES, 'size'),
      ...perViewport('is-', COLUMN_SIZES, 'size', SIZE_VIEWPORTS),
      // No `full`: Bulma has no full-width offset.
      ...tokens('is-offset-', OFFSETS, 'offset'),
      ...perViewport('is-offset-', OFFSETS, 'offset', SIZE_VIEWPORTS),
      'is-narrow': flag('isNarrow'),
      ...Object.fromEntries(
        [...SIZE_VIEWPORTS, 'touch'].map(viewport => [
          `is-narrow-${viewport}`,
          flag(`isNarrow${viewportSuffix(viewport)}`),
        ])
      ),
    },
    ownProps: [
      'textColor',
      'color',
      'bgColor',
      'size',
      'sizeMobile',
      'sizeTablet',
      'sizeDesktop',
      'sizeWidescreen',
      'sizeFullhd',
      'offset',
      'offsetMobile',
      'offsetTablet',
      'offsetDesktop',
      'offsetWidescreen',
      'offsetFullhd',
      'isNarrow',
      'isNarrowMobile',
      'isNarrowTablet',
      'isNarrowTouch',
      'isNarrowDesktop',
      'isNarrowWidescreen',
      'isNarrowFullhd',
    ],
  },
  // Grid's gaps take a numeric string, half steps included, but its column
  // minimum and every Cell placement are typed as numbers. Its gap props are
  // its own, and render the same classes as the gap helpers.
  grid: {
    ...BASE,
    target: 'Grid',
    tag: 'div',
    modifiers: {
      ...tokens('is-gap-', GAPS, 'gap'),
      ...tokens('is-column-gap-', GAPS, 'columnGap'),
      ...tokens('is-row-gap-', GAPS, 'rowGap'),
      ...numbers('is-col-min-', 32, 'minCol'),
    },
    ownProps: [
      'isFixed',
      'gap',
      'columnGap',
      'rowGap',
      'minCol',
      'fixedCols',
      'fixedColsMobile',
      'fixedColsTablet',
      'fixedColsDesktop',
      'fixedColsWidescreen',
      'fixedColsFullhd',
      'textColor',
      'color',
      'bgColor',
    ],
  },
  cell: {
    ...BASE,
    target: 'Cell',
    tag: 'div',
    modifiers: {
      ...numbers('is-col-start-', 12, 'colStart'),
      ...numbers('is-col-from-end-', 12, 'colFromEnd'),
      ...numbers('is-col-span-', 12, 'colSpan'),
      ...numbers('is-row-start-', 12, 'rowStart'),
      ...numbers('is-row-from-end-', 12, 'rowFromEnd'),
      ...numbers('is-row-span-', 12, 'rowSpan'),
    },
    ownProps: [
      'colStart',
      'colFromEnd',
      'colSpan',
      'rowStart',
      'rowFromEnd',
      'rowSpan',
      'textColor',
      'color',
      'bgColor',
    ],
  },
  container: {
    ...BASE,
    target: 'Container',
    tag: 'div',
    as: [
      'div',
      'main',
      'section',
      'article',
      'aside',
      'header',
      'footer',
      'nav',
    ],
    modifiers: {
      ...flags({
        'is-fluid': 'fluid',
        'is-widescreen': 'widescreen',
        'is-fullhd': 'fullhd',
      }),
      ...Object.fromEntries(
        ['tablet', 'desktop', 'widescreen'].map(breakpoint => [
          `is-max-${breakpoint}`,
          {
            writes: [
              { prop: 'breakpoint', value: breakpoint },
              { prop: 'isMax' },
            ],
          },
        ])
      ),
    },
    ownProps: [
      'as',
      'textColor',
      'color',
      'bgColor',
      'fluid',
      'widescreen',
      'fullhd',
      'breakpoint',
      'isMax',
    ],
    // On another root's element it is often there only to center it (a sized
    // `.image`), which `mx="auto"` does and nothing else `.container` sets.
    onAnother:
      'where it is only there to center this element, `mx="auto"` centers it, and otherwise wrap the element in a `Container`; either way drop the class, then check the layout',
  },
  content: {
    ...BASE,
    target: 'Content',
    tag: 'div',
    modifiers: tokens('is-', ['small', 'medium', 'large'], 'size'),
    ownProps: ['textColor', 'color', 'bgColor', 'size'],
  },
  delete: {
    ...BASE,
    target: 'Delete',
    tag: 'button',
    modifiers: tokens('is-', ['small', 'medium', 'large'], 'size'),
    defaults: { type: 'button', 'aria-label': 'Close' },
    // DeleteProps takes a <button>'s global attributes, not its form ones.
    untypedAttrs: [
      'type',
      'name',
      'value',
      'form',
      'formAction',
      'formEncType',
      'formMethod',
      'formNoValidate',
      'formTarget',
    ],
    ownProps: [
      'textColor',
      'color',
      'bgColor',
      'size',
      'ariaLabel',
      'disabled',
    ],
    passThrough: ['onClick'],
  },
  // Form markup. `Field` and `Control` tell the bestax form controls inside
  // them to skip wrappers of their own, and `InputBase` / `TextAreaBase` are
  // the controls without wrappers (a `Field` with no `label` hands them no id).
  field: {
    ...BASE,
    target: 'Field',
    tag: 'div',
    modifiers: {
      ...flags({
        'is-horizontal': 'horizontal',
        'has-addons': 'hasAddons',
        'is-narrow': 'narrow',
      }),
      // `grouped` renders `is-grouped` for `true` and its three layouts, and
      // for nothing else truthy.
      'is-grouped': { writes: [{ prop: 'grouped' }], onlyTrue: true },
      // The prop values that render `has-addons-centered`, `is-grouped-right`
      // and the like render `has-addons` or `is-grouped` too, so each converts
      // only beside that class, and stays a class on its own.
      ...beside(
        'has-addons',
        tokens('has-addons-', ['centered', 'right'], 'hasAddons')
      ),
      ...beside(
        'is-grouped',
        tokens('is-grouped-', ['centered', 'right', 'multiline'], 'grouped')
      ),
    },
    wrapsChildren: {
      in: 'field-body',
      unless: ['Field.Label', 'Field.Body'],
      whenEmpty: true,
      when: 'is-horizontal',
    },
    providesContext: {
      what: 'tells the bestax form controls inside it to skip wrappers of their own',
    },
    ownProps: [
      'horizontal',
      'grouped',
      'hasAddons',
      'narrow',
      'label',
      'labelSize',
      'labelProps',
      'textColor',
      'color',
      'bgColor',
    ],
  },
  // Field.Label, Field.Body and Control spread their raw props onto the
  // element as well, so a helper prop would reach it as an attribute too.
  'field-label': {
    status: 'mapped',
    target: 'Field.Label',
    tag: 'div',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    modifiers: tokens('is-', ['small', 'normal', 'medium', 'large'], 'size'),
    ownProps: ['size', 'textColor', 'color', 'bgColor'],
  },
  'field-body': {
    status: 'mapped',
    target: 'Field.Body',
    tag: 'div',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    ownProps: ['textColor', 'color', 'bgColor'],
  },
  control: {
    status: 'mapped',
    target: 'Control',
    tag: 'div',
    as: ['div', 'p'],
    textColor: null,
    bgColor: null,
    noHelpers: true,
    modifiers: {
      ...flags({
        'has-icons-left': 'hasIconsLeft',
        'has-icons-right': 'hasIconsRight',
        'is-loading': 'isLoading',
        'is-expanded': 'isExpanded',
      }),
      ...tokens('is-', ['small', 'medium', 'large'], 'size'),
    },
    providesContext: {
      what: 'tells the bestax form controls inside it to skip wrappers of their own',
    },
    ownProps: [
      'as',
      'hasIconsLeft',
      'hasIconsRight',
      'isLoading',
      'isExpanded',
      'size',
      'textColor',
      'color',
      'bgColor',
      'iconLeft',
      'iconRight',
      'iconLeftName',
      'iconLeftSize',
      'iconRightName',
      'iconRightSize',
    ],
    passThrough: ['ref'],
  },
  input: {
    ...BASE,
    target: 'InputBase',
    tag: 'input',
    // No text color prop, and `backgroundColor` is the one the base reads.
    textColor: null,
    bgColor: 'backgroundColor',
    modifiers: {
      ...tokens('is-', ['small', 'medium', 'large'], 'size'),
      ...flags({
        'is-rounded': 'isRounded',
        'is-static': 'isStatic',
        'is-hovered': 'isHovered',
        'is-focused': 'isFocused',
        'is-loading': 'isLoading',
      }),
    },
    omits: Object.fromEntries(
      COMPONENT_COLORS.map(color => [
        `is-${color}`,
        '`color` renders `has-text-<color>` on the input as well',
      ])
    ),
    adoptsIdFrom: ['Field'],
    // The <input>'s own attributes, which React's types take as numbers.
    numberAttrs: ['maxLength', 'minLength'],
    ownProps: [
      'color',
      'size',
      'isRounded',
      'isStatic',
      'isHovered',
      'isFocused',
      'isLoading',
    ],
    passThrough: ['disabled', 'readOnly', 'ref'],
  },
  textarea: {
    ...BASE,
    target: 'TextAreaBase',
    tag: 'textarea',
    textColor: null,
    bgColor: 'backgroundColor',
    // `isLoading` renders nothing here: Bulma puts `is-loading` on the control.
    modifiers: {
      ...tokens('is-', ['small', 'medium', 'large'], 'size'),
      ...flags({
        'is-rounded': 'isRounded',
        'is-static': 'isStatic',
        'is-hovered': 'isHovered',
        'is-focused': 'isFocused',
        'is-active': 'isActive',
        'has-fixed-size': 'hasFixedSize',
      }),
    },
    omits: Object.fromEntries(
      COMPONENT_COLORS.map(color => [
        `is-${color}`,
        '`color` renders `has-text-<color>` on the textarea as well',
      ])
    ),
    adoptsIdFrom: ['Field'],
    // The <textarea>'s own attributes, which React's types take as numbers.
    numberAttrs: ['rows', 'cols', 'maxLength', 'minLength'],
    ownProps: [
      'color',
      'size',
      'isRounded',
      'isStatic',
      'isHovered',
      'isFocused',
      'isLoading',
      'isActive',
      'hasFixedSize',
      'hasAutoSize',
      'minRows',
      'maxRows',
    ],
    passThrough: ['disabled', 'readOnly', 'rows', 'ref'],
  },
  // `SelectBase` renders `.select` and the `<select>` inside it together, and
  // gives the `<select>` every attribute it is given.
  select: {
    ...BASE,
    target: 'SelectBase',
    tag: 'div',
    textColor: null,
    bgColor: 'backgroundColor',
    modifiers: {
      ...tokens('is-', ['small', 'medium', 'large'], 'size'),
      ...flags({
        'is-rounded': 'isRounded',
        'is-loading': 'isLoading',
        'is-active': 'isActive',
        'is-fullwidth': 'isFullwidth',
        'is-multiple': 'multiple',
      }),
    },
    omits: Object.fromEntries(
      COMPONENT_COLORS.map(color => [
        `is-${color}`,
        '`color` renders `has-text-<color>` on the select as well',
      ])
    ),
    absorbs: {
      tag: 'select',
      attributesOn: 'child',
      modifiers: flags({
        'is-hovered': 'isHovered',
        'is-focused': 'isFocused',
      }),
      pairs: { multiple: 'is-multiple' },
      renames: { size: { to: 'multipleSize', beside: 'multiple' } },
      label: 'Select',
    },
    numberAttrs: ['multipleSize'],
    adoptsIdFrom: ['Field'],
    ownProps: [
      'color',
      'size',
      'isRounded',
      'isLoading',
      'isActive',
      'isHovered',
      'isFocused',
      'isFullwidth',
      'isFullWidth',
      'multiple',
      'multipleSize',
    ],
    passThrough: ['disabled', 'ref'],
  },
  footer: {
    ...BASE,
    target: 'Footer',
    tag: 'footer',
    as: ['footer', 'div'],
    ownProps: ['as', 'color', 'bgColor', 'textColor'],
  },
  hero: {
    ...BASE,
    target: 'Hero',
    tag: 'section',
    as: ['section', 'div', 'main', 'header', 'footer', 'article', 'aside'],
    // Hero's `color` is the component color, and `textColor` reaches the DOM
    // as an attribute rather than a class.
    textColor: null,
    modifiers: {
      ...tokens('is-', COMPONENT_COLORS, 'color'),
      ...tokens(
        'is-',
        ['small', 'medium', 'large', 'fullheight', 'fullheight-with-navbar'],
        'size'
      ),
    },
    ownProps: ['as', 'color', 'size', 'bgColor', 'fullheightWithNavbar'],
  },
  'hero-head': {
    ...BASE,
    target: 'Hero.Head',
    tag: 'div',
    as: ['div', 'header', 'nav'],
    ownProps: ['as', 'color', 'bgColor', 'textColor'],
  },
  'hero-body': {
    ...BASE,
    target: 'Hero.Body',
    tag: 'div',
    ownProps: ['color', 'bgColor', 'textColor'],
  },
  'hero-foot': {
    ...BASE,
    target: 'Hero.Foot',
    tag: 'div',
    as: ['div', 'footer', 'nav'],
    ownProps: ['as', 'color', 'bgColor', 'textColor'],
  },
  level: {
    ...BASE,
    target: 'Level',
    tag: 'nav',
    as: ['nav', 'div', 'header', 'footer'],
    modifiers: flags({ 'is-mobile': 'isMobile' }),
    ownProps: ['as', 'isMobile', 'color', 'bgColor', 'textColor'],
  },
  'level-left': {
    ...BASE,
    target: 'Level.Left',
    tag: 'div',
    ownProps: ['color', 'bgColor', 'textColor'],
  },
  'level-right': {
    ...BASE,
    target: 'Level.Right',
    tag: 'div',
    ownProps: ['color', 'bgColor', 'textColor'],
  },
  'level-item': {
    ...BASE,
    target: 'Level.Item',
    tag: 'div',
    as: ['div', 'p', 'a'],
    // The anchor attributes, and `rel`, reach only an <a>
    // (`STRIP_FROM_NON_ANCHOR` in bulma-ui's Level.tsx).
    dropsAttr: Object.fromEntries(
      [
        'href',
        'target',
        'download',
        'hrefLang',
        'ping',
        'referrerPolicy',
        'media',
        'type',
        'rel',
      ].map(name => [name, { except: ['a'] }])
    ),
    ownProps: ['as', 'hasTextCentered', 'color', 'bgColor', 'textColor'],
  },
  media: {
    ...BASE,
    target: 'Media',
    tag: 'article',
    as: ['article', 'div'],
    ownProps: ['as', 'color', 'bgColor', 'textColor'],
  },
  'media-left': {
    ...BASE,
    target: 'Media.Left',
    tag: 'figure',
    as: ['figure', 'div'],
    ownProps: ['as', 'color', 'bgColor', 'textColor'],
  },
  'media-content': {
    ...BASE,
    target: 'Media.Content',
    tag: 'div',
    ownProps: ['color', 'bgColor', 'textColor'],
  },
  'media-right': {
    ...BASE,
    target: 'Media.Right',
    tag: 'div',
    ownProps: ['color', 'bgColor', 'textColor'],
  },
  // `Navbar` writes Bulma's own `role` and `aria-label`, so an element that
  // already carries them renders the same.
  navbar: {
    ...BASE,
    target: 'Navbar',
    tag: 'nav',
    modifiers: {
      ...tokens('is-', COMPONENT_COLORS, 'color'),
      ...tokens('is-fixed-', ['top', 'bottom'], 'fixed'),
      ...flags({
        'is-transparent': 'transparent',
        'is-spaced': 'isSpaced',
        'has-shadow': 'hasShadow',
      }),
    },
    defaults: { role: 'navigation', 'aria-label': 'main navigation' },
    ownProps: [
      'textColor',
      'color',
      'bgColor',
      'transparent',
      'isSpaced',
      'hasShadow',
      'fixed',
    ],
    // It reaches the <nav> as written, so Bulma's own label converts with it.
    passThrough: ['aria-label'],
  },
  // No background prop on these parts.
  'navbar-brand': {
    ...BASE,
    target: 'Navbar.Brand',
    tag: 'div',
    bgColor: null,
    ownProps: ['textColor', 'color'],
  },
  'navbar-menu': {
    ...BASE,
    target: 'Navbar.Menu',
    tag: 'div',
    bgColor: null,
    modifiers: flags({ 'is-active': 'active' }),
    ownProps: ['textColor', 'color', 'active'],
  },
  'navbar-start': {
    ...BASE,
    target: 'Navbar.Start',
    tag: 'div',
    bgColor: null,
    ownProps: ['textColor', 'color'],
  },
  'navbar-end': {
    ...BASE,
    target: 'Navbar.End',
    tag: 'div',
    bgColor: null,
    ownProps: ['textColor', 'color'],
  },
  // A `.has-dropdown` item stays a `Navbar.Item` with the class: a
  // `Navbar.Dropdown` would hand its `.navbar-link` dropdown semantics.
  // `active` writes `aria-current="page"` unless the element has its own,
  // the way `Menu.Item` and `Pagination.Link` do, so `is-active` converts
  // only beside one and stays a class otherwise.
  'navbar-item': {
    ...BASE,
    target: 'Navbar.Item',
    tag: 'a',
    as: 'any',
    modifiers: {
      'is-active': {
        writes: [{ prop: 'active' }],
        needsAttr: { name: 'aria-current', value: 'page' },
      },
    },
    writesAttr: {
      type: {
        on: ['button'],
        fallback: 'button',
        keeps: ['button', 'submit', 'reset'],
      },
    },
    ownProps: ['as', 'active', 'textColor', 'bgColor'],
  },
  'navbar-dropdown': {
    status: 'mapped',
    target: 'Navbar.DropdownMenu',
    tag: 'div',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    modifiers: flags({ 'is-right': 'right', 'is-up': 'up' }),
    ownProps: ['right', 'up'],
  },
  'navbar-divider': {
    status: 'mapped',
    target: 'Navbar.Divider',
    tag: 'hr',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    ownProps: [],
  },
  notification: {
    ...BASE,
    target: 'Notification',
    tag: 'div',
    // `bgColor` reaches the DOM as an attribute, and `backgroundColor`
    // renders but is not in its props type.
    bgColor: null,
    modifiers: {
      ...tokens(
        'is-',
        COMPONENT_COLORS.filter(color => color !== 'light'),
        'color'
      ),
      ...flags({ 'is-light': 'isLight' }),
    },
    ownProps: [
      'color',
      'textColor',
      'isLight',
      'isSoft',
      'hasDelete',
      'onDelete',
      'ariaCloseLabel',
    ],
  },
  progress: {
    ...BASE,
    target: 'Progress',
    tag: 'progress',
    textColor: null,
    bgColor: null,
    numberAttrs: ['value', 'max'],
    modifiers: {
      ...tokens('is-', COMPONENT_COLORS, 'color'),
      ...tokens('is-', ['small', 'medium', 'large'], 'size'),
    },
    ownProps: ['color', 'size'],
    passThrough: ['value', 'max'],
  },
  section: {
    ...BASE,
    target: 'Section',
    tag: 'section',
    modifiers: tokens('is-', ['medium', 'large'], 'size'),
    ownProps: ['color', 'bgColor', 'textColor', 'size'],
  },
  subtitle: {
    ...BASE,
    target: 'SubTitle',
    tag: 'h1',
    as: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p'],
    sizeDrivesTag: true,
    modifiers: {
      ...headingSizes(),
      ...flags({ 'has-skeleton': 'hasSkeleton' }),
    },
    ownProps: ['size', 'as', 'hasSkeleton', 'textColor', 'bgColor'],
  },
  table: {
    ...BASE,
    target: 'Table',
    tag: 'table',
    // Table's text color is its `color` prop; `textColor` and `bgColor`
    // reach the DOM as attributes, and `backgroundColor` does not typecheck.
    textColor: 'color',
    bgColor: null,
    modifiers: flags({
      'is-bordered': 'isBordered',
      'is-striped': 'isStriped',
      'is-narrow': 'isNarrow',
      'is-hoverable': 'isHoverable',
      'is-fullwidth': 'isFullwidth',
    }),
    ownProps: [
      'isBordered',
      'isStriped',
      'isNarrow',
      'isHoverable',
      'isFullwidth',
      'isFullWidth',
      'isResponsive',
    ],
  },
  tag: {
    ...BASE,
    target: 'Tag',
    tag: 'span',
    as: ['span', 'a', 'button'],
    writesAttr: {
      type: {
        on: ['button'],
        fallback: 'button',
        keeps: ['button', 'submit', 'reset'],
      },
    },
    // A link tag withholds the button attributes and a button tag the anchor
    // attributes but `type`, and `rel` (`BUTTON_ONLY_ATTRS` in bulma-ui's
    // anchorAttrs helper, and `STRIP_FROM_BUTTON` in its Tag.tsx). A span tag
    // passes on what it's given.
    dropsAttr: Object.fromEntries([
      ...dropsFor(['a', 'span'], ['button', 'span']),
    ]),
    textColor: null,
    bgColor: 'backgroundColor',
    modifiers: {
      ...tokens(
        'is-',
        COMPONENT_COLORS.filter(color => color !== 'light'),
        'color'
      ),
      ...tokens('is-', ['medium', 'large'], 'size'),
      ...flags({
        'is-light': 'isLight',
        'is-rounded': 'isRounded',
        'is-hoverable': 'isHoverable',
      }),
    },
    omits: {
      'is-delete':
        'bestax `Tag` renders it through `isDelete`, which also turns the tag into a <button>',
    },
    ownProps: [
      'as',
      'color',
      'size',
      'isLight',
      'isSoft',
      'isRounded',
      'isDelete',
      'isHoverable',
      'onDelete',
    ],
  },
  tags: {
    ...BASE,
    target: 'Tags',
    tag: 'div',
    // Tags types no color prop at all: `textColor` and `bgColor` reach the DOM
    // as attributes, and the raw helper names render but do not typecheck.
    textColor: null,
    bgColor: null,
    modifiers: {
      ...flags({ 'has-addons': 'hasAddons' }),
      ...tokens('are-', ['medium', 'large'], 'size'),
    },
    ownProps: ['hasAddons', 'isMultiline', 'size'],
  },
  title: {
    ...BASE,
    target: 'Title',
    tag: 'h1',
    as: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p'],
    sizeDrivesTag: true,
    modifiers: {
      ...headingSizes(),
      ...flags({ 'is-spaced': 'isSpaced', 'has-skeleton': 'hasSkeleton' }),
    },
    ownProps: ['size', 'isSpaced', 'as', 'hasSkeleton', 'textColor', 'bgColor'],
  },
  // `Breadcrumb` renders the bare `<ul>` inside it, and its `aria-label`
  // comes before the attributes it is given, which replace it.
  breadcrumb: {
    ...BASE,
    target: 'Breadcrumb',
    tag: 'nav',
    // Breadcrumb types no color prop at all.
    textColor: null,
    bgColor: null,
    modifiers: {
      ...tokens('is-', ['centered', 'right'], 'alignment'),
      ...tokens(
        'has-',
        ['arrow', 'bullet', 'dot', 'succeeds'],
        'separator',
        '-separator'
      ),
      ...tokens('is-', ['small', 'medium', 'large'], 'size'),
    },
    defaults: { 'aria-label': 'breadcrumbs' },
    absorbs: { tag: 'ul', attributesOn: 'element' },
    ownProps: ['alignment', 'separator', 'size'],
  },
  // `Skeleton` takes no helper props: what it isn't given as its own reaches
  // the DOM as an attribute, so every helper class stays a class.
  'skeleton-block': {
    status: 'mapped',
    target: 'Skeleton',
    tag: 'div',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    ownProps: ['variant', 'lines'],
  },
  'skeleton-lines': {
    status: 'mapped',
    target: 'Skeleton',
    tag: 'div',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    writes: [{ prop: 'variant', value: 'lines' }],
    countsChildren: { tag: 'div', prop: 'lines' },
    ownProps: ['variant', 'lines'],
  },

  // ---- Families bestax has but that do not map element by element yet ------
  // `Checkbox` renders a `<label class="styled-checkbox checkbox">` around
  // its `<input>`, hidden, and a box of its own drawn beside it. It puts its
  // `className` on the `<label>` and the rest of what it's given on the
  // `<input>`, and its `indeterminate` sets the input's mixed state.
  checkbox: todo(
    'Checkbox',
    "bestax `Checkbox` renders its own styled markup, not Bulma's. Write it by hand in place of the element that carries `.checkbox`, Bulma's `<label>` or a bare `<input>`, with the `<input>`'s attributes on it: `id`, `name`, `aria-label` and the rest reach its `<input>`, and a `<label>`'s text is its children. Drive it with `checked` and `onChange`, and add `indeterminate` for a select-all box. Its `className` goes on its `<label>`, which declares the `--bulma-checkbox-*` variables, so set the page's colors with those in a rule for your class beside `.styled-checkbox`. Where the page put `.checkbox` on a bare `<input>`, drop its own rules for that box, since bestax draws its own and `.checkbox` is on its `<label>` now"
  ),
  checkboxes: todo(
    'Checkboxes',
    'bestax `Checkboxes` renders its own `.field` and `.control` wrappers'
  ),
  radio: todo(
    'Radio',
    "bestax `Radio` renders its own styled markup, not Bulma's"
  ),
  radios: todo(
    'Radios',
    'bestax `Radios` renders its own `.field` and `.control` wrappers'
  ),
  // `File` renders the whole `.file` tree from props, and puts the
  // attributes it's given on its `<input>`. `color` renders `has-text-<color>`
  // too, so a color stays a class, and `isCentered` renders nothing beside
  // `isRight`.
  file: {
    ...BASE,
    target: 'File',
    tag: 'div',
    textColor: null,
    bgColor: 'backgroundColor',
    modifiers: {
      ...tokens('is-', ['small', 'medium', 'large'], 'size'),
      ...flags({
        'is-boxed': 'isBoxed',
        'is-fullwidth': 'isFullwidth',
        'is-right': 'isRight',
      }),
      // `File` renders its name area behind `hasName && …`, so a condition
      // handed to it as it is would render a falsy number (`0`) as text.
      'has-name': { writes: [{ prop: 'hasName' }], onlyTrue: true },
    },
    omits: {
      ...Object.fromEntries(
        COMPONENT_COLORS.map(color => [
          `is-${color}`,
          '`color` renders `has-text-<color>` on the `.file` as well',
        ])
      ),
      'is-centered': '`isCentered` renders nothing beside `isRight`',
    },
    buildsFile: true,
    ownProps: [
      'bind',
      'label',
      'labelSize',
      'labelProps',
      'horizontal',
      'message',
      'messageColor',
      'fieldClassName',
      'color',
      'size',
      'isBoxed',
      'isFullwidth',
      'isFullWidth',
      'isRight',
      'isCentered',
      'hasName',
      'buttonLabel',
      'iconLeft',
      'iconRight',
      'inputClassName',
      'fileName',
      'pickedFilesLabel',
    ],
    passThrough: ['ref'],
  },
  'file-label': part(),
  'file-input': part(),
  'file-cta': part(),
  'file-icon': part(),
  'file-name': part(),
  dropdown: todo(
    'Dropdown',
    'bestax `Dropdown` renders its own trigger and menu from props'
  ),
  'dropdown-menu': part(),
  'dropdown-content': part(),
  'dropdown-item': part(),
  'dropdown-divider': part(),
  // `Icon` renders a bare `<i>` from `library` and `name`, and with children,
  // `.icon` around them as given. It hides an icon with no name, no `role`
  // and no `tabIndex`, writing `aria-hidden` on the `.icon` and never on the
  // `<i>`, and makes one named by `aria-label` or `aria-labelledby` an image.
  icon: {
    ...BASE,
    target: 'Icon',
    tag: 'span',
    readsGlyph: { hiddenMovesBeside: ['id', 'style', 'key', 'data-*'] },
    modifiers: tokens('is-', ['small', 'medium', 'large'], 'size'),
    // Bulma places an icon with these inside a `.control` that has icons on
    // that side, and `Control` renders that icon itself from a prop, which
    // writes the class with the rest of the icon. On `Icon` the class stays.
    omits: Object.fromEntries(
      (['left', 'right'] as const).map(side => {
        const prop = side === 'left' ? 'iconLeft' : 'iconRight';
        return [
          `is-${side}`,
          `Bulma places it inside a \`.control\` with \`has-icons-${side}\`, and bestax \`Control\` renders that icon itself from \`${prop}\` (\`${prop}={{ library: "fa", name: "envelope", size: "small" }}\`), after its children, so a hidden \`.icon\` there can go as that prop; on \`Icon\` the class stays in \`className\`, which renders the same`,
        ];
      })
    ),
    defaults: { 'aria-hidden': 'true' },
    namedDefaults: {
      by: ['aria-label', 'aria-labelledby'],
      defaults: { role: 'img' },
    },
    defaultsUnless: ['role', 'tabIndex'],
    requiresChildren: true,
    needsElementChildren: true,
    ownProps: [
      'textColor',
      'bgColor',
      'color',
      'name',
      'library',
      'variant',
      'features',
      'libraryFeatures',
      'size',
      'ariaLabel',
      'icon',
      'containerClassName',
    ],
    passThrough: ['style'],
  },
  // `IconText` builds its icons from `iconProps` (`items`, for more than
  // one) and wraps each text in a `<span>` of its own, so the `.icon`s and
  // the texts beside them become its props.
  'icon-text': {
    ...BASE,
    target: 'IconText',
    tag: 'span',
    buildsIcons: true,
    ownProps: ['textColor', 'bgColor', 'color', 'iconProps', 'items'],
  },
  // `Image` renders `.image` and the `<img>` inside it together, from `src`
  // and `alt`. A ratio as `size` puts it on a <figure> unless `as` says
  // otherwise.
  image: {
    ...BASE,
    target: 'Image',
    tag: 'div',
    as: ['div', 'figure', 'p'],
    modifiers: {
      ...tokens(
        'is-',
        [
          '16x16',
          '24x24',
          '32x32',
          '48x48',
          '64x64',
          '96x96',
          '128x128',
          'square',
        ],
        'size'
      ),
      ...Object.fromEntries(
        [
          '1by1',
          '5by4',
          '4by3',
          '3by2',
          '5by3',
          '16by9',
          '2by1',
          '3by1',
          '4by5',
          '3by4',
          '2by3',
          '3by5',
          '9by16',
          '1by2',
          '1by3',
        ].map(ratio => [
          `is-${ratio}`,
          { ...set('size', ratio), rendersTag: 'figure' },
        ])
      ),
    },
    modifiersNeedRoot: true,
    absorbs: {
      tag: 'img',
      attributesOn: 'element',
      childProps: ['src', 'alt'],
      modifiers: flags({ 'is-rounded': 'isRounded' }),
      elseWraps: true,
    },
    ownProps: [
      'as',
      'textColor',
      'color',
      'bgColor',
      'size',
      'isRounded',
      'isRetina',
      'src',
      'alt',
    ],
  },
  // `Menu`, `Menu.Label` and `Menu.List` take every helper prop, `color` and
  // `backgroundColor` included. The items inside a list carry no class, so
  // `PLACED` finds them by where they sit.
  menu: {
    ...BASE,
    target: 'Menu',
    tag: 'aside',
    textColor: 'color',
    bgColor: 'backgroundColor',
    requiresChildren: true,
    ownProps: [],
  },
  'menu-label': {
    ...BASE,
    target: 'Menu.Label',
    tag: 'p',
    textColor: 'color',
    bgColor: 'backgroundColor',
    requiresChildren: true,
    ownProps: [],
  },
  'menu-list': {
    ...BASE,
    target: 'Menu.List',
    tag: 'ul',
    textColor: 'color',
    bgColor: 'backgroundColor',
    // Written after its props, for Safari, which drops a list's role once its
    // markers are hidden. A list with no role is the same list; one with
    // another role would lose it.
    writesAttr: {
      role: { on: ['ul'], fallback: 'list', keeps: ['list'], implicit: true },
    },
    requiresChildren: true,
    topLevelOnly: true,
    ownProps: [],
  },
  'menu-item': todo(
    'Menu.Item',
    'bestax `Menu.Item` renders the element inside its `<li>` with no class but `is-active`'
  ),
  message: todo(
    'Message',
    'bestax `Message` writes `data-testid="message"` when it\'s given none, and wraps children other than its own parts in `.message-body`'
  ),
  'message-header': part(),
  'message-body': part(),
  modal: todo(
    'Modal',
    'bestax `Modal` writes `data-testid="modal"` when it\'s given none, and adds dialog attributes and focus handling, so rebuild the root with it by hand, keeping or adding a name for the dialog it becomes: an `aria-label`, or an `aria-labelledby` pointing at the `id` of its title; its parts convert on their own'
  ),
  // Modal's parts are plain elements with their class, and take no helper
  // props. `.modal-close` stays a part of the root's family: `Modal.Close`
  // renders `.delete` unless it's the floating variant, which always writes
  // a size class.
  'modal-background': {
    status: 'mapped',
    target: 'Modal.Background',
    tag: 'div',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    changesParent: ['Modal'],
    ownProps: [],
  },
  'modal-content': {
    status: 'mapped',
    target: 'Modal.Content',
    tag: 'div',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    changesParent: ['Modal'],
    ownProps: [],
  },
  'modal-card': {
    status: 'mapped',
    target: 'Modal.Card',
    tag: 'div',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    changesParent: ['Modal'],
    ownProps: [],
  },
  'modal-card-head': {
    status: 'mapped',
    target: 'Modal.Card.Head',
    tag: 'header',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    ownProps: [],
  },
  'modal-card-title': {
    status: 'mapped',
    target: 'Modal.Card.Title',
    tag: 'p',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    ownProps: [],
  },
  'modal-card-body': {
    status: 'mapped',
    target: 'Modal.Card.Body',
    tag: 'section',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    ownProps: [],
  },
  'modal-card-foot': {
    status: 'mapped',
    target: 'Modal.Card.Foot',
    tag: 'footer',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    ownProps: [],
  },
  'modal-close': part(),
  'navbar-burger': todo(
    'Navbar.Burger',
    'bestax `Navbar.Burger` is a `<button>` that renders its own spans and `aria-expanded`, so rebuild the toggle with it, by hand'
  ),
  'navbar-link': todo(
    'Navbar.Link',
    'inside a `Navbar.Dropdown`, bestax `Navbar.Link` adds `aria-haspopup`, `aria-expanded` and keyboard handling, so convert the `.has-dropdown` item and its link together, by hand'
  ),
  // `Pagination` writes Bulma's own `role` and `aria-label`. Its `color` is
  // deprecated, since Bulma styles no colored pagination, so `is-<color>`
  // stays a class.
  pagination: {
    ...BASE,
    target: 'Pagination',
    tag: 'nav',
    modifiers: {
      ...tokens('is-', ['small', 'medium', 'large'], 'size'),
      ...tokens('is-', ['centered', 'right'], 'align'),
      ...flags({ 'is-rounded': 'rounded' }),
    },
    omits: Object.fromEntries(
      COMPONENT_COLORS.map(color => [
        `is-${color}`,
        '`color` is deprecated, since Bulma styles no colored pagination',
      ])
    ),
    defaults: { role: 'navigation', 'aria-label': 'pagination' },
    ownProps: [
      'color',
      'textColor',
      'bgColor',
      'size',
      'align',
      'rounded',
      'total',
      'current',
      'onPageChange',
      'siblingCount',
      'boundaryCount',
      'previousLabel',
      'nextLabel',
      'disabled',
      'getPageHref',
      'getPageLabel',
    ],
  },
  'pagination-list': {
    ...BASE,
    target: 'Pagination.List',
    tag: 'ul',
    ownProps: ['textColor', 'color', 'bgColor'],
  },
  // The previous and next links write `tabIndex` before the props they're
  // given, and take no helper props. Without an `href` each is a button, and
  // writes `role="button"` too.
  'pagination-previous': {
    status: 'mapped',
    target: 'Pagination.Previous',
    tag: 'a',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    defaults: { tabIndex: '0', role: 'button' },
    namedDefaults: {
      by: ['href'],
      defaults: { tabIndex: '0' },
      what: 'an `href`',
      emptyCounts: true,
    },
    omits: {
      'is-disabled':
        '`disabled` also writes `aria-disabled` and `tabIndex="-1"`',
    },
    ownProps: ['disabled'],
  },
  'pagination-next': {
    status: 'mapped',
    target: 'Pagination.Next',
    tag: 'a',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    defaults: { tabIndex: '0', role: 'button' },
    namedDefaults: {
      by: ['href'],
      defaults: { tabIndex: '0' },
      what: 'an `href`',
      emptyCounts: true,
    },
    omits: {
      'is-disabled':
        '`disabled` also writes `aria-disabled` and `tabIndex="-1"`',
    },
    ownProps: ['disabled'],
  },
  // A page link and the ellipsis each render the bare `<li>` around them, so
  // each converts in its `<li>`'s place. A link writes `tabIndex` before the
  // props it's given, and `active` writes `aria-current="page"` the same way.
  // Without an `href` it's a button, and writes `role="button"` too.
  'pagination-link': {
    ...BASE,
    target: 'Pagination.Link',
    tag: 'a',
    parent: { tag: 'li' },
    modifiers: {
      'is-current': {
        writes: [{ prop: 'active' }],
        needsAttr: { name: 'aria-current', value: 'page' },
      },
    },
    defaults: { tabIndex: '0', role: 'button' },
    namedDefaults: {
      by: ['href'],
      defaults: { tabIndex: '0' },
      what: 'an `href`',
      emptyCounts: true,
    },
    omits: {
      'is-disabled':
        '`disabled` also writes `aria-disabled` and `tabIndex="-1"`',
    },
    ownProps: ['color', 'textColor', 'bgColor', 'active', 'disabled'],
  },
  // It renders its own `…`, and keeps its class beside a `className` from
  // bestax-bulma 5.78.4 on; an older release writes the `className` in its
  // place.
  'pagination-ellipsis': {
    status: 'mapped',
    target: 'Pagination.Ellipsis',
    tag: 'span',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    parent: { tag: 'li' },
    rendersText: '\u2026',
    classNameSince: '5.78.4',
    ownProps: [],
  },
  // `Panel`'s `color` renders `has-text-<color>` as well as `is-<color>`, and it
  // has no text or background color prop. Its heading, tabs and block are
  // plain elements with their class, and take no helper props.
  panel: {
    ...BASE,
    target: 'Panel',
    tag: 'nav',
    as: ['nav', 'article', 'section', 'aside', 'div'],
    textColor: null,
    bgColor: null,
    omits: Object.fromEntries(
      COMPONENT_COLORS.map(color => [
        `is-${color}`,
        '`color` renders `has-text-<color>` on the panel as well',
      ])
    ),
    ownProps: ['as', 'color'],
  },
  'panel-heading': {
    status: 'mapped',
    target: 'Panel.Heading',
    tag: 'p',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    ownProps: [],
  },
  'panel-tabs': {
    status: 'mapped',
    target: 'Panel.Tabs',
    tag: 'p',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    ownProps: [],
  },
  'panel-block': {
    status: 'mapped',
    target: 'Panel.Block',
    tag: 'a',
    as: ['a', 'div', 'label'],
    textColor: null,
    bgColor: null,
    noHelpers: true,
    // `active` writes `aria-current="page"` unless the block has its own, the
    // way `Navbar.Item` does, so `is-active` converts only beside one and
    // stays a class otherwise.
    modifiers: {
      'is-active': {
        writes: [{ prop: 'active' }],
        needsAttr: { name: 'aria-current', value: 'page' },
      },
    },
    // The anchor attributes, and `rel`, reach only an <a>, and the label's
    // only a <label> (`STRIP_FROM_NON_ANCHOR` and `STRIP_FROM_NON_LABEL` in
    // bulma-ui's Panel.tsx).
    dropsAttr: Object.fromEntries([
      ...[
        'href',
        'target',
        'download',
        'hrefLang',
        'ping',
        'referrerPolicy',
        'media',
        'type',
        'rel',
      ].map(name => [name, { except: ['a'] }]),
      ...['htmlFor', 'form'].map(name => [name, { except: ['label'] }]),
    ]),
    ownProps: ['as', 'active'],
  },
  'panel-icon': todo(
    'Panel.Icon',
    'bestax `Panel.Icon` renders through `Icon`, which always writes an `aria-label`'
  ),
  // With no `Tabs.Content` among its children, `Tabs` renders `.tabs` around
  // them as given. It has no text or background color prop, and its `color`
  // is deprecated, since Bulma styles no colored tabs.
  tabs: {
    ...BASE,
    target: 'Tabs',
    tag: 'div',
    textColor: null,
    bgColor: null,
    modifiers: {
      ...tokens('is-', ['centered', 'right', 'left'], 'align'),
      ...tokens('is-', ['small', 'medium', 'large'], 'size'),
      ...flags({
        'is-fullwidth': 'isFullwidth',
        'is-boxed': 'boxed',
        'is-toggle': 'toggle',
        'is-toggle-rounded': 'rounded',
      }),
    },
    omits: Object.fromEntries(
      COMPONENT_COLORS.map(color => [
        `is-${color}`,
        '`color` is deprecated, since Bulma styles no colored tabs',
      ])
    ),
    providesContext: {
      what: 'passes its active tab to the tabs and panels inside it, and renders differently around a `Tabs.Content`',
      readBy: [
        'Tabs.Tab',
        'Tab',
        'Tabs.Content',
        'TabsContent',
        'Tabs.Content.Item',
        'TabsContent.Item',
        'TabContentItem',
      ],
    },
    ownProps: [
      'align',
      'size',
      'isFullwidth',
      'isFullWidth',
      'fullwidth',
      'boxed',
      'toggle',
      'rounded',
      'color',
      'value',
      'onChange',
      'defaultValue',
      'vertical',
      'side',
      'expanded',
    ],
  },

  // ---- Wrappers a component renders from a prop ---------------------------------
  // Each renders the wrapper with its own class and nothing else, so the
  // element folds only when it carries no attribute and no other class.
  'table-container': {
    status: 'fold',
    target: 'Table',
    tag: 'div',
    folds: [{ prop: 'isResponsive' }],
    namedFrom: ['aria-label', 'aria-labelledby'],
  },
  'fixed-grid': {
    status: 'fold',
    target: 'Grid',
    tag: 'div',
    folds: [{ prop: 'isFixed' }],
    modifiers: {
      ...numbers('has-', 12, 'fixedCols', '-cols'),
      ...Object.assign(
        {},
        ...SIZE_VIEWPORTS.map(viewport =>
          numbers(
            'has-',
            12,
            `fixedCols${viewportSuffix(viewport)}`,
            `-cols-${viewport}`
          )
        )
      ),
      'has-auto-count': set('fixedCols', 'auto'),
    },
  },

  // ---- Valid Bulma, left as markup ---------------------------------------------
  // The other sources emit these on purpose.
  help: plain('bestax renders `.help` only inside its form controls'),
  'panel-list': plain('nothing in bestax renders `.panel-list`'),
  label: plain('bestax renders `.label` only inside its form controls'),
  loader: plain(
    "bestax's `Loader` draws the same ring; swap it in by hand for its progressbar role and accessible name"
  ),
  'hero-buttons': plain(
    'a layout class inside `.hero`; bestax has no part for it'
  ),
  'hero-video': plain(
    'a layout class inside `.hero`; bestax has no part for it'
  ),
  'navbar-content': plain(
    'a layout class inside `.navbar`; bestax has no part for it'
  ),
  'navbar-tabs': plain(
    'a layout class inside `.navbar`; bestax has no part for it'
  ),
  'theme-dark': plain('a theme scope; bestax sets themes through `Theme`'),
  'theme-light': plain('a theme scope; bestax sets themes through `Theme`'),
  fa: plain("Font Awesome's own class, styled by Bulma inside `.icon`"),
};

function todo(target: string, why: string): RootEntry {
  return { status: 'todo', target, why };
}

function part(): RootEntry {
  return { status: 'todo', part: true };
}

function plain(why: string): RootEntry {
  return { status: 'plain', why };
}

/**
 * Elements found by where they sit rather than by a class, keyed by the root
 * of the list around them: a `<li>` whose nearest element is a `.menu-list`,
 * a `Menu.List`, or the bare `<ul>` nested in one of its items.
 */
export const PLACED: Readonly<Record<string, RootEntry>> = {
  // `Menu.Item` renders the `<li>` and the `<a>` inside it together. Its
  // helper props go on the `<a>`, so the `<li>`'s classes all stay classes.
  // `active` writes `aria-current="page"` on the `<a>` unless it has its own,
  // as `Pagination.Link`'s does. `icon` is its own prop too, so an element
  // with an `icon` attribute is refused rather than read as one.
  'menu-list': {
    ...BASE,
    target: 'Menu.Item',
    tag: 'li',
    textColor: null,
    bgColor: null,
    noHelpers: true,
    requiresChildren: true,
    absorbs: {
      tag: 'a',
      attributesOn: 'split',
      elementProps: ['id', 'title', 'role', 'tabIndex', 'style', 'data-testid'],
      modifiers: {
        'is-active': {
          writes: [{ prop: 'active' }],
          needsAttr: { name: 'aria-current', value: 'page' },
        },
      },
      after: { tag: 'ul', target: 'Menu.List' },
    },
    ownProps: ['as', 'active', 'icon'],
    passThrough: ['id', 'title', 'role', 'tabIndex', 'style', 'data-testid'],
  },
};

/**
 * Which root wins when an element carries two (`column box`) that fit its tag
 * alike: layout before surface, so the element keeps the role that decides
 * where it sits. A better fit beats a higher place here (`tagFit`): `Image`
 * takes a `<figure className="image container">`, which `Container` can't
 * render, and `Hero` a `<section className="hero container">`, whose tag is
 * its own and only reached through `as` by `Container`. The fit is to the
 * tag the element's classes make a root render, so `Image` with a ratio fits
 * a <figure> as its own and a <div> only through `as`. The other root stays
 * in `className`, which renders the same either way, and the element gets a
 * TODO naming its component.
 */
export const PRECEDENCE: readonly string[] = [
  'columns',
  'column',
  'grid',
  'cell',
  'container',
  'section',
  'hero',
  'hero-head',
  'hero-body',
  'hero-foot',
  'footer',
  'level',
  'level-left',
  'level-right',
  'level-item',
  'media',
  'media-left',
  'media-content',
  'media-right',
  // A part before a surface class, so the card around it still sees a part.
  'card',
  'card-header',
  'card-header-title',
  'card-header-icon',
  'card-image',
  'card-content',
  'card-footer',
  'card-footer-item',
  'navbar',
  'navbar-brand',
  'navbar-menu',
  'navbar-start',
  'navbar-end',
  'navbar-item',
  'navbar-dropdown',
  'navbar-divider',
  'field',
  'field-label',
  'field-body',
  'control',
  'input',
  'textarea',
  'buttons',
  'tags',
  'button',
  'tag',
  'delete',
  'progress',
  'table',
  'title',
  'subtitle',
  'notification',
  'box',
  'content',
  'block',
];

/**
 * Attributes every target types as a number, as React types them on any
 * element: a `tabIndex="0"` converts as `tabIndex={0}`.
 */
export const NUMBER_ATTRS: readonly string[] = ['tabIndex'];

/** The attributes an entry's target types as numbers. */
export function numberAttrsOf(entry: RootEntry): readonly string[] {
  return [...new Set([...NUMBER_ATTRS, ...(entry.numberAttrs ?? [])])];
}

/** Refs reach the element only through these targets. */
export const FORWARDS_REF: readonly string[] = [
  'Button',
  'Link',
  'Menu.Item',
  'Navbar',
  'Navbar.Item',
  'Control',
  'InputBase',
  'TextAreaBase',
  'SelectBase',
  'File',
];

/**
 * Plain tags bestax wraps, for an element with helper classes and no root
 * (`<p className="has-text-centered">` → `<Paragraph textAlign="centered">`).
 */
export const WRAPPERS: Readonly<Record<string, string>> = {
  p: 'Paragraph',
  span: 'Span',
  strong: 'Strong',
  em: 'Emphasis',
  code: 'Code',
  pre: 'Pre',
  a: 'Link',
  li: 'ListItem',
  ol: 'OrderedList',
  ul: 'UnorderedList',
  figure: 'Figure',
};

/** The wrappers' own props, as `ROOTS` lists them for the components. */
export const WRAPPER_OWN_PROPS: Readonly<Record<string, readonly string[]>> = {
  Paragraph: ['textColor', 'bgColor'],
  Span: ['textColor', 'bgColor'],
  Strong: ['textColor', 'bgColor'],
  Emphasis: ['textColor', 'bgColor'],
  Code: ['textColor', 'bgColor'],
  Pre: ['textColor', 'bgColor'],
  Link: ['as', 'textColor', 'bgColor', 'isActive'],
  ListItem: ['textColor', 'bgColor'],
  OrderedList: ['textColor', 'bgColor'],
  UnorderedList: ['textColor', 'bgColor'],
  Figure: ['textColor', 'bgColor'],
};

/**
 * Plain tags a bestax component renders as they are, with no class of its
 * own, that this source leaves as markup all the same: it converts a table's
 * `.table` and not the rows and cells inside it. Never read by the codemod.
 * The MCP lookup names the component for one of these, which would otherwise
 * say bestax has no component for the tag (#1236), and the index carries the
 * props each takes beside the helper props, read off its record.
 */
export const BY_HAND: Readonly<Record<string, string>> = {
  thead: 'Table.Thead',
  tbody: 'Table.Tbody',
  tfoot: 'Table.Tfoot',
  tr: 'Table.Tr',
  th: 'Table.Th',
  td: 'Table.Td',
};

/**
 * The bulma-social brand colors, the classes it adds to Bulma's `.button`,
 * across its majors: read off the stylesheet each publishes (`css/all.css`
 * in 2 and 3, `bin/bulma-social.css` in 1). Nothing here installs it, so a
 * brand a later release adds is missing until it is added here. The HTML
 * input reads them too, to name the per-brand stylesheets a page needs.
 */
export const BULMA_SOCIAL = [
  'apple',
  'bitbucket',
  'discord',
  'dropbox',
  'facebook',
  'flickr',
  'foursquare',
  'github',
  'gitlab',
  'instagram',
  'linkedin',
  'microsoft',
  'odnoklassniki',
  'openid',
  'pinterest',
  'reddit',
  'slack',
  'soundcloud',
  'tumblr',
  'twitch',
  'twitter',
  'vimeo',
  'vk',
  'x',
  'yahoo',
  'youtube',
];

/**
 * Classes no Bulma 1 rule matches that a page takes from another stylesheet
 * it loads, grouped by that stylesheet, each with what to do about them. The
 * codemod leaves a class it doesn't convert where it is, so it never reads
 * these; the MCP lookup does, for a class Bulma 1's stylesheet lacks, which
 * it would otherwise call a class nothing styles (#1236). A `glyph` group's
 * classes name an icon font's glyph, which bestax `Icon` writes from props.
 */
export const ELSEWHERE: ReadonlyArray<{
  readonly why: string;
  readonly match: RegExp;
  readonly glyph?: boolean;
}> = [
  {
    why: "a Font Awesome class: Font Awesome's own stylesheet styles it, not Bulma's, so keep loading Font Awesome (the bestax-migrate skill's `html-asset:font-awesome` says how). bestax `Icon` writes these classes from its props, on the <i> it renders inside a `.icon`",
    match: /^(?:fa|fa[srbldt]|fa-[a-z0-9]+(?:-[a-z0-9]+)*|svg-inline--fa)$/,
    glyph: true,
  },
  {
    why: 'a Material Design Icons class: its own stylesheet styles it, not Bulma\'s, so keep loading it. bestax `Icon` writes these classes from its props, with `library="mdi"`, on the <i> it renders inside a `.icon`',
    match: /^mdi(?:-[a-z0-9]+)*$/,
    glyph: true,
  },
  {
    why: "a bulma-social class, a Bulma extension's brand color for Bulma's `.button`, which bestax's `Button` renders: keep loading bulma-social and keep the class on `Button` in `className`, since bestax has no component for it (the bestax-migrate skill's `html-asset:bulma-extension` has the recipe)",
    match: new RegExp(`^is-(?:${BULMA_SOCIAL.join('|')}|animated)$`),
  },
  {
    why: "a bulma-social helper, a Bulma extension's text or background color in a brand's color, with `-dark` and `-light` for its shades: keep loading bulma-social and keep the class in `className` on the element that has it, since bestax has no prop for it (the bestax-migrate skill's `html-asset:bulma-extension` has the recipe, and the brand's own stylesheet holds it)",
    match: new RegExp(
      `^has-(?:text|background)-(?:${BULMA_SOCIAL.join('|')})(?:-dark|-light)?$`
    ),
  },
  {
    why: "a bulma-carousel class, a Bulma extension bestax's `Carousel` does the job of (the bestax-migrate skill's `html-asset:bulma-extension` says how). Once the page stops loading bulma-carousel nothing styles it: `is-covered`'s `object-fit: cover` on a slide's image goes in the app's own CSS",
    match:
      /^(?:has-carousel|hero-carousel|is-background|is-covered|slider-(?:container|item|navigation-next|navigation-previous|page|pagination)|video-container)$/,
  },
];

/**
 * Every class Bulma 0.9.4's compiled stylesheet has and v1's does not, read
 * off the two with the class walk `e2e/bulma-classes-vocabulary.test.ts`
 * uses. Under v1 these style nothing: the tiles, `.columns.is-variable`,
 * `.heading`, `.number`, `is-marginless` and `is-paddingless` (v1 spells the
 * last two `marginless` and `paddingless`). That test holds each one absent
 * from the v1 stylesheet bestax depends on; the 0.9 half was read from its
 * published package, which nothing here installs.
 */
export const REMOVED_IN_V1: readonly string[] = [
  'heading',
  'is-ancestor',
  'is-child',
  'is-marginless',
  'is-paddingless',
  'is-parent',
  'is-variable',
  'is-vertical',
  'number',
  'tile',
];

/**
 * Bulma 0.9 classes v1 dropped, with what replaced them. The tiles'
 * modifiers have no entry: Bulma 0.9 styled them only beside `tile`, whose
 * entry flags the element. `heading` and `number` are common names outside
 * Bulma too (a code highlighter's `token number`), so their messages leave
 * room for a rule the project has, and the `heading` one otherwise says what
 * the library sources' `flagDroppedHeading` says.
 */
export const LEGACY_09: Readonly<Record<string, string>> = {
  tile: 'Bulma v1 removed tiles; rebuild the layout with `Grid` and `Cell` (see the Bulma 0.9 to 1 guide)',
  heading:
    'Bulma v1 dropped the `.heading` styles, so unless the project\'s own CSS gives `heading` a rule, it styles nothing now; restyle it with bestax helpers (e.g. `<Paragraph textSize="7" textTransform="uppercase" textWeight="semibold" mb="1">`) or a `.heading` rule of your own',
  number:
    "Bulma v1 dropped `.number`, Bulma 0.9's rounded badge, so unless the project's own CSS gives `number` a rule (a code highlighter's does for `token number`), it styles nothing now; if the element needs that badge, give it a rule of your own",
  'is-variable':
    "Bulma v1 removed `is-variable`, so it styles nothing now; drop it, since v1's `is-0` to `is-8` set the gap of a `.columns` without it (bestax `Columns` writes them from its `gap` prop)",
  'is-marginless':
    'Bulma v1 removed `is-marginless`, so it styles nothing now; write v1\'s `m-0` in its place, or `m="0"` on a bestax component. The codemod does that itself wherever the element converts',
  'is-paddingless':
    'Bulma v1 removed `is-paddingless`, so it styles nothing now; write v1\'s `p-0` in its place, or `p="0"` on a bestax component. The codemod does that itself wherever the element converts',
};

/**
 * Bulma 0.9 helpers v1 removed whose job a v1 helper does, with that helper.
 * Each is a helper token for the v1 helper's prop, so wherever its element
 * converts it becomes that prop, which renders the v1 class in its place:
 * the conversion here that changes a class, since the class it replaces
 * styles nothing under v1. Where its element stays markup, or the prop is
 * not written, it gets its `LEGACY_09` TODO instead.
 */
export const REPLACED_IN_V1: Readonly<Record<string, string>> = {
  'is-marginless': 'm-0',
  'is-paddingless': 'p-0',
};

// ---- Helper classes -----------------------------------------------------------

/**
 * `text-color` and `background` resolve to a per-target prop (`RootEntry`'s
 * `textColor`/`bgColor`); `flex-container` only renders beside a flex
 * `display`; `display` cannot mix a base value with per-viewport ones. In
 * `gap`, `position` and `overflow`, one prop decides what another renders:
 * a `gap` drops `gapless`, a `pos` drops `relative`, and beside an axis prop
 * `overflow` is written per axis.
 */
export type HelperGroup =
  | 'text-color'
  | 'background'
  | 'spacing'
  | 'gap'
  | 'typography'
  | 'display'
  | 'visibility'
  | 'flex-container'
  | 'flex-item'
  | 'position'
  | 'overflow'
  | 'other';

export interface HelperToken {
  readonly group: HelperGroup;
  readonly write: PropWrite;
  /**
   * A second prop the class needs beside `write`, which it converts only
   * with (a color shade's `colorShade` beside its color).
   */
  readonly also?: PropWrite;
}

function helperTokens(
  group: HelperGroup,
  prefix: string,
  values: readonly string[],
  prop: string,
  suffix = ''
): Array<[string, HelperToken]> {
  return values.map(value => [
    `${prefix}${value}${suffix}`,
    { group, write: { prop, value } },
  ]);
}

function helperPerViewport(
  group: HelperGroup,
  prefix: string,
  values: readonly string[],
  prop: string,
  viewports: readonly string[]
): Array<[string, HelperToken]> {
  return viewports.flatMap(viewport =>
    helperTokens(
      group,
      prefix,
      values,
      `${prop}${viewportSuffix(viewport)}`,
      `-${viewport}`
    )
  );
}

function helperFlag(
  group: HelperGroup,
  token: string,
  prop: string
): [string, HelperToken] {
  return [token, { group, write: { prop } }];
}

/** The color helpers also take the two CSS keywords. */
const HELPER_COLORS = [...COLORS, 'inherit', 'current'];

/**
 * The colors Bulma writes shade helpers for: its own palette, but `text`,
 * which bestax's color props don't take.
 */
const SHADED_COLORS = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
  'black',
  'white',
  'light',
  'dark',
] as const;

/**
 * `has-text-{color}-{shade}` → the color prop and `colorShade`, which render
 * it together; `has-background-…` the same with `backgroundColorShade`. The
 * color prop is a placeholder the planner swaps for the target's own, as for
 * the plain color helpers. A class with no single shade to write (`-100`,
 * `-30-invert`) is not one of these, and stays a class.
 */
function shadeTokens(
  group: 'text-color' | 'background',
  prefix: string,
  prop: string,
  shadeProp: string
): Array<[string, HelperToken]> {
  return SHADED_COLORS.flatMap(color =>
    COLOR_SHADES.map((shade): [string, HelperToken] => [
      `${prefix}${color}-${shade}`,
      {
        group,
        write: { prop, value: color },
        also: { prop: shadeProp, value: shade },
      },
    ])
  );
}

const SPACING_PROPS = [
  'm',
  'mt',
  'mr',
  'mb',
  'ml',
  'mx',
  'my',
  'p',
  'pt',
  'pr',
  'pb',
  'pl',
  'px',
  'py',
] as const;

export const HELPER_TOKENS: ReadonlyMap<string, HelperToken> = new Map([
  // Colors: the prop is a placeholder the planner swaps for the target's own.
  ...helperTokens('text-color', 'has-text-', HELPER_COLORS, 'textColor'),
  ...helperTokens('background', 'has-background-', HELPER_COLORS, 'bgColor'),
  ...shadeTokens('text-color', 'has-text-', 'textColor', 'colorShade'),
  ...shadeTokens(
    'background',
    'has-background-',
    'bgColor',
    'backgroundColorShade'
  ),
  ...SPACING_PROPS.flatMap(prop =>
    helperTokens('spacing', `${prop}-`, SIZES, prop)
  ),
  // Bulma 0.9's, as the v1 helper that replaced each (`REPLACED_IN_V1`).
  ['is-marginless', { group: 'spacing', write: { prop: 'm', value: '0' } }],
  ['is-paddingless', { group: 'spacing', write: { prop: 'p', value: '0' } }],
  ...helperTokens('typography', 'is-size-', TEXT_SIZES, 'textSize'),
  ...helperPerViewport(
    'typography',
    'is-size-',
    TEXT_SIZES,
    'textSize',
    SIZE_VIEWPORTS
  ),
  ...helperTokens('typography', 'has-text-', ALIGNMENTS, 'textAlign'),
  ...helperPerViewport(
    'typography',
    'has-text-',
    ALIGNMENTS,
    'textAlign',
    SIZE_VIEWPORTS
  ),
  ...helperTokens('typography', 'is-', TEXT_TRANSFORMS, 'textTransform'),
  ...helperTokens('typography', 'has-text-weight-', TEXT_WEIGHTS, 'textWeight'),
  ...helperTokens('typography', 'is-family-', FONT_FAMILIES, 'fontFamily'),
  ...helperTokens('display', 'is-', DISPLAYS, 'display'),
  ...helperPerViewport('display', 'is-', DISPLAYS, 'display', VIEWPORTS),
  // `is-hidden` is a visibility, not a display: bestax drops a base
  // `display` whenever a per-viewport one is set, and would lose it.
  ...helperTokens(
    'visibility',
    'is-',
    ['hidden', 'invisible', 'sr-only'],
    'visibility'
  ),
  ...helperPerViewport(
    'visibility',
    'is-',
    ['hidden', 'invisible'],
    'visibility',
    VIEWPORTS
  ),
  ...helperTokens(
    'flex-container',
    'is-flex-direction-',
    FLEX_DIRECTIONS,
    'flexDirection'
  ),
  ...helperTokens('flex-container', 'is-flex-wrap-', FLEX_WRAPS, 'flexWrap'),
  ...helperTokens(
    'flex-container',
    'is-justify-content-',
    JUSTIFY_CONTENTS,
    'justifyContent'
  ),
  ...helperTokens(
    'flex-container',
    'is-align-content-',
    ALIGN_CONTENTS,
    'alignContent'
  ),
  ...helperTokens(
    'flex-container',
    'is-align-items-',
    ALIGN_ITEMS,
    'alignItems'
  ),
  ...helperTokens('flex-item', 'is-align-self-', ALIGN_SELFS, 'alignSelf'),
  ...helperTokens('flex-item', 'is-flex-grow-', FLEX_GROW_SHRINK, 'flexGrow'),
  ...helperTokens(
    'flex-item',
    'is-flex-shrink-',
    FLEX_GROW_SHRINK,
    'flexShrink'
  ),
  ...helperTokens('gap', 'is-gap-', GAPS, 'gap'),
  ...helperTokens('gap', 'is-column-gap-', GAPS, 'columnGap'),
  ...helperTokens('gap', 'is-row-gap-', GAPS, 'rowGap'),
  helperFlag('gap', 'is-gapless', 'gapless'),
  ...helperTokens('position', 'is-position-', POSITIONS, 'pos'),
  helperFlag('position', 'is-relative', 'relative'),
  [
    'is-clipped',
    { group: 'overflow', write: { prop: 'overflow', value: 'clipped' } },
  ],
  ...helperTokens('overflow', 'is-overflow-', AXIS_OVERFLOWS, 'overflow'),
  ...helperTokens('overflow', 'is-overflow-x-', AXIS_OVERFLOWS, 'overflowX'),
  ...helperTokens('overflow', 'is-overflow-y-', AXIS_OVERFLOWS, 'overflowY'),
  ...helperTokens('other', 'is-pulled-', ['left', 'right'], 'float'),
  helperFlag('other', 'is-overlay', 'overlay'),
  [
    'is-unselectable',
    { group: 'other', write: { prop: 'interaction', value: 'unselectable' } },
  ],
  [
    'is-clickable',
    { group: 'other', write: { prop: 'interaction', value: 'clickable' } },
  ],
  [
    'is-radiusless',
    { group: 'other', write: { prop: 'radius', value: 'radiusless' } },
  ],
  ...helperTokens(
    'other',
    'has-radius-',
    RADII.filter(radius => radius !== 'radiusless'),
    'radius'
  ),
  [
    'is-shadowless',
    { group: 'other', write: { prop: 'shadow', value: 'shadowless' } },
  ],
  ...helperTokens('other', 'is-', ['mobile', 'narrow'], 'responsive'),
  helperFlag('other', 'is-skeleton', 'skeleton'),
  helperFlag('other', 'is-clearfix', 'clearfix'),
  ...helperTokens('other', 'is-aspect-ratio-', ASPECT_RATIOS, 'aspectRatio'),
]);

/** Every helper prop name, for the attribute-collision check. */
export const HELPER_PROPS: ReadonlySet<string> = new Set([
  'color',
  'backgroundColor',
  'textColor',
  'bgColor',
  'colorShade',
  'backgroundColorShade',
  'viewport',
  ...[...HELPER_TOKENS.values()].map(token => token.write.prop),
]);

// ---- Classes that stay classes ----------------------------------------------------

/**
 * Bulma classes this source never turns into a prop, grouped by why. Any
 * class not named above stays in `className` anyway; this list exists so
 * every class in Bulma's stylesheet is accounted for, and a Bulma release
 * that adds one fails a test until someone decides what it is.
 */
export const PASSTHROUGH: ReadonlyArray<{
  readonly why: string;
  readonly match: RegExp;
}> = [
  {
    why: 'a color shade with no single shade for `colorShade` or `backgroundColorShade` to write (`-100`, or one with `-invert` on the end), a shade of the `text` color, a scheme color or a palette',
    match:
      /^(?:has-(?:text|background)-[a-z]+(?:-[a-z]+)?-(?:\d{2,3}|invert|light|dark|soft|bold|on-scheme)(?:-invert)?|has-(?:text|background)-text|has-background|is-palette-[a-z]+|is-(?:bold|soft))$/,
  },
  {
    why: "a breakpoint bestax's per-viewport props do not cover",
    match: /-(?:touch|tablet-only|desktop-only|widescreen-only)$/,
  },
  {
    why: 'a Grid or Cell class, which converts only on its own `.grid` or `.cell`, and only where bestax has a prop for it',
    // `is-row-gap-*` is a gap helper.
    match: /^(?:is-(?:col|row)-(?!gap-).+|is-auto-fill)$/,
  },
  {
    why: 'a `.fixed-grid` column count, which converts only on its own `.fixed-grid`',
    match: /^(?:has-\d+-cols(?:-.+)?|has-auto-count)$/,
  },
  {
    why: 'an `.image` modifier, which converts only on its own `.image`, and only where bestax has a prop for it',
    match: /^(?:is-\d+by\d+|is-\d+x\d+|is-square|has-ratio)$/,
  },
  {
    why: 'a Bulma helper with no bestax prop',
    match:
      /^(?:is-display-.+|is-visibility-.+|is-float-.+|is-clear-.+|has-text-weight-extrabold|is-align-content-(?:baseline|start|end)|is-align-items-self-(?:start|end)|is-offset-0(?:-[a-z]+)?)$/,
  },
  {
    why: 'Bulma\'s other name for `m-0` or `p-0`, with the same rule; bestax writes that rule as `m="0"` or `p="0"`, which renders `m-0` or `p-0`, so the class stays as it is',
    match: /^(?:marginless|paddingless)$/,
  },
  {
    why: 'a `.breadcrumb` separator, which converts only on its own `.breadcrumb`',
    match: /^has-[a-z]+-separator$/,
  },
  {
    why: "`.select`'s `is-multiple`, which converts only on its own `.select`, around a `<select multiple>`",
    match: /^is-multiple$/,
  },
  {
    why: 'a modifier of markup this source leaves alone, or one bestax has no prop for',
    match:
      /^(?:has-addons-.+|has-dropdown(?:-up)?|has-fixed-size|has-icons-(?:left|right)|has-name|has-(?:spaced-)?navbar-fixed-(?:top|bottom)(?:-desktop)?|has-shadow|is-arrowless|is-boxed|is-center|is-current|is-delete|is-disabled|is-empty|is-expanded|is-fixed-(?:top|bottom)(?:-desktop)?|is-flexible|is-grouped(?:-.+)?|is-halfheight|is-horizontal|is-left|is-(?:lower|upper)-(?:alpha|roman)|is-responsive|is-selected|is-tab|is-toggle(?:-rounded)?|is-transparent|is-up|is-wrapped)$/,
  },
];

/**
 * Why a class stays a class. Consult it only for a class nothing above
 * converts: a modifier converts on its own root and nowhere else, so the same
 * class can be both (`is-narrow-touch` is a Column prop, and a breakpoint
 * bestax has no prop for on anything else).
 */
export function passthroughReason(token: string): string | undefined {
  return PASSTHROUGH.find(group => group.match.test(token))?.why;
}

// ---- Lookups ------------------------------------------------------------------

/*
 * Class tokens and tags come from the app's markup, and the tables above are
 * plain objects: `ROOTS.toString` is `Object.prototype.toString`. Every lookup
 * by an app-supplied key goes through these, which read own properties only.
 */

function own<T>(
  record: Readonly<Record<string, T>>,
  key: string
): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

/** The table's entry for a class. */
export function rootFor(token: string): RootEntry | undefined {
  return own(ROOTS, token);
}

/** The entry for an element found by the root of the list around it. */
export function placedFor(list: string): RootEntry | undefined {
  return own(PLACED, list);
}

/**
 * A class that decides what its element is, for a TODO: a root the table
 * converts or a family's outermost class. Parts and `plain` roots are not.
 */
export function flaggableRoot(token: string): RootEntry | undefined {
  const entry = rootFor(token);
  return entry && entry.status !== 'plain' && !entry.part ? entry : undefined;
}

/** A root's modifier for a class. */
export function modifierFor(
  entry: RootEntry,
  token: string
): Modifier | undefined {
  return entry.modifiers ? own(entry.modifiers, token) : undefined;
}

/** Whether a root takes a class as a modifier, or omits it on purpose. */
export function modifiesRoot(entry: RootEntry, token: string): boolean {
  return (
    modifierFor(entry, token) !== undefined ||
    (entry.omits !== undefined && own(entry.omits, token) !== undefined)
  );
}

/**
 * Each class a root with `modifiersNeedRoot` takes or omits, to that root:
 * the first in table order where two share one, as a scan would find. Built
 * on first use, since the planner asks for every class of every element.
 */
let neededRoots: Map<string, string> | undefined;

function collectNeededRoots(): Map<string, string> {
  const needed = new Map<string, string>();
  for (const [root, entry] of Object.entries(ROOTS)) {
    if (!entry.modifiersNeedRoot) continue;
    for (const table of [entry.modifiers, entry.omits]) {
      for (const [token, value] of Object.entries(table ?? {})) {
        if (value !== undefined && !needed.has(token)) needed.set(token, root);
      }
    }
  }
  return needed;
}

/** The root a class modifies when Bulma styles it only on that root. */
export function rootItNeeds(token: string): string | undefined {
  neededRoots ??= collectNeededRoots();
  return neededRoots.get(token);
}

/** What replaced a Bulma 0.9 class v1 removed. */
export function legacyHint(token: string): string | undefined {
  return own(LEGACY_09, token);
}

/** The v1 helper a removed Bulma 0.9 helper converts as. */
export function replacedBy(token: string): string | undefined {
  return own(REPLACED_IN_V1, token);
}

/** The bestax wrapper for a plain tag. */
export function wrapperFor(tag: string): string | undefined {
  return own(WRAPPERS, tag);
}

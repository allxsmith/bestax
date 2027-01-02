// The spec format. One file per catalog component in specs/, default-exporting kit({...}).
import type { ElementType, ReactNode } from 'react';
export type V = Record<string, string>;
type Sel = string | ((root: Element) => Element | null);
/** What a set's `code` gets to work with: its Figma properties, each put where the code has it. */
export interface CodeProps {
  /** A TEXT property. `unless` is the prop's default: while the text still says that, the prop is left out. */
  text: (name: string, unless?: string) => string;
  /** A TEXT property that is a number in code. */
  number: (name: string, unless?: number) => number;
  /** A TEXT property that is a date or a time in code, or a `list` of them. */
  date: (name: string, list?: boolean) => string;
  /** An INSTANCE_SWAP property, as the name of its icon. `unless` is the icon the component has on its own. */
  icon: (name: string, unless?: string) => string;
  /** A SLOT property. */
  slot: (name: string) => ReactNode;
  /** A SLOT property that only holds other components of the kit, such as the steps of Steps: Dev Mode shows their code. */
  parts: (name: string) => ReactNode;
  /** Whether a BOOLEAN property is on. */
  on: (name: string) => boolean;
  /** Names properties that no code stands for. Gives no props, so a `code` can return it. */
  none: (...names: string[]) => Record<string, never>;
}
/** The `code` of a date or time picker's closed field: the dates its texts show once it is filled, else its placeholder, and its two icons where they are not its own. */
export const pickerCode =
  (icon: string, ...texts: string[]) =>
  (v: V, p: CodeProps) => {
    const filled = v.state === 'filled',
      busy = v.state === 'loading',
      dates = texts.map(t => p.date(t));
    return {
      placeholder: filled ? undefined : p.text(texts[0]),
      defaultValue: filled ? (dates.length > 1 ? dates : dates[0]) : undefined,
      iconLeftName: p.on('hasIconLeft') ? p.icon('iconLeft', icon) : '',
      triggerIcon: busy || p.on('triggerIcon'),
      triggerIconName:
        !busy && p.on('triggerIcon')
          ? p.icon('triggerIconName', 'chevron-down')
          : undefined,
    };
  };
export interface KitSet {
  /** Figma name, e.g. 'Elements/Button/Solid'. Never rename one that is published. */
  name: string;
  /** The React component this stands for, so the same component inside another one becomes an instance. */
  of?: ElementType | ElementType[];
  /** When several sets share one component: which props this one covers. */
  when?: (props: any, el: Element) => boolean;
  /** The element to treat as the component when it is not the component's root, e.g. 'input.input'. */
  at?: string;
  /** Variant axes: React prop names and values. First value of each is the default. 'true'/'false' makes a toggle. */
  axes?: Record<string, readonly (string | boolean | number)[]>;
  /** The axis laid out as columns. Default: the last one. */
  cols?: string;
  render: (v: V) => ReactNode;
  /** Width of the box a block-level component is rendered in. Omit for one that hugs its content. */
  width?: number | ((v: V) => number);
  /** Root element, given the mount node. Default: its first element child. */
  root?: (host: HTMLElement) => Element | null;
  /** Mount one variant at a time (portals, page-level overlays). */
  solo?: boolean;
  /** Runs after mounting, e.g. to open a menu. */
  act?: (host: HTMLElement, v: V) => void | Promise<void>;
  /** Pseudo-classes to force: { 'a.navbar-item': ['hover'] }. */
  force?: (v: V) => Record<string, string[]> | undefined;
  /** Keep focus where the component put it. By default it is dropped before drawing. */
  keepFocus?: boolean;
  /** TEXT properties: prop name to selector (':root' for the component itself). */
  text?: Record<string, Sel>;
  /** BOOLEAN properties. The part must be rendered in every variant; `def` is the default. */
  show?: Record<string, Sel | { sel: Sel; def: boolean }>;
  /** INSTANCE_SWAP properties on Font Awesome icons. */
  swap?: Record<string, Sel>;
  /** SLOT properties: areas a designer fills. */
  slots?: Record<string, Sel>;
  /** Layer names by selector, when the class name reads badly. */
  names?: Record<string, string>;
  /** Extra mapping from React props to variant values, for instances. */
  toVariant?: (props: any, el: Element) => Partial<V>;
  /** Background of the variant board: a Semantic variable. Default surface/body. */
  board?: string;
  /** Extra time to settle, in ms (charts). */
  settle?: number;
  /** Trims the box an instance takes, top right bottom left, for a component with negative margins such as Columns. */
  inset?: (el: Element) => [number, number, number, number];
  /** The component draws an svg of its own, so an svg in it does not mean someone passed a custom icon. */
  ownSvg?: boolean;
  description?: string;
  /**
   * The code Dev Mode shows for this set (code-connect.mjs). Leave it out when the element `render` draws says it all.
   * A string: nobody writes this part in code, and why. A function: the element a developer writes, or only the props
   * that differ from the rendered element's (`undefined` takes one out).
   */
  code?: string | ((v: V, p: CodeProps) => ReactNode | Record<string, unknown>);
  /** false keeps the parts inside out of the property panel, for a set made of many copies such as a calendar's days. */
  expose?: boolean;
  gap?: number;
  /** Space around the variants in the set, 40 by default. More when an open panel hangs past its trigger. */
  pad?: number;
}
export interface KitSpec {
  /** Catalog name. */
  name: string;
  group: string;
  sets: KitSet[];
  /** Compositions of kit components, drawn once light and once dark on the page. */
  examples?: {
    title: string;
    note?: string;
    width?: number;
    render: () => ReactNode;
    act?: KitSet['act'];
    /** where it stands in its panel, when lib/arrange.ts picks the wrong place */ place?:
      'fill' | 'center' | 'start';
  }[];
  /** Whole frames for the page: foundations, patterns, template screens. Each is drawn light, and dark beside it. */
  screens?: {
    name: string;
    width: number;
    /** least height */ height?: number;
    /** its parts share the room when the frame gets another width */ fluid?: boolean;
    /** false draws light only */ dark?: boolean;
    render: () => ReactNode;
    act?: KitSet['act'];
    settle?: number;
    /** extra CSS for this screen */ css?: string;
  }[];
  /** The Figma page, when it is not called like the spec. */
  page?: string;
  docs?: {
    summary?: string;
    anatomy?: [string, string][];
    usage?: string[];
    dos?: string[];
    donts?: string[];
    states?: string[];
    a11y?: string[];
    props?: string[];
  };
}
export const kit = (s: KitSpec) => s;
/** Props for the shared 'state' axis. */
export const state = (s?: string) => ({
  isHovered: s === 'hovered' || undefined,
  isFocused: s === 'focused' || undefined,
  isActive: s === 'active' || undefined,
  isDisabled: s === 'disabled' || undefined,
  isLoading: s === 'loading' || undefined,
});
/** A variant value as the prop: 'default' is undefined, 'true' and 'false' are booleans. */
export const val = (x?: string): any =>
  x === undefined || x === 'default'
    ? undefined
    : x === 'true'
      ? true
      : x === 'false'
        ? undefined
        : x;
export const COLORS = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
] as const;

import React, { createContext, useContext, ReactNode } from 'react';
import type {
  CodeBlockHighlighter,
  CodeBlockTokenize,
} from '../components/CodeBlock';

/** Supported icon library identifiers. */
type IconLibrary = 'fa' | 'mdi' | 'ion' | 'material-icons' | 'material-symbols';

/**
 * Shape of the configuration context value.
 */
export interface ConfigContextProps {
  /** Prefix applied to all Bulma class names. */
  classPrefix?: string;
  /** Default icon library for Icon components. */
  iconLibrary?: IconLibrary;
  /** Where portaled content goes when it has no target of its own. */
  portalContainer?: string | HTMLElement;
  /** Default highlighter for CodeBlock components. */
  codeHighlighter?: CodeBlockHighlighter | CodeBlockTokenize;
}

const ConfigContext = createContext<ConfigContextProps>({});

/**
 * Hook to access the bulma-ui configuration context.
 *
 * @function
 * @returns {ConfigContextProps} The current configuration values.
 */
export const useConfig = () => useContext(ConfigContext);

/**
 * Props for the ConfigProvider component.
 */
export interface ConfigProviderProps {
  /** Child components to receive configuration. */
  children: ReactNode;
  /** Prefix applied to all Bulma class names. */
  classPrefix?: string;
  /** Default icon library for Icon components. */
  iconLibrary?: IconLibrary;
  /**
   * Where portaled content goes when it has no target of its own: what a
   * `Portal` without a `container` renders, and what the library's components
   * portal, such as Popover's `appendToBody` panel, a `Modal` with `portal`
   * set to `true`, or a `Toast`. An element, or a `document.querySelector`
   * selector. Unset, or a selector that matches nothing, that content goes to
   * `document.body`, except a popup, such as Popover's panel or a picker's,
   * opened inside an overlay that takes its popups. A `Modal`, a `Dialog`
   * and a `Command.Dialog` do, so screen readers that honor their
   * `aria-modal` reach the popup, and so does AppFrame's nav while it's a
   * drawer, so the popup shows above it. A `Sidebar` doesn't, so Popover's
   * or a picker's panel opened in an open one renders under it. Set, it
   * takes those popups too, which is how one in a `Sidebar` shows above it:
   * point it at an element of your own outside the sidebar that stacks above
   * it. A target a component is given, such as a `Toast`'s `container`,
   * still wins, and nothing portals that would otherwise render in place.
   *
   * The overlays and panels this moves are `position: fixed`, so pick an
   * element with no ancestor that has a `transform`, `filter`,
   * `backdrop-filter`, `perspective`, `will-change: transform`, or a
   * `contain` that includes `paint` or `layout`. That ancestor becomes their
   * containing block, and they cover or line up against it instead of the
   * viewport. An ancestor that starts a stacking context, with a `z-index` or
   * `isolation: isolate`, keeps them inside it, under anything the page
   * stacks above it. `NotificationContainer`'s status region moves too, so
   * this also decides where its announcements come from, and an `aria-hidden`
   * ancestor silences them.
   *
   * A selector can't find an element inside a shadow root, so pass the
   * element itself there, held in state from a ref callback. Content that
   * portals before the element is set goes to `document.body` and moves when
   * it is, which remounts it, as `Portal`'s `container` describes.
   */
  portalContainer?: string | HTMLElement;
  /**
   * The highlighter every `CodeBlock` inside uses when it isn't given one of
   * its own: an object with a `tokenize` function and an optional `load`, or
   * the `tokenize` function on its own. A block's `highlighter` wins, and its
   * `null` renders plain text. Unset, code renders plain. bestax ships no
   * highlighter: the CodeBlock docs build one on Prism and one on Shiki. Pass
   * one that stays the same from render to render, defined at module scope
   * or in a `useMemo`: a block remembers the lines it tokenized, and the
   * languages it loaded, only while it's the same highlighter, so a
   * `tokenize` written inline tokenizes the whole code, and tries `load`
   * again, every render. A plain object is the same while its `tokenize` is,
   * and a class instance is its own: another instance of the class starts
   * over.
   */
  codeHighlighter?: CodeBlockHighlighter | CodeBlockTokenize;
}

/**
 * ConfigProvider injects configuration into all child components via React context.
 *
 * A nested provider replaces the outer one's settings rather than adding to
 * them, so inside it any setting it leaves out is back to its default.
 *
 * @function
 * @param {ConfigProviderProps} props - Provider props.
 * @returns {JSX.Element} The context provider wrapping children.
 *
 * @example
 * <ConfigProvider classPrefix="my-" iconLibrary="mdi">
 *   <App />
 * </ConfigProvider>
 */
export const ConfigProvider: React.FC<ConfigProviderProps> = ({
  classPrefix,
  iconLibrary,
  portalContainer,
  codeHighlighter,
  children,
}) => {
  return (
    <ConfigContext.Provider
      value={{ classPrefix, iconLibrary, portalContainer, codeHighlighter }}
    >
      {children}
    </ConfigContext.Provider>
  );
};

/**
 * Utility hook to get the configured class prefix string.
 *
 * @function
 * @returns {string} The class prefix, or empty string if none configured.
 */
export const useClassPrefix = () => {
  const { classPrefix } = useConfig();
  return classPrefix || '';
};

/**
 * Hook that returns a function to prefix a class name with the configured prefix.
 *
 * @function
 * @returns {(className: string) => string} A function that applies the class prefix.
 */
export const usePrefixedClass = () => {
  const { classPrefix } = useConfig();
  return (className: string) =>
    classPrefix ? `${classPrefix}${className}` : className;
};

/**
 * Hook to get the default icon library from configuration.
 *
 * @function
 * @returns {IconLibrary | undefined} The configured icon library, or undefined.
 */
export const useIconLibrary = () => {
  const { iconLibrary } = useConfig();
  return iconLibrary;
};

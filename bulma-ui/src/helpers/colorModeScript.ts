// Keep this module free of React. The build marks a module that imports it
// `'use client'`, and a Server Component can't call a function from one.
import { themeAttributeNames } from './themeAttributes';

/** What the visitor picks: a light or a dark page, or whichever the OS is set to. */
export type ColorMode = 'light' | 'dark' | 'system';

/** Which of Bulma's two schemes is on screen. */
export type ColorScheme = 'light' | 'dark';

/** The `localStorage` key a choice is saved under when `storageKey` doesn't say. */
export const defaultColorModeKey = 'theme';

/** Options for getColorModeScript. */
export interface ColorModeScriptOptions {
  /**
   * The `localStorage` key the choice is saved under. Pass the same one to
   * `useColorMode`, `ColorModeToggle` and `ColorModeSwitch`: a script that
   * reads another key finds nothing, and the page flashes.
   * @defaultValue 'theme'
   */
  storageKey?: string;
  /**
   * The `classPrefix` your `ConfigProvider` sets. The script runs outside
   * React, so it can't read it from there. With one, it also writes the
   * attribute a prefixed stylesheet reads, such as `data-bestax-theme`.
   */
  classPrefix?: string;
}

/**
 * A value as a JavaScript literal that's safe in an inline `<script>`. JSON
 * quotes it, and `<`, `>` and `&` are escaped so no value can close the tag
 * or open a comment. The two line separators end a line in older engines.
 */
const literal = (value: unknown) =>
  JSON.stringify(value).replace(
    /[<>&\u2028\u2029]/g,
    character => `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`
  );

/**
 * Returns the script that puts a visitor's saved light, dark or system choice on `<html>` before the first paint, so the page never flashes the other scheme.
 *
 * It returns JavaScript, not a `<script>` tag. Put it inline in the `<head>`,
 * in a plain `<script>`: a `type="module"`, `async` or `defer` one runs too
 * late. It's the same string for the same options, so a build can hash it for
 * a Content-Security-Policy, and the options are escaped, so none of them can
 * end the script or its tag. A Server Component, a Vite plugin or a build
 * script can call it.
 *
 * A saved `system` takes off a scheme the page pins on `<html>`, so Bulma
 * follows the OS. With nothing saved, or with storage blocked, the script
 * leaves `<html>` alone, pin and all.
 *
 * @function getColorModeScript
 * @param options - The storage key and the class prefix, when they aren't the defaults.
 * @returns The script's source.
 *
 * @example
 * <script dangerouslySetInnerHTML={{ __html: getColorModeScript() }} />
 */
export function getColorModeScript({
  storageKey = defaultColorModeKey,
  classPrefix = '',
}: ColorModeScriptOptions = {}): string {
  return (
    '(function(){' +
    'var root=document.documentElement,mode;' +
    `try{mode=localStorage.getItem(${literal(storageKey)})}catch(e){}` +
    'if(mode!=="light"&&mode!=="dark"&&mode!=="system")return;' +
    `${literal(themeAttributeNames(classPrefix))}.forEach(function(name){` +
    // A class prefix can hold characters an attribute name can't.
    'try{mode==="system"?root.removeAttribute(name):' +
    'root.setAttribute(name,mode)}catch(e){}' +
    '})})();'
  );
}

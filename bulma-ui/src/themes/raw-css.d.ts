/** A stylesheet as text, which `themes()` in rollup.config.js and Vite load. */
declare module '*.css?raw' {
  const css: string;
  export default css;
}

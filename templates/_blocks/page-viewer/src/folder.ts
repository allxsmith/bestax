// One of the template's paths, `/team`, as the browser opens it: under the
// folder the app is served from, which Vite's `base` sets and the router adds
// by itself. Any other address is left as it is.
export const browserPath = (path: string) =>
  path.startsWith('/') ? `${import.meta.env.BASE_URL}${path.slice(1)}` : path;

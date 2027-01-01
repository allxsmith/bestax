// The folder the app is served from, which Vite's `base` sets: `/`, or
// `/portal/` for an app at example.com/portal/. The router adds it to the
// paths it's given, so a link, a redirect or a form's action is written
// without it, `/sign-in`. An address the router never sees needs it: one the
// browser opens by itself, or one sent in an email.
const FOLDER = import.meta.env.BASE_URL;

/** Whether the app has a folder, and so may share its host with other apps. */
export const isInFolder = FOLDER !== '/';

/** One of the app's paths, `/sign-in`, as the browser opens it. */
export const withFolder = (path: string) => FOLDER + path.slice(1);

/** One of the app's paths as a whole address, for an email's text. */
export const wholeAddress = (path: string) =>
  location.origin + withFolder(path);

/** The app's own path, from an address's pathname, for the router. */
export const withoutFolder = (pathname: string) =>
  pathname.startsWith(FOLDER) ? pathname.slice(FOLDER.length - 1) : '/';

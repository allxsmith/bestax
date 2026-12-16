import { pageSources, type ViewerPage } from './pages.ts';

// Every component file of the project but its entry and the viewer, each
// loaded only when asked for. Vite writes the list when it builds, and a
// module the app already loaded costs nothing; a route split into a chunk
// of its own loads it, but only once the panel asks.
const modules = import.meta.glob<Record<string, unknown>>([
  '/src/**/*.tsx',
  '!/src/main.tsx',
  '!/src/blocks/page-viewer/**',
]);

let loaded: Promise<Record<string, Record<string, unknown>>> | undefined;

function loadAll() {
  loaded ??= Promise.all(
    Object.entries(modules).map(async ([path, load]) => {
      try {
        return [path, await load()] as const;
      } catch {
        // A module that throws as it loads names no page.
        return [path, {}] as const;
      }
    })
  ).then(Object.fromEntries);
  return loaded;
}

// The file a page comes from: the module that exports its component, or
// `fallback` (the file a template's pages are drawn in) for a template with
// no router, or a component no module exports.
export async function sourceOf(page: ViewerPage, fallback: string) {
  if (!page.component) return fallback;
  return pageSources([page], await loadAll(), fallback).get(page) ?? fallback;
}

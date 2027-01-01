import { pageSources, type ViewerPage } from './pages.ts';

let loaded: Promise<Record<string, Record<string, unknown>>> | undefined;

// The project's component files, loaded once, only when asked for. If one
// throws as it loads, no page's file is known.
function loadAll() {
  loaded ??= import('./modules.ts').then(
    ({ modules }) => modules,
    () => ({})
  );
  return loaded;
}

// The file a page comes from: the module that exports its component, or
// `fallback` (the file a template's pages are drawn in) for a template with
// no router, or a component no module exports.
export async function sourceOf(page: ViewerPage, fallback: string) {
  if (!page.component) return fallback;
  return pageSources([page], await loadAll(), fallback).get(page) ?? fallback;
}

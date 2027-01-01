// Every component file of the project but its entry and the viewer, which
// sources.ts loads the first time the panel asks which file a page is in.
// Vite writes the list when it builds. They come together, `eager`: loaded one by
// one, each file of the project would be a chunk of its own in the build, and
// every page would ask for all of those it's drawn from.
export const modules = import.meta.glob<Record<string, unknown>>(
  ['/src/**/*.tsx', '!/src/main.tsx', '!/src/blocks/page-viewer/**'],
  { eager: true }
);

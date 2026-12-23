import { readdirSync } from 'fs';
import { join, relative } from 'path';

const SKIPPED_DIRS = new Set(['__tests__', '__typetests__', '__mocks__']);

const LIBRARY_SRC = join(__dirname, '..');
const STORYBOOK_DIR = join(__dirname, '..', '..', '.storybook');
const REPO = join(__dirname, '..', '..', '..');

/**
 * The library's own source files under `dir`, for suites that read the
 * source: every `.ts` and `.tsx` file, without the tests, the stories and the
 * test-only folders.
 */
export function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRS.has(entry.name)) out.push(...sourceFiles(full));
    } else if (
      /\.tsx?$/.test(entry.name) &&
      !/\.(test|spec|stories)\.tsx?$/.test(entry.name)
    ) {
      out.push(full);
    }
  }
  return out;
}

/**
 * Every story file under `dir`, by the extensions `.storybook/main.ts` loads
 * stories from.
 */
export function storyFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...storyFiles(full));
    else if (/\.stories\.(js|jsx|mjs|ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

/** A story file, and the name the story checks give it. */
export interface StorybookStoryFile {
  file: string;
  key: string;
}

/**
 * Every story file this Storybook shows, from each directory a `stories` glob
 * in `.storybook/main.ts` reads, so the stories of the other packages it
 * shows, the charts', the AI kit's and the forms package's, are held to the same checks as the
 * library's. A library story is named by its path from `src`, as the checks'
 * registers have it, and another package's by its path from the repo root
 * (`bestax-charts/src/charts/BarChart.stories.tsx`).
 */
export async function storybookStoryFiles(): Promise<StorybookStoryFile[]> {
  // By a path the type check doesn't follow, as the story tests load it.
  const mainPath = '../../.storybook/main';
  const { default: main } = (await import(/* @vite-ignore */ mainPath)) as {
    default: { stories: unknown[] };
  };
  const dirs = new Set<string>();
  for (const entry of main.stories) {
    const at = typeof entry === 'string' ? entry.indexOf('/**/') : -1;
    if (at < 0) {
      throw new Error(
        `.storybook/main.ts has a stories entry these checks can't read, ` +
          `${JSON.stringify(entry)}: give it as a '<dir>/**/<files>' glob.`
      );
    }
    dirs.add(join(STORYBOOK_DIR, (entry as string).slice(0, at)));
  }
  return [...dirs].flatMap(dir =>
    storyFiles(dir).map(file => {
      const fromLibrary = relative(LIBRARY_SRC, file);
      const key = fromLibrary.startsWith('..')
        ? relative(REPO, file)
        : fromLibrary;
      return { file, key: key.split('\\').join('/') };
    })
  );
}

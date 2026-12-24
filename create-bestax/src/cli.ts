#!/usr/bin/env node

import { Command } from 'commander';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import {
  ProjectCreator,
  type CLIOptions,
  type ExistingDirectoryPlan,
} from './project-creator.js';
import { copyDirectory } from './file-system.js';
import { TEMPLATES, LINTERS } from './constants.js';

// Re-export for backward compatibility with tests
export { validateProjectName } from './validators.js';
export { TEMPLATES, ICON_LIBRARIES, BULMA_FLAVORS } from './constants.js';
export type { ProjectConfig, CLIOptions } from './project-creator.js';
export type { Template, IconLibrary, BulmaFlavor } from './constants.js';

// Re-export individual functions for testing
export { ProjectCreator };
export { displayHeader, displaySuccess } from './display.js';
export {
  promptProjectName,
  promptOverwriteDirectory,
  promptTemplate as selectTemplate,
  promptIconLibrary as selectIconLibrary,
  promptBulmaFlavor as selectBulmaFlavor,
} from './prompts.js';
export {
  checkDirectoryExists,
  isDirectoryEmpty,
  copyDirectory,
  updatePackageJson,
} from './file-system.js';

// Helper function for tests
export async function getProjectName(
  projectDir?: string
): Promise<string | null> {
  const projectCreator = new ProjectCreator();
  return projectCreator.getProjectName(projectDir);
}

export async function checkExistingDirectory(
  targetPath: string,
  targetDir: string
): Promise<ExistingDirectoryPlan> {
  const projectCreator = new ProjectCreator();
  return projectCreator.checkExistingDirectory(targetPath, targetDir);
}

export function getTemplatePath(template: string): string {
  const projectCreator = new ProjectCreator();
  return projectCreator.getTemplatePath(template);
}

export async function copyTemplate(
  templatePath: string,
  targetPath: string
): Promise<void> {
  // Direct pass-through to copyDirectory
  return copyDirectory(templatePath, targetPath);
}

export async function createProject(
  projectDir?: string,
  options?: CLIOptions
): Promise<void> {
  const projectCreator = new ProjectCreator();
  return projectCreator.create(projectDir, options);
}

function getPackageVersion(): string {
  try {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const packageJsonPath = join(__dirname, '..', 'package.json');
    const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
    return packageJson.version || '0.1.0';
  } catch {
    return '0.1.0';
  }
}

export function createCLI(): Command {
  const program = new Command();
  const projectCreator = new ProjectCreator();

  program
    .name('create-bestax')
    .description('Create a new bestax-bulma project')
    .version(getPackageVersion())
    .argument(
      '[project-directory]',
      'project directory to create, a name or a path (its last part names the package)'
    )
    .option(
      '-t, --template <template>',
      `template to use (${TEMPLATES.map(t => t.name).join(', ')})`
    )
    .option(
      '--lint <linter>',
      `linter (${LINTERS.map(l => l.name).join(', ')})`
    )
    .option(
      '-b, --bulma <flavor>',
      'Bulma CSS flavor (complete, prefixed, no-helpers, no-helpers-prefixed, no-dark-mode)'
    )
    .option(
      '-i, --icon <library>',
      'icon library (none, fontawesome, mdi, ionicons, material-icons, material-symbols)'
    )
    .option(
      '--forms',
      'add a form example built with @allxsmith/bestax-forms, React Hook Form and zod'
    )
    .option('--no-forms', 'do not add the form example')
    .option('--skills', 'install the bestax AI skills into .claude/skills')
    .option('--no-skills', 'do not install the bestax AI skills')
    .option(
      '--telemetry',
      'enable anonymous usage telemetry (https://bestax.io/docs/guides/telemetry)'
    )
    .option('--no-telemetry', 'disable anonymous usage telemetry')
    .option(
      '-y, --yes',
      'skip prompts and use defaults or provided options (never removes files: see --overwrite)'
    )
    .option('--no-interactive', 'never prompt: the same as -y')
    .option(
      '--overwrite',
      'remove existing files if the target directory is not empty'
    )
    .option(
      '--immediate',
      'install dependencies and start the dev server once the project is written'
    )
    .option('--no-immediate', 'only write the project')
    .action(async (projectDir?: string, options?: unknown) => {
      const { interactive, ...rest } = (options ?? {}) as CLIOptions & {
        interactive?: boolean;
      };
      await projectCreator.create(
        projectDir,
        interactive === false ? { ...rest, yes: true } : rest
      );
    });

  return program;
}

export function isMainModule(importMetaUrl: string, argv1: string): boolean {
  return importMetaUrl === `file://${argv1}`;
}

/**
 * pnpm, bun and bunx hand a `--` to the scaffolder as it was typed, where npm
 * and Yarn 1 strip it, so `pnpm create bestax my-app -- -t vite-ts` arrives as
 * `my-app -- -t vite-ts`. Commander reads `--` as the end of the options, and
 * every flag after it became an extra argument: "too many arguments" (#950).
 * Bun users need that `--`, because `bun create` rejects short flags such as
 * `-t` and `-y` itself. So the first `--` after the script path is dropped
 * before parsing, and a second keeps its usual meaning.
 */
export function dropForwardedSeparator(argv: readonly string[]): string[] {
  const separator = argv.indexOf('--', 2);
  return separator === -1
    ? [...argv]
    : [...argv.slice(0, separator), ...argv.slice(separator + 1)];
}

export async function runCLI(
  argv: readonly string[] = process.argv
): Promise<void> {
  const program = createCLI();
  await program.parseAsync(dropForwardedSeparator(argv));
}

// Only run if this is the main module
/* istanbul ignore next */
if (isMainModule(import.meta.url, process.argv[1])) {
  await runCLI();
}

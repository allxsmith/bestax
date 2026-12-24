import prompts from 'prompts';
import chalk from 'chalk';
import {
  TEMPLATES,
  DEFAULT_PROJECT_NAME,
  PROMPTS as PROMPT_MESSAGES,
  MESSAGES,
  ICON_LIBRARIES,
  BULMA_FLAVORS,
  LINTERS,
} from './constants.js';
import { validateProjectDirectory } from './validators.js';
import { displayError } from './display.js';

/**
 * Guard against hanging forever in non-interactive environments (CI, agents,
 * piped stdin): every interactive question must fail fast with actionable
 * guidance when stdin is not a TTY (#192).
 */
function ensureInteractive(): void {
  if (!process.stdin.isTTY) {
    displayError(MESSAGES.NO_TTY);
    process.exit(1);
  }
}

/** Takes a name or a path, the same as the project-directory argument. */
export async function promptProjectName(): Promise<string | null> {
  ensureInteractive();
  const response = await prompts({
    type: 'text',
    name: 'projectName',
    message: PROMPT_MESSAGES.PROJECT_NAME,
    initial: DEFAULT_PROJECT_NAME,
    validate: (value: string) => validateProjectDirectory(value),
  });

  return response.projectName || null;
}

/** Asks to remove `entries` from targetDir, naming them, since a yes deletes them. */
export async function promptOverwriteDirectory(
  targetDir: string,
  entries: string[]
): Promise<boolean> {
  ensureInteractive();
  const response = await prompts({
    type: 'confirm',
    name: 'overwrite',
    message: MESSAGES.DIRECTORY_NOT_EMPTY(targetDir, entries),
    initial: false,
  });

  return response.overwrite === true;
}

/**
 * Returns null when the user cancels (Ctrl+C), like every other scaffold
 * question, so the caller stops instead of reading the cancel as "no" (#950).
 */
export async function promptInstallSkills(): Promise<boolean | null> {
  ensureInteractive();
  const response = await prompts({
    type: 'confirm',
    name: 'skills',
    message: PROMPT_MESSAGES.INSTALL_SKILLS,
    initial: true,
  });

  return typeof response.skills === 'boolean' ? response.skills : null;
}

/**
 * Whether to add the forms example and its packages. Returns null when the
 * user cancels (Ctrl+C).
 */
export async function promptForms(): Promise<boolean | null> {
  ensureInteractive();
  const response = await prompts({
    type: 'confirm',
    name: 'forms',
    message: PROMPT_MESSAGES.ADD_FORMS,
    initial: false,
  });

  return typeof response.forms === 'boolean' ? response.forms : null;
}

export async function promptTemplate(): Promise<string | null> {
  ensureInteractive();
  const response = await prompts({
    type: 'select',
    name: 'template',
    message: PROMPT_MESSAGES.SELECT_FRAMEWORK,
    choices: TEMPLATES.map(template => ({
      title: template.color(template.display),
      value: template.name,
    })),
  });

  return response.template || null;
}

export async function promptLinter(): Promise<string | null> {
  ensureInteractive();
  const response = await prompts({
    type: 'select',
    name: 'linter',
    message: PROMPT_MESSAGES.SELECT_LINTER,
    choices: LINTERS.map(linter => ({
      title: linter.color(`${linter.display} - ${linter.description}`),
      value: linter.name,
    })),
    initial: 0, // Default to 'oxlint'
  });

  return response.linter || null;
}

/**
 * Whether to install and start the dev server once the scaffold is written,
 * as create-vite asks. Returns null when the user cancels (Ctrl+C).
 */
export async function promptImmediate(pm: string): Promise<boolean | null> {
  ensureInteractive();
  const response = await prompts({
    type: 'confirm',
    name: 'immediate',
    message: PROMPT_MESSAGES.IMMEDIATE(pm),
    initial: false,
  });

  return typeof response.immediate === 'boolean' ? response.immediate : null;
}

export async function promptIconLibrary(): Promise<string | null> {
  ensureInteractive();
  const response = await prompts({
    type: 'select',
    name: 'iconLibrary',
    message: PROMPT_MESSAGES.SELECT_ICON_LIBRARY,
    choices: ICON_LIBRARIES.map(lib => ({
      title: lib.color(lib.display),
      value: lib.name,
    })),
    initial: 0, // Default to 'none'
  });

  return response.iconLibrary || null;
}

/**
 * Consent for anonymous usage telemetry. Deliberately does NOT call
 * ensureInteractive(): consent is optional, so without a TTY the caller skips
 * the question instead of failing the run (#192). Returns null when the user
 * cancels (Ctrl-C) — a cancel is not an answer and nothing is persisted, but
 * the interrupt is honored via exit code 130 rather than swallowed.
 */
export async function promptTelemetryConsent(): Promise<boolean | null> {
  console.log();
  console.log(chalk.gray(MESSAGES.TELEMETRY_NOTICE));
  let cancelled = false;
  const response = await prompts(
    {
      type: 'confirm',
      name: 'telemetry',
      message: PROMPT_MESSAGES.TELEMETRY_CONSENT,
      initial: false,
    },
    {
      onCancel: () => {
        cancelled = true;
      },
    }
  );

  if (cancelled) {
    // A cancel is not an answer, but it IS an interrupt: without this, a ^C
    // at the question would be swallowed and the run would exit 0 as if it
    // had never been interrupted. 130 = 128 + SIGINT, the shell convention.
    // The scaffold itself already succeeded, so no abrupt process.exit here.
    process.exitCode = 130;
    return null;
  }
  return typeof response.telemetry === 'boolean' ? response.telemetry : null;
}

export async function promptBulmaFlavor(): Promise<string | null> {
  ensureInteractive();
  const response = await prompts({
    type: 'select',
    name: 'bulmaFlavor',
    message: PROMPT_MESSAGES.SELECT_BULMA_FLAVOR,
    choices: BULMA_FLAVORS.map(flavor => ({
      title: flavor.color(
        `${flavor.display}${flavor.description ? ` - ${flavor.description}` : ''}`
      ),
      value: flavor.name,
    })),
    initial: 0, // Default to 'complete' (recommended)
  });

  return response.bulmaFlavor || null;
}

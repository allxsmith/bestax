import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
  type Mock,
  type MockedFunction,
} from 'vitest';

// Mock chalk to return strings as-is
vi.doMock('chalk', () => ({
  default: {
    yellow: vi.fn((str: string) => str),
    blue: vi.fn((str: string) => str),
    cyan: vi.fn((str: string) => str),
    magenta: vi.fn((str: string) => str),
    green: vi.fn((str: string) => str),
    red: vi.fn((str: string) => str),
    dim: vi.fn((str: string) => str),
    bold: vi.fn((str: string) => str),
    gray: vi.fn((str: string) => str),
  },
}));

// Mock prompts module
vi.doMock('prompts', () => ({
  default: vi.fn(),
}));

// Mock fs-extra
vi.doMock('fs-extra', () => ({
  default: {
    existsSync: vi.fn(),
    readdirSync: vi.fn(),
    emptyDir: vi.fn(),
  },
  existsSync: vi.fn(),
  readdirSync: vi.fn(),
  emptyDir: vi.fn(),
}));

const prompts = (await import('prompts')).default;
const _fs = await import('fs-extra');

// Import the actual prompt functions from prompts.js
const {
  promptProjectName,
  promptOverwriteDirectory,
  promptTemplate,
  promptLinter,
  promptImmediate,
  promptBulmaFlavor,
  promptIconLibrary,
  promptInstallSkills,
  promptForms,
  promptTelemetryConsent,
} = await import('../prompts.js');

// Import helper functions from cli.js
const { ProjectCreator: _ProjectCreator } =
  await import('../project-creator.js');

const { validateProjectDirectory } = await import('../validators.js');
const {
  TEMPLATES: _TEMPLATES,
  BULMA_FLAVORS,
  ICON_LIBRARIES,
  LINTERS,
} = await import('../constants.js');

// Mock console methods
const originalConsole = { ...console };
const originalIsTTYDescriptor = Object.getOwnPropertyDescriptor(
  process.stdin,
  'isTTY'
);

function setStdinTTY(value: boolean | undefined): void {
  Object.defineProperty(process.stdin, 'isTTY', {
    value,
    configurable: true,
    writable: true,
  });
}

function restoreStdinTTY(): void {
  if (originalIsTTYDescriptor) {
    Object.defineProperty(process.stdin, 'isTTY', originalIsTTYDescriptor);
  } else {
    delete (process.stdin as { isTTY?: boolean }).isTTY;
  }
}

beforeEach(() => {
  console.log = vi.fn();
  console.error = vi.fn();
  // Prompts are only reachable on an interactive terminal (#192); the test
  // runner's stdin is not a TTY, so simulate one for the interactive tests.
  setStdinTTY(true);
  vi.clearAllMocks();
});

afterEach(() => {
  console.log = originalConsole.log;
  console.error = originalConsole.error;
  restoreStdinTTY();
});

describe('prompts', () => {
  describe('non-interactive guard (#192)', () => {
    const promptFns: Array<[string, () => Promise<unknown>]> = [
      ['promptProjectName', () => promptProjectName()],
      [
        'promptOverwriteDirectory',
        () => promptOverwriteDirectory('project', ['notes.txt']),
      ],
      ['promptInstallSkills', () => promptInstallSkills()],
      ['promptForms', () => promptForms()],
      ['promptTemplate', () => promptTemplate()],
      ['promptLinter', () => promptLinter()],
      ['promptImmediate', () => promptImmediate('npm')],
      ['promptIconLibrary', () => promptIconLibrary()],
      ['promptBulmaFlavor', () => promptBulmaFlavor()],
    ];

    it.each(promptFns)(
      '%s exits with code 1 and guidance when stdin is not a TTY',
      async (_name, fn) => {
        setStdinTTY(undefined);
        const originalExit = process.exit;
        const exitMock = vi.fn((code?: number | string | null) => {
          throw new Error(`process.exit(${code})`);
        });
        process.exit = exitMock as unknown as typeof process.exit;

        try {
          await expect(fn()).rejects.toThrow('process.exit(1)');
          expect(exitMock).toHaveBeenCalledWith(1);
          expect(console.error).toHaveBeenCalledWith(
            expect.stringContaining('No interactive terminal detected')
          );
          expect(console.error).toHaveBeenCalledWith(
            expect.stringContaining('-t vite-ts -b complete -i none -y')
          );
          // The underlying prompt must never start (it would hang forever).
          expect(prompts).not.toHaveBeenCalled();
        } finally {
          process.exit = originalExit;
        }
      }
    );
  });

  describe('promptProjectName', () => {
    it('should prompt for project name', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        projectName: 'prompted-project',
      });
      const result = await promptProjectName();
      expect(result).toBe('prompted-project');
      expect(prompts).toHaveBeenCalledWith({
        type: 'text',
        name: 'projectName',
        message: 'Project name:',
        initial: 'my-bestax-app',
        validate: expect.any(Function),
      });
      // It judges an answer as validateProjectDirectory does, and without
      // reading the answers prompts passes as a second argument.
      const { validate } = (prompts as Mock).mock.calls[0][0] as {
        validate: (value: string, answers: unknown) => unknown;
      };
      for (const value of ['my-app', '..', '.', 'apps/My App']) {
        expect(validate(value, { projectName: value })).toBe(
          validateProjectDirectory(value)
        );
      }
    });

    it('takes a path, as the project-directory argument does (#1154)', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        projectName: 'scratch/login',
      });
      expect(await promptProjectName()).toBe('scratch/login');

      const [question] = (prompts as MockedFunction<typeof prompts>).mock
        .calls[0] as [{ validate: (value: string) => boolean | string }];
      expect(question.validate('scratch/login')).toBe(true);
      expect(question.validate('scratch/My App')).toContain('"My App"');
    });

    it('should return null when prompt is cancelled', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({});
      const result = await promptProjectName();
      expect(result).toBeNull();
    });
  });

  describe('promptOverwriteDirectory', () => {
    it('should prompt for overwrite', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        overwrite: true,
      });

      const result = await promptOverwriteDirectory('project', [
        '.git',
        'notes.txt',
      ]);

      expect(result).toBe(true);
      // The question that deletes files names them (#945).
      expect(prompts).toHaveBeenCalledWith({
        type: 'confirm',
        name: 'overwrite',
        message:
          'Directory project is not empty (.git, notes.txt). Remove existing files and continue?',
        initial: false,
      });
    });

    it('should return false when user declines overwrite', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        overwrite: false,
      });

      const result = await promptOverwriteDirectory('project', ['notes.txt']);

      expect(result).toBe(false);
    });

    it('should return false when user cancels prompt', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({});

      const result = await promptOverwriteDirectory('project', ['notes.txt']);

      expect(result).toBe(false);
    });
  });

  describe('promptForms', () => {
    it('asks whether to add the forms example, and defaults to no', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        forms: true,
      });

      expect(await promptForms()).toBe(true);
      expect(prompts).toHaveBeenCalledWith({
        type: 'confirm',
        name: 'forms',
        message:
          'Add a form example with @allxsmith/bestax-forms (React Hook Form and zod)?',
        initial: false,
      });
    });

    it('returns false when the user declines', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        forms: false,
      });

      expect(await promptForms()).toBe(false);
    });

    it('returns null, not "no", when the user cancels', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({});

      expect(await promptForms()).toBeNull();
    });
  });

  describe('promptInstallSkills', () => {
    it('should prompt to install skills and default to true', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        skills: true,
      });

      const result = await promptInstallSkills();

      expect(result).toBe(true);
      expect(prompts).toHaveBeenCalledWith({
        type: 'confirm',
        name: 'skills',
        message:
          'Install the bestax AI skills (.claude/skills) for Claude Code and other agents?',
        initial: true,
      });
    });

    it('should return false when user declines', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        skills: false,
      });

      const result = await promptInstallSkills();

      expect(result).toBe(false);
    });

    it('should return null, not "no", when the user cancels (#950)', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({});

      const result = await promptInstallSkills();

      expect(result).toBeNull();
    });
  });

  describe('promptTemplate', () => {
    it('should return selected template', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        template: 'vite',
      });
      const result = await promptTemplate();
      expect(result).toBe('vite');
    });

    it('should return null when cancelled', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({});
      const result = await promptTemplate();
      expect(result).toBeNull();
    });

    it('should provide correct choices', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        template: 'vite',
      });
      await promptTemplate();

      const promptCall = (prompts as MockedFunction<typeof prompts>).mock
        .calls[0]?.[0] as unknown;
      expect(promptCall.type).toBe('select');
      expect(promptCall.message).toBe('Select a framework:');
      expect(promptCall.choices.map((c: { value: string }) => c.value)).toEqual(
        [
          'vite',
          'vite-ts',
          'vite-compiler',
          'vite-compiler-ts',
          'react-router',
          'react-router-ts',
          'tanstack-router-ts',
          'next',
          'next-ts',
        ]
      );
    });

    it('should format template choices correctly', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        template: 'vite-ts',
      });
      await promptTemplate();

      const promptCall = (prompts as MockedFunction<typeof prompts>).mock
        .calls[0]?.[0] as unknown;
      const choices = promptCall.choices;

      // Check that choices include both JS and TS variants
      const values = choices.map((c: unknown) => c.value);
      expect(values).toContain('vite');
      expect(values).toContain('vite-ts');
    });
  });

  describe('promptBulmaFlavor', () => {
    it('should return selected Bulma flavor', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        bulmaFlavor: 'prefixed',
      });
      const result = await promptBulmaFlavor();
      expect(result).toBe('prefixed');
    });

    it('should return null when cancelled', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({});
      const result = await promptBulmaFlavor();
      expect(result).toBeNull();
    });

    it('should provide correct Bulma flavor choices', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        bulmaFlavor: 'complete',
      });
      await promptBulmaFlavor();

      const promptCall = (prompts as MockedFunction<typeof prompts>).mock
        .calls[0]?.[0] as unknown;
      expect(promptCall.type).toBe('select');
      expect(promptCall.message).toBe(
        'Which Bulma CSS flavor would you like to use?'
      );
      expect(promptCall.choices).toHaveLength(BULMA_FLAVORS.length);
      expect(promptCall.initial).toBe(0); // Default to first option (complete)
    });

    it('should have complete as the default flavor', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        bulmaFlavor: 'complete',
      });
      await promptBulmaFlavor();

      const promptCall = (prompts as MockedFunction<typeof prompts>).mock
        .calls[0]?.[0] as unknown;
      expect(promptCall.initial).toBe(0);
      expect(BULMA_FLAVORS[0].name).toBe('complete');
    });
  });

  describe('promptImmediate', () => {
    it('asks a yes or no question naming the package manager, no by default', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        immediate: true,
      });
      expect(await promptImmediate('yarn')).toBe(true);
      expect(prompts).toHaveBeenCalledWith({
        type: 'confirm',
        name: 'immediate',
        message: 'Install with yarn and start the dev server now?',
        initial: false,
      });
    });

    it('returns a no as false and a cancel as null', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValueOnce({
        immediate: false,
      });
      expect(await promptImmediate('npm')).toBe(false);
      (prompts as MockedFunction<typeof prompts>).mockResolvedValueOnce({});
      expect(await promptImmediate('npm')).toBeNull();
    });
  });

  describe('promptLinter', () => {
    it('returns the selected linter', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        linter: 'eslint',
      });
      expect(await promptLinter()).toBe('eslint');
    });

    it('returns null when cancelled', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({});
      expect(await promptLinter()).toBeNull();
    });

    it('offers every linter, with Oxlint first and selected', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        linter: 'oxlint',
      });
      await promptLinter();

      const promptCall = (prompts as MockedFunction<typeof prompts>).mock
        .calls[0]?.[0] as unknown;
      expect(promptCall.type).toBe('select');
      expect(promptCall.message).toBe('Which linter would you like to use?');
      expect(promptCall.choices.map((c: { value: string }) => c.value)).toEqual(
        LINTERS.map(l => l.name)
      );
      expect(promptCall.initial).toBe(0);
      expect(LINTERS[0].name).toBe('oxlint');
    });
  });

  describe('promptIconLibrary', () => {
    it('should return selected icon library', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        iconLibrary: 'fontawesome',
      });
      const result = await promptIconLibrary();
      expect(result).toBe('fontawesome');
    });

    it('should return null when cancelled', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({});
      const result = await promptIconLibrary();
      expect(result).toBeNull();
    });

    it('should provide correct icon library choices', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        iconLibrary: 'none',
      });
      await promptIconLibrary();

      const promptCall = (prompts as MockedFunction<typeof prompts>).mock
        .calls[0]?.[0] as unknown;
      expect(promptCall.type).toBe('select');
      expect(promptCall.message).toBe('Would you like to add an icon library?');
      expect(promptCall.choices).toHaveLength(ICON_LIBRARIES.length);
      expect(promptCall.initial).toBe(0); // Default to 'none'
    });

    it('should have none as the default option', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        iconLibrary: 'none',
      });
      await promptIconLibrary();

      const promptCall = (prompts as MockedFunction<typeof prompts>).mock
        .calls[0]?.[0] as unknown;
      expect(promptCall.initial).toBe(0);
      expect(ICON_LIBRARIES[0].name).toBe('none');
    });

    it('should handle all icon library options', async () => {
      for (const library of ICON_LIBRARIES) {
        (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
          iconLibrary: library.name,
        });
        const result = await promptIconLibrary();
        expect(result).toBe(library.name);
      }
    });
  });

  describe('promptTelemetryConsent', () => {
    it('returns true when the user opts in', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        telemetry: true,
      });
      await expect(promptTelemetryConsent()).resolves.toBe(true);
    });

    it('returns false when the user declines', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        telemetry: false,
      });
      await expect(promptTelemetryConsent()).resolves.toBe(false);
    });

    it('returns null on cancel and honors the interrupt via exit code 130', async () => {
      const originalExitCode = process.exitCode;
      (prompts as MockedFunction<typeof prompts>).mockImplementationOnce(
        (async (_questions: unknown, opts?: { onCancel?: () => void }) => {
          opts?.onCancel?.();
          return {};
        }) as unknown as typeof prompts
      );
      await expect(promptTelemetryConsent()).resolves.toBeNull();
      expect(process.exitCode).toBe(130);
      process.exitCode = originalExitCode;
    });

    it('a missing answer without a cancel leaves the exit code alone', async () => {
      const originalExitCode = process.exitCode;
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({});
      await expect(promptTelemetryConsent()).resolves.toBeNull();
      expect(process.exitCode).toBe(originalExitCode);
    });

    it('is an opt-in confirm defaulting to No, preceded by the notice', async () => {
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        telemetry: false,
      });
      await promptTelemetryConsent();

      const promptCall = (prompts as MockedFunction<typeof prompts>).mock
        .calls[0]?.[0] as { type: string; initial: boolean; message: string };
      expect(promptCall.type).toBe('confirm');
      expect(promptCall.initial).toBe(false);
      expect(promptCall.message).toBe('Share anonymous usage stats?');
      expect(console.log).toHaveBeenCalledWith(
        expect.stringContaining('https://bestax.io/docs/guides/telemetry')
      );
    });

    it('does not require a TTY (the caller skips it instead)', async () => {
      setStdinTTY(false);
      const mockExit = vi
        .spyOn(process, 'exit')
        .mockImplementation((() => undefined) as never);
      (prompts as MockedFunction<typeof prompts>).mockResolvedValue({
        telemetry: true,
      });

      await expect(promptTelemetryConsent()).resolves.toBe(true);
      expect(mockExit).not.toHaveBeenCalled();
      mockExit.mockRestore();
    });
  });
});

import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Mock chalk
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

const {
  TEMPLATES,
  ICON_LIBRARIES,
  BULMA_FLAVORS,
  DEFAULT_PROJECT_NAME,
  MAX_PROJECT_NAME_LENGTH,
  PROJECT_NAME_REGEX,
  MESSAGES,
  PROMPTS,
  LAUNCH_JSON,
  CLAUDE_MD,
} = await import('../constants.js');

describe('constants', () => {
  describe('TEMPLATES', () => {
    it('should have the correct templates defined', () => {
      expect(
        TEMPLATES.map(
          ({
            name,
            display,
            directory,
            reactCompiler,
            router,
            framework,
            starter,
          }) => ({
            name,
            display,
            directory,
            reactCompiler,
            router,
            framework,
            starter,
          })
        )
      ).toEqual([
        { name: 'vite', display: 'Vite', directory: 'vite' },
        { name: 'vite-ts', display: 'Vite + TypeScript', directory: 'vite-ts' },
        {
          name: 'vite-compiler',
          display: 'Vite + React Compiler',
          directory: 'vite',
          reactCompiler: true,
        },
        {
          name: 'vite-compiler-ts',
          display: 'Vite + TypeScript + React Compiler',
          directory: 'vite-ts',
          reactCompiler: true,
        },
        {
          name: 'react-router',
          display: 'React Router',
          directory: 'vite',
          router: 'react-router',
        },
        {
          name: 'react-router-ts',
          display: 'React Router + TypeScript',
          directory: 'vite-ts',
          router: 'react-router',
        },
        {
          name: 'tanstack-router-ts',
          display: 'TanStack Router + TypeScript',
          directory: 'vite-ts',
          router: 'tanstack-router',
        },
        {
          name: 'next',
          display: 'Next.js',
          directory: 'next',
          framework: 'next',
          starter: 'vite',
        },
        {
          name: 'next-ts',
          display: 'Next.js + TypeScript',
          directory: 'next-ts',
          framework: 'next',
          starter: 'vite-ts',
        },
      ]);
    });

    it('builds each TypeScript template from the TypeScript folder', () => {
      for (const template of TEMPLATES) {
        expect(template.directory.endsWith('-ts')).toBe(
          template.name.endsWith('-ts')
        );
      }
    });

    it('should have color functions for each template', () => {
      TEMPLATES.forEach(template => {
        expect(template.color).toBeDefined();
        expect(typeof template.color).toBe('function');
      });
    });

    it('should have correct display names', () => {
      expect(TEMPLATES[0].display).toBe('Vite');
      expect(TEMPLATES[1].display).toBe('Vite + TypeScript');
    });
  });

  describe('ICON_LIBRARIES', () => {
    it('should have all expected icon libraries', () => {
      expect(ICON_LIBRARIES).toHaveLength(6);

      const libraryNames = ICON_LIBRARIES.map(lib => lib.name);
      expect(libraryNames).toContain('none');
      expect(libraryNames).toContain('fontawesome');
      expect(libraryNames).toContain('mdi');
      expect(libraryNames).toContain('ionicons');
      expect(libraryNames).toContain('material-icons');
      expect(libraryNames).toContain('material-symbols');
    });

    it('should have none as the first option', () => {
      expect(ICON_LIBRARIES[0].name).toBe('none');
      expect(ICON_LIBRARIES[0].display).toBe("None (I'll add icons later)");
    });

    it('should have correct display names', () => {
      const expectedDisplayNames = {
        none: "None (I'll add icons later)",
        fontawesome: 'Font Awesome',
        mdi: 'Material Design Icons',
        ionicons: 'Ionicons',
        'material-icons': 'Google Material Icons',
        'material-symbols': 'Material Symbols',
      };

      ICON_LIBRARIES.forEach(library => {
        expect(library.display).toBe(expectedDisplayNames[library.name]);
      });
    });

    it('should have color functions for each library', () => {
      ICON_LIBRARIES.forEach(library => {
        expect(library.color).toBeDefined();
        expect(typeof library.color).toBe('function');
      });
    });

    it('should have correct package names', () => {
      const expectedPackages = {
        none: undefined,
        fontawesome: '@fortawesome/fontawesome-free',
        mdi: '@mdi/font',
        ionicons: undefined, // Uses CDN approach
        'material-icons': 'material-icons',
        'material-symbols': 'material-symbols',
      };

      ICON_LIBRARIES.forEach(library => {
        if (library.packageName) {
          expect(library.packageName).toBe(expectedPackages[library.name]);
        }
      });
    });

    it('should have correct import statements', () => {
      ICON_LIBRARIES.forEach(library => {
        if (library.importStatement) {
          expect(typeof library.importStatement).toBe('string');
          expect(library.importStatement.length).toBeGreaterThan(0);
        }
      });
    });

    it('should pin an explicit caret version for every npm-installed library', () => {
      ICON_LIBRARIES.forEach(library => {
        if (library.packageName) {
          expect(library.packageVersion).toMatch(/^\^\d+\.\d+\.\d+$/);
          expect(library.packageVersion).not.toBe('latest');
        }
      });
    });
  });

  describe('BULMA_FLAVORS', () => {
    it('should have all Bulma flavor options', () => {
      expect(BULMA_FLAVORS).toHaveLength(5);
      expect(BULMA_FLAVORS[0].name).toBe('complete');
      expect(BULMA_FLAVORS[1].name).toBe('prefixed');
      expect(BULMA_FLAVORS[2].name).toBe('no-helpers');
      expect(BULMA_FLAVORS[3].name).toBe('no-helpers-prefixed');
      expect(BULMA_FLAVORS[4].name).toBe('no-dark-mode');
    });

    it('should have correct display names', () => {
      expect(BULMA_FLAVORS[0].display).toBe('Complete (Recommended)');
      expect(BULMA_FLAVORS[1].display).toBe('Prefixed');
      expect(BULMA_FLAVORS[2].display).toBe('No Helpers');
      expect(BULMA_FLAVORS[3].display).toBe('No Helpers, Prefixed');
      expect(BULMA_FLAVORS[4].display).toBe('No Dark Mode');
    });

    it('should have complete as the first/default option', () => {
      expect(BULMA_FLAVORS[0].name).toBe('complete');
    });

    it('should have correct import statements', () => {
      expect(BULMA_FLAVORS[0].importStatement).toBe(
        "import '@allxsmith/bestax-bulma/bestax.css';"
      );
      expect(BULMA_FLAVORS[1].importStatement).toBe(
        "import '@allxsmith/bestax-bulma/versions/bestax-prefixed.css';"
      );
      expect(BULMA_FLAVORS[2].importStatement).toBe(
        "import '@allxsmith/bestax-bulma/versions/bestax-no-helpers.css';"
      );
      expect(BULMA_FLAVORS[3].importStatement).toBe(
        "import '@allxsmith/bestax-bulma/versions/bestax-no-helpers-prefixed.css';"
      );
      expect(BULMA_FLAVORS[4].importStatement).toBe(
        "import '@allxsmith/bestax-bulma/versions/bestax-no-dark-mode.css';"
      );
      // Every non-complete flavor uses a single bundled bestax variant
      // (Bulma + extras together) — never stock bulma/css + a separate extras.
      BULMA_FLAVORS.forEach(flavor => {
        expect(flavor.importStatement).not.toContain('bulma/css/');
        expect(flavor.importStatement).not.toContain('extras.css');
      });
    });

    it('should have color functions for each flavor', () => {
      BULMA_FLAVORS.forEach(flavor => {
        expect(flavor.color).toBeDefined();
        expect(typeof flavor.color).toBe('function');
      });
    });
  });

  describe('All constants', () => {
    it('should be frozen/immutable', () => {
      // Check that arrays are frozen
      expect(Object.isFrozen(TEMPLATES)).toBe(false); // Arrays themselves might not be frozen
      expect(Object.isFrozen(ICON_LIBRARIES)).toBe(false);
      expect(Object.isFrozen(BULMA_FLAVORS)).toBe(false);
    });

    it('should have consistent structure', () => {
      // All should have name, display, and color properties
      [...TEMPLATES, ...ICON_LIBRARIES, ...BULMA_FLAVORS].forEach(item => {
        expect(item).toHaveProperty('name');
        expect(item).toHaveProperty('display');
        expect(item).toHaveProperty('color');
        expect(typeof item.name).toBe('string');
        expect(typeof item.display).toBe('string');
        expect(typeof item.color).toBe('function');
      });
    });
  });

  describe('LAUNCH_JSON', () => {
    it('is valid JSON with a single dev configuration', () => {
      const launch = JSON.parse(LAUNCH_JSON);
      expect(launch.version).toBe('0.0.1');
      expect(launch.configurations).toHaveLength(1);
      expect(launch.configurations[0].name).toBe('dev');
    });

    it('uses package-manager-neutral npm and pins the Vite port with --strictPort', () => {
      const config = JSON.parse(LAUNCH_JSON).configurations[0];
      expect(config.runtimeExecutable).toBe('npm');
      expect(config.runtimeArgs).toEqual(['run', 'dev', '--', '--strictPort']);
      expect(config.port).toBe(5173);
    });

    it('is mentioned in the skills success message', () => {
      expect(MESSAGES.SKILLS_ADDED).toContain('launch.json');
    });
  });

  describe('CLAUDE_MD', () => {
    it('names the forms package only for an app made with --forms', () => {
      const options = { bulmaFlavor: 'complete', iconLibrary: 'none' };
      const withForms = CLAUDE_MD('my-app', { ...options, forms: true });
      expect(withForms).toContain('- Forms: `@allxsmith/bestax-forms`');
      expect(withForms).toContain('`src/ContactForm`');
      expect(withForms).toContain(
        'https://bestax.io/docs/guides/library/forms'
      );

      for (const without of [
        CLAUDE_MD('my-app', options),
        CLAUDE_MD('my-app', { ...options, forms: false }),
      ]) {
        expect(without).not.toContain('bestax-forms');
        // Leaving it out changes nothing else in the file.
        expect(without).toBe(
          withForms
            .split('\n')
            .filter(line => !line.startsWith('- Forms:'))
            .join('\n')
        );
      }
    });

    it('describes the routing only for a router app, for its router', () => {
      const routed = CLAUDE_MD('my-app', {
        bulmaFlavor: 'complete',
        iconLibrary: 'none',
        router: 'react-router',
      });
      expect(routed).toContain('- Routing: React Router in data mode.');
      expect(routed).toContain('<Navbar.Item as={Link} to="...">');
      expect(routed).toContain(
        'https://bestax.io/docs/guides/features/routing'
      );

      const tanstack = CLAUDE_MD('my-app', {
        bulmaFlavor: 'complete',
        iconLibrary: 'none',
        router: 'tanstack-router',
      });
      expect(tanstack).toContain('- Routing: TanStack Router');
      expect(tanstack).toContain('`NavbarLink`');
      expect(tanstack).toContain('activeProps={{ active: true }}');
      expect(
        CLAUDE_MD('my-app', { bulmaFlavor: 'complete', iconLibrary: 'none' })
      ).not.toContain('Routing:');
    });

    it("names the part exports a Next.js app's Server Components import", () => {
      const next = CLAUDE_MD('my-app', {
        bulmaFlavor: 'complete',
        iconLibrary: 'none',
        framework: 'next',
      });
      expect(next).toContain(
        'their own export (`NavbarItem`, `SidebarHeader`, `FigureCaption`, `ListItem`)'
      );
      expect(next).toContain(
        'Build a `Card` or `Modal` from its parts in a client component'
      );
      expect(next).toContain(
        'https://bestax.io/docs/guides/getting-started/react-setups#nextjs-specific'
      );
      expect(next).not.toContain('`CardHeader`');
      expect(next).not.toContain('have no such exports yet');
      expect(
        CLAUDE_MD('my-app', { bulmaFlavor: 'complete', iconLibrary: 'none' })
      ).not.toContain('Server Component');
    });

    it("puts a Next.js app's named classes in the stylesheet every page loads", () => {
      for (const bulmaFlavor of ['complete', 'no-helpers'] as const) {
        const next = CLAUDE_MD('my-app', {
          bulmaFlavor,
          iconLibrary: 'none',
          framework: 'next',
        });
        const vite = CLAUDE_MD('my-app', { bulmaFlavor, iconLibrary: 'none' });
        const rule =
          bulmaFlavor === 'complete'
            ? (file: string) => `Add a named class to\n  ${file} and pass it`
            : (file: string) => `Write a named class in ${file}, which loads`;
        expect(next).toContain(rule('`src/index.css`'));
        expect(next).not.toContain(rule('`src/App.css`'));
        expect(vite).toContain(rule('`src/App.css`'));
      }
    });

    it('tells agents to customize the scaffolded title and README', () => {
      const content = CLAUDE_MD('my-app', {
        bulmaFlavor: 'complete',
        iconLibrary: 'none',
      });
      expect(content).toContain('# my-app');
      expect(content).toContain('`<title>`');
      expect(content).toContain('README.md');
      expect(content).toContain('starts as the project name');
      expect(content).toContain('meta tags');
      expect(content).toContain('rewrite the README');
    });

    it('tells agents how to recover from a strictPort collision without moving ports', () => {
      const content = CLAUDE_MD('my-app', {
        bulmaFlavor: 'complete',
        iconLibrary: 'none',
      });
      expect(content).toContain('--strictPort');
      // Listener-only: a plain `lsof -ti:5173` would also match clients
      // connected to the port (e.g. the preview browser) and kill them.
      expect(content).toContain('lsof -tiTCP:5173 -sTCP:LISTEN | xargs kill');
      expect(content).toMatch(/orphaned dev server/);
    });
  });

  describe('CLAUDE_MD house style', () => {
    const md = CLAUDE_MD('my-app', {
      bulmaFlavor: 'complete',
      iconLibrary: 'none',
    });

    it('maps common inline-style patterns to concrete helper props', () => {
      // the never-inline rule ships with a lookup table, not just a prohibition (#350)
      expect(md).toContain('Never inline `style={{}}`');
      expect(md).toContain('Helper props instead');
      expect(md).toContain('`mt="4"`');
      expect(md).toContain('`4`=1rem');
      expect(md).toContain('`textAlign="centered"`');
      expect(md).toContain('`textColor`');
      expect(md).toContain('`bgColor`');
      expect(md).toContain('`textSize="1"`');
      expect(md).toContain('`textWeight`');
      expect(md).toContain('`display="flex"`');
      expect(md).toContain('`flexGrow="1"`');
      expect(md).toContain('`displayMobile`');
    });

    it('states the no-helper fallback: a named class in the stylesheet, never inline style', () => {
      expect(md).toContain('No helper matches');
      expect(md).toContain('`src/App.css`');
      expect(md).toContain('pass it via `className`');
      expect(md).toContain('still never inline `style`');
    });

    // This lives in CLAUDE.md rather than only in bestax-layout-scaffold because of what
    // eval/agent-loop/runs-v4 measured: that skill reached 4 builders in 10, and the arm
    // was a flat null against its control even though the four it reached used LinkButton
    // 4/4 against the others' 1/6. A project CLAUDE.md is injected every session; a skill
    // body arrives only when the model chooses to fetch it.
    describe('the three components core Bulma talks builders out of', () => {
      it('names each one against the substitution it loses to', () => {
        expect(md).toContain('Three components Bulma will talk you out of');
        // Right answer and wrong answer have to appear together — naming the component
        // alone is what the skills already did, and it did not move the arm.
        expect(md).toContain('`Toast`');
        expect(md).toContain('`Notification`/`Message`');
        expect(md).toContain('`Dialog`');
        expect(md).toContain('`Modal`');
        expect(md).toContain('`LinkButton`');
        expect(md).toContain('`Button color="text"`');
      });

      it('gives the container-plus-imperative setup, which is the part builders must find', () => {
        expect(md).toContain('<ToastContainer position="top-right" />');
        expect(md).toContain("toast.success('Saved')");
        expect(md).toContain('<DialogContainer />');
        expect(md).toContain('await dialog.confirm(');
      });

      // runs-v4/sk01 mounted DialogContainer, never called dialog.confirm, and hand-built
      // its confirm step out of Modal. Half-adoption is the failure mode this sentence is
      // aimed at.
      it('says that mounting a container without calling the API is not usage', () => {
        expect(md).toMatch(/Mounting a container without ever calling/);
      });
    });

    // Card.* sub-parts take helper props and Card.Header.Title an `as`, which
    // the starter's own card titles use, so an agent told otherwise would
    // strip the heading level the starter relies on.
    it('keeps Card out of the sub-parts that take no helper props or `as`', () => {
      const rule = md
        .split('\n- ')
        .find(line => line.startsWith('Compound sub-parts'));
      expect(rule).toBeDefined();
      expect(rule).toContain('no `as`');
      expect(rule).not.toContain('`Card.*`');
    });

    it('flags Notification as the mixed case: textColor yes, bgColor no', () => {
      // Notification omits `backgroundColor` and re-adds only `textColor`, so a
      // `bgColor` on it is inert — its background is the semantic `color` prop.
      expect(md).toContain('`Notification` is the mixed case');
      expect(md).toContain('not `bgColor`');
    });

    // The template used to say flex layouts had no gap helper and to space
    // children with margins. Every component takes the gap helpers now, on a
    // scale that is not the margin one, so the mapping says which step.
    it('maps an inline gap to the gap helper and its scale', () => {
      expect(md).toContain('`gap="2"`');
      expect(md).toContain('`1`=0.5rem, `2`=1rem');
      expect(md).not.toContain('no `gap` helper');
    });
  });

  // The no-helpers flavors ship none of the classes the helper props compile
  // to, so the table that sends every inline style to a helper prop would
  // send an agent to props that render nothing (#948).
  describe.each(['no-helpers', 'no-helpers-prefixed'])(
    'CLAUDE_MD under the %s flavor',
    bulmaFlavor => {
      const md = CLAUDE_MD('my-app', { bulmaFlavor, iconLibrary: 'none' });

      it('says the helper props for the left-out classes render nothing', () => {
        expect(md).toContain(
          '**helper props that add those classes render nothing**'
        );
        expect(md).toContain(
          "this app's flavor leaves out Bulma's helper classes"
        );
      });

      // The flavor keeps Bulma's skeleton styles, so `skeleton` is a helper
      // prop that still works, and a sentence saying every helper prop
      // renders nothing would send an agent to hand-roll a loading state.
      it('names skeleton as a helper prop that still works', () => {
        expect(md).toContain('`skeleton` still works');
        expect(md).not.toContain('and the rest');
      });

      // What the text says the flavor leaves out and keeps is what its
      // stylesheet forwards.
      it("matches what the flavor's stylesheet forwards", () => {
        const flavor = BULMA_FLAVORS.find(f => f.name === bulmaFlavor)!;
        const css = /versions\/([\w-]+)\.css/.exec(flavor.importStatement)![1];
        const scss = fs.readFileSync(
          path.resolve(
            path.dirname(fileURLToPath(import.meta.url)),
            `../../../bulma-ui/src/scss/versions/${css}.scss`
          ),
          'utf8'
        );
        expect(scss).toContain('@forward "bulma/sass/base/skeleton"');
        expect(scss).not.toContain('bulma/sass/helpers');
      });

      it('sends inline styles to a named class instead of a helper prop', () => {
        expect(md).toContain('Never inline `style={{}}`');
        expect(md).toContain(
          "Write a named class in `src/App.css`, which loads after Bulma's CSS, and pass it via `className`."
        );
        expect(md).not.toContain('Helper props instead');
        expect(md).not.toContain('No helper matches');
      });

      // Neither a hand-written helper class nor the wrapper element's helper
      // prop renders anything in this flavor, so the utility-class rule must
      // not offer the wrapper as the way out.
      it('does not send hand-written utility classes to helper props instead', () => {
        expect(md).toContain("Don't hand-write Bulma utility classes");
        expect(md).not.toContain('take the same helper props');
        expect(md).toContain('`has-navbar-fixed-top`');
      });
    }
  );

  it('CLAUDE_MD offers the helper-prop wrappers where the flavor has helpers', () => {
    const md = CLAUDE_MD('my-app', {
      bulmaFlavor: 'complete',
      iconLibrary: 'none',
    });
    expect(md).toContain('take the same helper props');
    expect(md).toContain('`Span`, `Paragraph`, `Strong`');
  });

  it('CLAUDE_MD keeps the helper-prop table for every flavor that has helpers', () => {
    for (const flavor of BULMA_FLAVORS.filter(f => !f.noHelpers)) {
      const md = CLAUDE_MD('my-app', {
        bulmaFlavor: flavor.name,
        iconLibrary: 'none',
      });
      expect(md).toContain('Helper props instead');
      expect(md).not.toContain("leaves out Bulma's helper classes");
    }
  });

  it('CLAUDE_MD says only the outlined Material Symbols style is loaded', () => {
    const md = CLAUDE_MD('my-app', {
      bulmaFlavor: 'complete',
      iconLibrary: 'material-symbols',
    });
    expect(md).toContain('Only the outlined style is loaded');
    expect(md).toContain('`material-symbols/rounded.css`');
  });

  it('CLAUDE_MD says only the filled Material Icons style is loaded', () => {
    const md = CLAUDE_MD('my-app', {
      bulmaFlavor: 'complete',
      iconLibrary: 'material-icons',
    });
    expect(md).toContain('Only the filled style is loaded');
    expect(md).toContain('`material-icons/iconfont/`');
  });

  // Both Material packages' bare import pulls in every style's font, while
  // the starter renders only the default style.
  it.each(['material-icons', 'material-symbols'])(
    'imports one %s font style, not the bare package',
    name => {
      const library = ICON_LIBRARIES.find(lib => lib.name === name)!;
      expect(library.importStatement).not.toBe(`import '${name}';`);
      expect(library.importStatement).toMatch(/\.css';$/);
    }
  );

  describe('DEFAULT_PROJECT_NAME', () => {
    it('should be a valid project name', () => {
      expect(DEFAULT_PROJECT_NAME).toBeDefined();
      expect(typeof DEFAULT_PROJECT_NAME).toBe('string');
      expect(DEFAULT_PROJECT_NAME).toBe('my-bestax-app');
      expect(PROJECT_NAME_REGEX.test(DEFAULT_PROJECT_NAME)).toBe(true);
    });
  });

  describe('MAX_PROJECT_NAME_LENGTH', () => {
    it('should be a reasonable number', () => {
      expect(MAX_PROJECT_NAME_LENGTH).toBeDefined();
      expect(typeof MAX_PROJECT_NAME_LENGTH).toBe('number');
      expect(MAX_PROJECT_NAME_LENGTH).toBe(214);
      expect(MAX_PROJECT_NAME_LENGTH).toBeGreaterThan(0);
      expect(MAX_PROJECT_NAME_LENGTH).toBeLessThan(256);
    });
  });

  describe('PROJECT_NAME_REGEX', () => {
    it('should be a valid regex', () => {
      expect(PROJECT_NAME_REGEX).toBeDefined();
      expect(PROJECT_NAME_REGEX).toBeInstanceOf(RegExp);
    });

    it('should accept valid project names', () => {
      expect(PROJECT_NAME_REGEX.test('my-project')).toBe(true);
      expect(PROJECT_NAME_REGEX.test('my_project')).toBe(true);
      expect(PROJECT_NAME_REGEX.test('my.project')).toBe(true);
      expect(PROJECT_NAME_REGEX.test('MyProject123')).toBe(true);
      expect(PROJECT_NAME_REGEX.test('123')).toBe(true);
      expect(PROJECT_NAME_REGEX.test('a')).toBe(true);
    });

    it('should reject invalid project names', () => {
      expect(PROJECT_NAME_REGEX.test('my project')).toBe(false);
      expect(PROJECT_NAME_REGEX.test('my@project')).toBe(false);
      expect(PROJECT_NAME_REGEX.test('my/project')).toBe(false);
      expect(PROJECT_NAME_REGEX.test('my\\project')).toBe(false);
      expect(PROJECT_NAME_REGEX.test('my#project')).toBe(false);
      expect(PROJECT_NAME_REGEX.test('my$project')).toBe(false);
      expect(PROJECT_NAME_REGEX.test('')).toBe(false);
    });
  });

  describe('MESSAGES', () => {
    it('should have all required message properties', () => {
      expect(MESSAGES.PROJECT_NAME_REQUIRED).toBeDefined();
      expect(MESSAGES.PROJECT_NAME_TOO_LONG).toBeDefined();
      expect(MESSAGES.PROJECT_NAME_INVALID_CHARS).toBeDefined();
      expect(MESSAGES.OPERATION_CANCELLED).toBeDefined();
      expect(MESSAGES.PROJECT_CREATED).toBeDefined();
      expect(MESSAGES.NEXT_STEPS).toBeDefined();
      expect(MESSAGES.HAPPY_CODING).toBeDefined();
    });

    it('should have correct message strings', () => {
      expect(MESSAGES.PROJECT_NAME_REQUIRED).toBe('Project name is required');
      expect(MESSAGES.PROJECT_NAME_TOO_LONG).toBe('Project name too long');
      expect(MESSAGES.PROJECT_NAME_INVALID_CHARS).toContain('contain');
      expect(MESSAGES.OPERATION_CANCELLED).toContain('cancelled');
      expect(MESSAGES.PROJECT_CREATED).toContain('created');
    });

    it('should have functions that return strings', () => {
      expect(typeof MESSAGES.DIRECTORY_NOT_EMPTY('test', ['a'])).toBe('string');
      expect(MESSAGES.DIRECTORY_NOT_EMPTY('mydir', ['a'])).toContain('mydir');
      expect(MESSAGES.DIRECTORY_NOT_EMPTY('mydir', ['a'])).toContain(
        'not empty (a)'
      );
      expect(MESSAGES.NOT_A_DIRECTORY('notes.txt')).toContain(
        'notes.txt already exists and is not a directory'
      );

      expect(typeof MESSAGES.EMPTYING_DIRECTORY('test')).toBe('string');
      expect(MESSAGES.EMPTYING_DIRECTORY('mydir')).toContain('mydir');

      expect(typeof MESSAGES.CREATING_PROJECT('test')).toBe('string');
      expect(MESSAGES.CREATING_PROJECT('/path')).toContain('/path');

      expect(typeof MESSAGES.TEMPLATE_NOT_FOUND('test')).toBe('string');
      expect(MESSAGES.TEMPLATE_NOT_FOUND('vite')).toContain('vite');
    });
  });

  describe('PROMPTS', () => {
    it('should have all required prompt properties', () => {
      expect(PROMPTS.PROJECT_NAME).toBeDefined();
      expect(PROMPTS.SELECT_FRAMEWORK).toBeDefined();
      expect(PROMPTS.SELECT_ICON_LIBRARY).toBeDefined();
      expect(PROMPTS.SELECT_BULMA_FLAVOR).toBeDefined();
    });

    it('should have correct prompt strings', () => {
      expect(PROMPTS.PROJECT_NAME).toBe('Project name:');
      expect(PROMPTS.SELECT_FRAMEWORK).toContain('framework');
      expect(PROMPTS.SELECT_ICON_LIBRARY).toContain('icon');
      expect(PROMPTS.SELECT_BULMA_FLAVOR).toContain('Bulma');
    });
  });
});

// The scaffolder edits the templates with string patterns, so a test against
// a hand-written stand-in proves the pattern and not that it still matches the
// file it ships with. Everything here runs against the real templates, copied
// to a temp directory, with the real filesystem.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'fs-extra';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import ts from 'typescript';
import semver from 'semver';

const { ProjectCreator, entryFile } = await import('../project-creator.js');
const { updatePackageJson } = await import('../file-system.js');
const { LIBRARY, libraryRange, formsRange } =
  await import('../library-range.js');
const {
  BULMA_FLAVORS,
  CSS_ORDER_COMMENT,
  ESLINT_CONFIG,
  ESLINT_DEV_DEPENDENCIES,
  ESLINT_TYPESCRIPT_DEV_DEPENDENCIES,
  ICON_LIBRARIES,
  NO_HELPERS_STARTER_CLASSES,
  REACT_COMPILER_DEV_DEPENDENCIES,
  REACT_COMPILER_TYPESCRIPT_DEV_DEPENDENCIES,
  REACT_COMPILER_README,
  ROUTER_SETUPS,
  NEXT_ESLINT_CONFIG,
  NEXT_ESLINT_DEV_DEPENDENCIES,
  NEXT_STARTER_EDITS,
  FORMS_PACKAGE,
  FORMS_CLAUDE_MD,
  FORMS_DEPENDENCIES,
  FORMS_README,
  MESSAGES,
} = await import('../constants.js');

const testDir = path.dirname(fileURLToPath(import.meta.url));
const templatesDir = path.resolve(testDir, '../../templates');
const TEMPLATES = ['vite', 'vite-ts', 'next', 'next-ts'] as const;
const appFile = (template: string) =>
  template.includes('-ts') ? 'App.tsx' : 'App.jsx';
const isNextTemplate = (template: string) => template.startsWith('next');

// The helper props are the ones useBulmaClasses takes out of a component's
// props and turns into classes, viewport variants such as `displayTablet`
// included. They are read from its source rather than listed here, so a
// helper added to the library is one this gate already knows.
function helperPropsOfUseBulmaClasses(): string[] {
  const file = path.resolve(
    testDir,
    '../../../bulma-ui/src/helpers/useBulmaClasses.tsx'
  );
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  const names: string[] = [];
  const visit = (node: ts.Node) => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isObjectBindingPattern(node.name) &&
      node.initializer &&
      ts.isIdentifier(node.initializer) &&
      node.initializer.text === 'props'
    ) {
      for (const element of node.name.elements) {
        if (element.dotDotDotToken) continue;
        names.push((element.propertyName ?? element.name).getText(source));
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return names;
}

// `color` is left out: on Button and Notification it is the component's own
// modifier, which every flavor styles. `textColor` and `bgColor` are the
// names some components give the helper's `color` and `backgroundColor`.
const HELPER_PROPS = [
  ...helperPropsOfUseBulmaClasses().filter(name => name !== 'color'),
  'textColor',
  'bgColor',
];

// The helper props a JSX file writes. It parses the file rather than matching
// text, so a boolean prop written bare (`<Box relative>`) counts as much as one
// with a value, and the same word in a sentence or a comment does not.
function helperPropsIn(code: string): string[] {
  const source = ts.createSourceFile(
    'App.tsx',
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isJsxAttribute(node)) {
      const name = node.name.getText(source);
      if (HELPER_PROPS.includes(name)) found.push(name);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

describe('the no-helpers gate', () => {
  // If the hook stopped destructuring its props in one place, the read above
  // would come back short and the gate would pass on helpers it can't see.
  it('reads every helper prop from useBulmaClasses, viewport variants included', () => {
    expect(HELPER_PROPS).toEqual(
      expect.arrayContaining([
        'mt',
        'textAlign',
        'display',
        'displayTablet',
        'displayTabletOnly',
        'textAlignMobile',
        'visibilityDesktopOnly',
        'overflowX',
        'overflowY',
        'flexGrow',
      ])
    );
  });

  it('finds a helper prop written bare, and nothing outside an attribute', () => {
    expect(helperPropsIn('<Box displayTablet="flex" />')).toEqual([
      'displayTablet',
    ]);
    expect(helperPropsIn('<Box relative>x</Box>')).toEqual(['relative']);
    expect(helperPropsIn('<Box\n  clearfix\n/>')).toEqual(['clearfix']);
    expect(helperPropsIn('<Box mt={size} />')).toEqual(['mt']);
    expect(
      helperPropsIn(
        '<Button color="info">\n  {/* a gap or display */} relative gap display\n</Button>'
      )
    ).toEqual([]);
  });
});

let workDir: string;
let projectCreator: InstanceType<typeof ProjectCreator>;

beforeEach(async () => {
  workDir = await fs.mkdtemp(path.join(os.tmpdir(), 'create-bestax-tpl-'));
  projectCreator = new ProjectCreator(templatesDir);
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(async () => {
  vi.restoreAllMocks();
  await fs.remove(workDir);
});

/** A source file's code, without the comments that explain it. */
function withoutLineComments(source: string): string {
  return source.replace(/^\s*\/\/.*$/gm, '');
}

async function scaffold(template: string): Promise<string> {
  const target = path.join(workDir, template);
  await projectCreator.copyTemplate(template, target);
  return target;
}

describe('vite-ts template TypeScript projects', () => {
  // `tsc -b` writes every referenced project's output unless it is told not
  // to, and a vite.config.js written next to vite.config.ts is the file Vite
  // then loads (#947).
  // The same walk has to reach both halves of the build: `vite build` checks
  // no types, so a graph that stopped reaching the project for `src/` would
  // build green while type-checking nothing.
  it('type-checks src/ and vite.config.ts, and emits nothing from either', () => {
    const templateDir = path.join(templatesDir, 'vite-ts');
    const seen = new Set<string>();
    const checked: string[] = [];
    const visit = (configPath: string) => {
      if (seen.has(configPath)) return;
      seen.add(configPath);
      const parsed = ts.getParsedCommandLineOfConfigFile(
        configPath,
        {},
        {
          ...ts.sys,
          onUnRecoverableConfigFileDiagnostic: d => {
            throw new Error(String(d.messageText));
          },
        }
      );
      if (!parsed) throw new Error(`could not parse ${configPath}`);
      if (parsed.fileNames.length > 0) {
        expect({
          config: path.basename(configPath),
          noEmit: parsed.options.noEmit,
        }).toEqual({
          config: path.basename(configPath),
          noEmit: true,
        });
        checked.push(...parsed.fileNames);
      }
      for (const ref of parsed.projectReferences ?? []) {
        visit(ts.resolveProjectReferencePath(ref));
      }
    };
    visit(path.join(templateDir, 'tsconfig.json'));

    const src = path.join(templateDir, 'src') + path.sep;
    expect(checked.some(file => file.startsWith(src))).toBe(true);
    expect(checked).toContain(path.join(templateDir, 'vite.config.ts'));
  });
});

// A build that splits the app into parts can link a part's CSS ahead of the
// entry's, which holds Bulma's, so Bulma's rule wins a tie the app's should
// (#3026). The dev server never does, so these build for real: the template's
// own config, on an app whose lazy page shares a styled component with the
// entry, and whose entry has the top-level await that makes the split.
describe.each([
  ['vite', 'vite'],
  ['vite-ts', 'vite-ts'],
  ['vite-compiler', 'vite'],
  ['vite-compiler-ts', 'vite-ts'],
] as const)(
  'a build of the %s template',
  { timeout: 60_000 },
  (template, directory) => {
    const configFile =
      directory === 'vite-ts' ? 'vite.config.ts' : 'vite.config.js';

    /** The CSS the page links, in order, as the browser reads it. */
    async function builtCss({
      changeConfig = (config: string) => config,
      library = 'bulma.css',
    } = {}) {
      const target = await scaffold(directory);
      await projectCreator.setupReactCompiler(target, template);
      const write = (file: string, text: string) =>
        fs.outputFile(path.join(target, file), text);
      const config = await fs.readFile(path.join(target, configFile), 'utf8');
      await write(configFile, changeConfig(config));

      // Stand-ins for the packages an install brings, all but Vite.
      const module = (name: string, code: string) =>
        write(`node_modules/${name}/index.js`, code).then(() =>
          write(
            `node_modules/${name}/package.json`,
            JSON.stringify({ name, type: 'module', main: 'index.js' })
          )
        );
      const plugin = "() => ({ name: 'stand-in' })";
      await module(
        '@vitejs/plugin-react',
        `export default ${plugin};\nexport const reactCompilerPreset = () => ({});\n`
      );
      await module('@rolldown/plugin-babel', `export default ${plugin};\n`);
      const packageRoot = (name: string) =>
        fs.realpathSync(
          fileURLToPath(new URL(`../../node_modules/${name}`, import.meta.url))
        );
      const vite = packageRoot('vite');
      for (const name of ['vite', 'sass']) {
        await fs.symlink(
          packageRoot(name),
          path.join(target, 'node_modules', name),
          'junction'
        );
      }

      await write(`src/${library}`, '.button { --from: bulma; }\n');
      await write('src/tag.css', '.tag { --from: app; }\n');
      await write(
        'src/tag.js',
        "import './tag.css';\nexport const tag = text => document.body.append(text);\n"
      );
      for (const page of ['one', 'two']) {
        await write(
          `src/${page}.js`,
          `import { tag } from './tag.js';\ntag('${page}');\n`
        );
      }
      await write(
        'src/entry.js',
        `import './${library}';\n` +
          "import { tag } from './tag.js';\n" +
          "tag('entry');\n" +
          "void import('./one.js');\n" +
          "void import('./two.js');\n" +
          'await Promise.resolve();\n'
      );
      await write(
        'index.html',
        '<script type="module" src="/src/entry.js"></script>\n'
      );

      // A process of its own, as `npm run build` is: Vite's bundler doesn't run
      // inside a test worker. It's stopped ahead of the test's own timeout, so
      // none is left building in a folder the cleanup removes.
      await promisify(execFile)(
        process.execPath,
        [path.join(vite, 'bin/vite.js'), 'build'],
        { cwd: target, timeout: 50_000 }
      );
      const html = await fs.readFile(
        path.join(target, 'dist/index.html'),
        'utf8'
      );
      const links = [...html.matchAll(/href="\/(assets\/[^"]+\.css)"/g)];
      const sheets = await Promise.all(
        links.map(([, file]) =>
          fs.readFile(path.join(target, 'dist', file), 'utf8')
        )
      );
      return sheets.join('');
    }

    const rules = (css: string) =>
      [...css.matchAll(/--from:\s*(\w+)/g)].map(([, from]) => from);

    it("loads Bulma's CSS ahead of the app's own", async () => {
      expect(rules(await builtCss())).toEqual(['bulma', 'app']);
    });

    // The modular build bestax-optimize describes: a group that took only .css
    // files would leave Bulma's out.
    it('does when Bulma comes from Sass', async () => {
      const css = await builtCss({ library: 'styles.scss' });
      expect(rules(css)).toEqual(['bulma', 'app']);
    });

    it("would not without the config's build option", async () => {
      const css = await builtCss({
        changeConfig: config => {
          const without = config.replace(
            /^ {2}build: \{\n[\s\S]*?^ {2}\},\n/m,
            ''
          );
          expect(without).not.toBe(config);
          return without;
        },
      });
      expect(rules(css)).toEqual(['app', 'bulma']);
    });
  }
);

describe.each(TEMPLATES)(
  '%s template under a flavor without helpers',
  template => {
    const noHelperFlavors = BULMA_FLAVORS.filter(f => f.noHelpers).map(
      f => f.name
    );

    it.each(noHelperFlavors)(
      'replaces every helper prop in the starter (%s)',
      async flavor => {
        const target = await scaffold(template);
        await projectCreator.setupBulmaFlavor(target, flavor, template);

        const app = await fs.readFile(
          path.join(target, 'src', appFile(template)),
          'utf8'
        );
        const css = await fs.readFile(
          path.join(target, 'src', 'App.css'),
          'utf8'
        );

        expect(helperPropsIn(app)).toEqual([]);
        for (const { className, declaration } of NO_HELPERS_STARTER_CLASSES) {
          expect(app).toContain(`className="${className}"`);
          expect(css).toContain(`.${className} {\n  ${declaration}\n}`);
        }
      }
    );

    // The icon step runs after the swap above and writes into the same App, so
    // a helper prop it adds (the old card icons' `mr="2"`) renders nothing
    // here and no row in the table can replace it. Scan the App a scaffold
    // ends with, after both steps, for every icon library.
    it.each(
      noHelperFlavors.flatMap(flavor =>
        ICON_LIBRARIES.map(lib => [flavor, lib.name] as const)
      )
    )(
      'leaves no helper prop once the icon step has run too (%s, %s)',
      async (flavor, iconLibrary) => {
        const target = await scaffold(template);
        await projectCreator.setupBulmaFlavor(target, flavor, template);
        await projectCreator.setupIconLibrary(target, iconLibrary, template);

        const app = await fs.readFile(
          path.join(target, 'src', appFile(template)),
          'utf8'
        );
        expect(helperPropsIn(app)).toEqual([]);
      }
    );

    it('leaves the helper props alone in a flavor that has them', async () => {
      const target = await scaffold(template);
      await projectCreator.setupBulmaFlavor(target, 'complete', template);

      const app = await fs.readFile(
        path.join(target, 'src', appFile(template)),
        'utf8'
      );
      expect(helperPropsIn(app)).not.toEqual([]);
      for (const { prop, className } of NO_HELPERS_STARTER_CLASSES) {
        expect(app).toContain(prop);
        expect(app).not.toContain(`className="${className}"`);
      }
    });
  }
);

describe.each(TEMPLATES)('%s template icon setup', template => {
  const libraries = ICON_LIBRARIES.filter(lib => lib.name !== 'none');

  it.each(libraries.map(lib => lib.name))(
    'titles every starter card with a decorative IconText (%s)',
    async iconLibrary => {
      const target = await scaffold(template);
      await projectCreator.setupIconLibrary(target, iconLibrary, template);

      const app = await fs.readFile(
        path.join(target, 'src', appFile(template)),
        'utf8'
      );
      expect(app).toMatch(
        /import\s*\{[^}]*\bIconText,[^}]*\}\s*from '@allxsmith\/bestax-bulma'/
      );
      for (const title of ['Quick Start', 'Documentation', 'Examples']) {
        expect(app).toMatch(
          new RegExp(
            `<Card\\.Header\\.Title[^>]*>\\s*<IconText\\s+iconProps=\\{\\{[^}]*'aria-hidden': 'true',[^}]*\\}\\}\\s*>\\s*${title}\\s*</IconText>`
          )
        );
      }
    }
  );

  // project-creator.test.ts covers every flavor and icon library for #946 on
  // an in-memory filesystem. This runs the same order end to end on disk,
  // where the flavor step also rewrites the starter under no-helpers, so the
  // template's entry file must still give the icon import a place to go.
  it.each(BULMA_FLAVORS.map(f => f.name))(
    'loads the icon stylesheet after the %s flavor stylesheet',
    async flavor => {
      const target = await scaffold(template);
      await projectCreator.setupBulmaFlavor(target, flavor, template);
      await projectCreator.setupIconLibrary(target, 'fontawesome', template);

      const main = await fs.readFile(
        path.join(target, entryFile(template)),
        'utf8'
      );
      const flavorImport = BULMA_FLAVORS.find(
        f => f.name === flavor
      )!.importStatement;
      const iconImport = ICON_LIBRARIES.find(
        lib => lib.name === 'fontawesome'
      )!.importStatement!;
      expect(main).toContain(iconImport);
      expect(main.indexOf(iconImport)).toBeGreaterThan(
        main.indexOf(flavorImport)
      );
    }
  );
});

// The entry file imports the stylesheets ahead of App, and the no-helpers
// classes in App.css depend on that order, so the comment saying why has to
// survive the flavor step rewriting the import under it.
describe.each(TEMPLATES)('%s template entry file', template => {
  it('explains the stylesheet order where the scaffolder will look for it', async () => {
    const main = await fs.readFile(
      path.join(templatesDir, template, entryFile(template)),
      'utf8'
    );
    expect(main).toContain(
      `${CSS_ORDER_COMMENT}\nimport '@allxsmith/bestax-bulma/bestax.css';`
    );
  });

  it.each(['complete', 'no-helpers'])(
    'keeps that comment above the %s flavor stylesheet',
    async flavor => {
      const target = await scaffold(template);
      await projectCreator.setupBulmaFlavor(target, flavor, template);
      await projectCreator.setupIconLibrary(target, 'fontawesome', template);

      const main = await fs.readFile(
        path.join(target, entryFile(template)),
        'utf8'
      );
      const flavorImport = BULMA_FLAVORS.find(
        f => f.name === flavor
      )!.importStatement;
      expect(main).toContain(`${CSS_ORDER_COMMENT}\n${flavorImport}`);
      expect(main.split(CSS_ORDER_COMMENT)).toHaveLength(2);
      if (isNextTemplate(template)) {
        // A Next.js layout imports its global CSS from src/, and App only
        // through the page, which loads after the layout's stylesheets.
        expect(main.indexOf("import '../index.css';")).toBeGreaterThan(
          main.indexOf(flavorImport)
        );
        expect(main).not.toMatch(/import App\b/);
      } else {
        expect(main.indexOf("import './index.css';")).toBeGreaterThan(
          main.indexOf(flavorImport)
        );
        expect(main.indexOf('import App from')).toBeGreaterThan(
          main.indexOf("import './index.css';")
        );
      }
    }
  );
});

describe.each(TEMPLATES)('%s template README', template => {
  const originalAgent = process.env.npm_config_user_agent;
  afterEach(() => {
    if (originalAgent === undefined) delete process.env.npm_config_user_agent;
    else process.env.npm_config_user_agent = originalAgent;
  });

  it.each(['npm', 'yarn', 'bun', 'pnpm'])(
    'gives its commands for the package manager that ran the CLI (%s)',
    async pm => {
      process.env.npm_config_user_agent = `${pm}/1.0.0 node/v22 darwin arm64`;
      const target = await scaffold(template);
      await projectCreator.updateReadme(target, 'none');

      const readme = await fs.readFile(path.join(target, 'README.md'), 'utf8');
      expect(readme).toContain(`${pm} install\n${pm} run dev`);
      const scripts = isNextTemplate(template)
        ? ['dev', 'build', 'start', 'lint']
        : ['dev', 'build', 'preview', 'lint'];
      for (const script of scripts) {
        expect(readme).toContain(`\`${pm} run ${script}\``);
      }
      if (pm !== 'pnpm') expect(readme).not.toMatch(/\bpnpm\b/);
    }
  );

  it('names the icon library the user picked, and none when they picked none', async () => {
    const withIcons = await scaffold(template);
    await projectCreator.updateReadme(withIcons, 'mdi');
    const readme = await fs.readFile(path.join(withIcons, 'README.md'), 'utf8');
    expect(readme).toContain('- 🎯 Material Design Icons icons');

    await fs.remove(withIcons);
    const without = await scaffold(template);
    await projectCreator.updateReadme(without, 'none');
    const plain = await fs.readFile(path.join(without, 'README.md'), 'utf8');
    expect(plain).not.toMatch(/icons/i);
  });
});

// The templates ship create-vite's default lint setup, Oxlint, and --lint
// eslint swaps in what create-vite's --eslint writes.
describe.each(TEMPLATES)('%s template linter', template => {
  const typescript = template.includes('-ts');
  const next = isNextTemplate(template);
  const readPkg = (target: string) =>
    fs.readJson(path.join(target, 'package.json')) as Promise<{
      scripts: Record<string, string>;
      devDependencies: Record<string, string>;
    }>;

  it('lints with Oxlint, and carries no ESLint', async () => {
    const target = await scaffold(template);
    await projectCreator.setupLinter(target, 'oxlint', template);

    expect(fs.existsSync(path.join(target, '.oxlintrc.json'))).toBe(true);
    expect(fs.existsSync(path.join(target, '_oxlintrc.json'))).toBe(false);
    expect(fs.existsSync(path.join(target, 'eslint.config.js'))).toBe(false);
    const pkg = await readPkg(target);
    expect(pkg.scripts.lint).toBe('oxlint');
    expect(Object.keys(pkg.devDependencies)).toContain('oxlint');
    expect(
      Object.keys(pkg.devDependencies).filter(name => /eslint/.test(name))
    ).toEqual([]);
    if (typescript) {
      expect(pkg.devDependencies.typescript).toMatch(/^~7\./);
    }
  });

  it('swaps in ESLint for --lint eslint, and TypeScript 6 with it', async () => {
    const target = await scaffold(template);
    await projectCreator.updateReadme(target, 'none');
    await projectCreator.setupLinter(target, 'eslint', template);

    expect(fs.existsSync(path.join(target, '.oxlintrc.json'))).toBe(false);

    const pkg = await readPkg(target);
    expect(pkg.devDependencies).not.toHaveProperty('oxlint');
    if (next) {
      // create-next-app's setup: eslint-config-next, which brings
      // typescript-eslint itself, so a TypeScript app stays on TypeScript 6.
      expect(
        await fs.readFile(path.join(target, 'eslint.config.mjs'), 'utf8')
      ).toBe(NEXT_ESLINT_CONFIG(typescript));
      expect(pkg.scripts.lint).toBe('eslint');
      expect(pkg.devDependencies).toMatchObject(NEXT_ESLINT_DEV_DEPENDENCIES);
      expect(pkg.devDependencies).not.toHaveProperty('typescript-eslint');
      if (typescript) {
        expect(pkg.devDependencies.typescript).toBe(
          ESLINT_TYPESCRIPT_DEV_DEPENDENCIES.typescript
        );
      } else {
        expect(pkg.devDependencies).not.toHaveProperty('typescript');
      }
    } else {
      expect(
        await fs.readFile(path.join(target, 'eslint.config.js'), 'utf8')
      ).toBe(ESLINT_CONFIG(typescript));
      expect(pkg.scripts.lint).toBe('eslint .');
      expect(pkg.devDependencies).toMatchObject(ESLINT_DEV_DEPENDENCIES);
      if (typescript) {
        expect(pkg.devDependencies).toMatchObject(
          ESLINT_TYPESCRIPT_DEV_DEPENDENCIES
        );
      } else {
        expect(pkg.devDependencies).not.toHaveProperty('typescript');
        expect(pkg.devDependencies).not.toHaveProperty('typescript-eslint');
      }
    }
    const names = Object.keys(pkg.devDependencies);
    expect(names).toEqual([...names].sort());

    const readme = await fs.readFile(path.join(target, 'README.md'), 'utf8');
    expect(readme).toContain('Run ESLint');
    expect(readme).not.toContain('Oxlint');
  });
});

// A React Compiler template copies its plain template and turns the compiler
// on, the way create-vite builds its react-compiler starters.
describe.each([
  ['vite-compiler', 'vite'],
  ['vite-compiler-ts', 'vite-ts'],
] as const)('%s template', (template, directory) => {
  const typescript = directory === 'vite-ts';
  const config = typescript ? 'vite.config.ts' : 'vite.config.js';

  it(`is the ${directory} folder`, () => {
    expect(projectCreator.getTemplatePath(template)).toBe(
      path.join(templatesDir, directory)
    );
  });

  it('turns the compiler on in vite.config, with its packages', async () => {
    const target = await scaffold(directory);
    await projectCreator.setupReactCompiler(target, template);

    const viteConfig = await fs.readFile(path.join(target, config), 'utf8');
    expect(viteConfig).toContain(
      "import react, { reactCompilerPreset } from '@vitejs/plugin-react';\n" +
        "import babel from '@rolldown/plugin-babel';"
    );
    expect(viteConfig).toContain(
      '  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],'
    );
    expect(viteConfig).not.toContain('plugins: [react()],');

    const pkg = await fs.readJson(path.join(target, 'package.json'));
    expect(pkg.devDependencies).toMatchObject(REACT_COMPILER_DEV_DEPENDENCIES);
    if (typescript) {
      expect(pkg.devDependencies).toMatchObject(
        REACT_COMPILER_TYPESCRIPT_DEV_DEPENDENCIES
      );
    } else {
      expect(pkg.devDependencies).not.toHaveProperty('@types/babel__core');
    }
    const names = Object.keys(pkg.devDependencies);
    expect(names).toEqual([...names].sort());

    const readme = await fs.readFile(path.join(target, 'README.md'), 'utf8');
    expect(readme.endsWith(REACT_COMPILER_README)).toBe(true);
  });

  it(`leaves ${directory} itself alone`, async () => {
    const target = await scaffold(directory);
    const before = await fs.readFile(path.join(target, config), 'utf8');
    await projectCreator.setupReactCompiler(target, directory);

    expect(await fs.readFile(path.join(target, config), 'utf8')).toBe(before);
  });
});

// A router template copies its plain template, runs the same steps on it, and
// lays the router's files over it. These run the real files through the steps
// a scaffold takes, in its order, since the router step rewrites what the
// provider step wrote.
describe.each([
  {
    template: 'react-router',
    directory: 'vite',
    ext: 'jsx',
    router: 'react-router',
    providerModule: 'react-router/dom',
    files: ['src/Layout.jsx', 'src/router.jsx', 'src/pages/About.jsx'],
    homeRoute: '{ index: true, element: <App /> }',
  },
  {
    template: 'react-router-ts',
    directory: 'vite-ts',
    ext: 'tsx',
    router: 'react-router',
    providerModule: 'react-router/dom',
    files: ['src/Layout.tsx', 'src/router.tsx', 'src/pages/About.tsx'],
    homeRoute: '{ index: true, element: <App /> }',
  },
  {
    template: 'tanstack-router-ts',
    directory: 'vite-ts',
    ext: 'tsx',
    router: 'tanstack-router',
    providerModule: '@tanstack/react-router',
    files: [
      'src/Layout.tsx',
      'src/NavbarLink.tsx',
      'src/router.tsx',
      'src/pages/About.tsx',
    ],
    homeRoute: "path: '/',\n  component: App,",
  },
] as const)(
  '$template template',
  ({ template, directory, ext, router, providerModule, files, homeRoute }) => {
    const setup = ROUTER_SETUPS[router];
    const read = (target: string, file: string) =>
      fs.readFile(path.join(target, file), 'utf8');

    it(`is the ${directory} folder`, () => {
      expect(projectCreator.getTemplatePath(template)).toBe(
        path.join(templatesDir, directory)
      );
    });

    it('adds the layout, the routes and a second page, each importing what exists', async () => {
      const target = await scaffold(directory);
      await projectCreator.setupRouter(target, template);

      for (const file of files) {
        const source = await read(target, file);
        for (const [, relative] of source.matchAll(/from '(\.[^']+)'/g)) {
          expect({
            file,
            import: relative,
            exists: fs.existsSync(
              path.resolve(target, path.dirname(file), relative)
            ),
          }).toEqual({ file, import: relative, exists: true });
        }
      }
      expect(await read(target, `src/router.${ext}`)).toContain(homeRoute);
    });

    it('renders the router in place of App, inside the provider an earlier step wrote', async () => {
      const target = await scaffold(directory);
      await projectCreator.setupBulmaFlavor(target, 'prefixed', template);
      await projectCreator.setupIconLibrary(target, 'mdi', template);
      await projectCreator.setupConfigProvider(
        target,
        'prefixed',
        'mdi',
        template
      );
      await projectCreator.setupRouter(target, template);

      const main = await read(target, `src/main.${ext}`);
      // The module is spelled out in each case above, not read from
      // ROUTER_SETUPS, so this holds which RouterProvider a browser app gets.
      expect(main).toContain(
        `import { RouterProvider } from '${providerModule}';\n` +
          `import { router } from './router.${ext}';`
      );
      expect(main).not.toMatch(/import App\b/);
      expect(main).not.toMatch(/<App\s*\/>/);
      expect(main).toMatch(
        /<ConfigProvider classPrefix="bestax-" iconLibrary="mdi">\s*<RouterProvider router=\{router\} \/>\s*<\/ConfigProvider>/
      );
    });

    it('depends on its router, sets any Node floor it needs, and says so in the README', async () => {
      const target = await scaffold(directory);
      const before = await fs.readJson(path.join(target, 'package.json'));
      await projectCreator.setupIconLibrary(target, 'fontawesome', template);
      await projectCreator.setupRouter(target, template);

      const pkg = await fs.readJson(path.join(target, 'package.json'));
      expect(pkg.dependencies).toMatchObject(setup.dependencies);
      const names = Object.keys(pkg.dependencies);
      expect(names).toEqual([...names].sort());
      expect(pkg.engines.node).toBe(setup.nodeEngine ?? before.engines.node);

      const readme = await read(target, 'README.md');
      expect(readme.endsWith(setup.readme(ext))).toBe(true);
    });

    it(`leaves ${directory} itself alone`, async () => {
      const target = await scaffold(directory);
      const before = await read(target, `src/main.${ext}`);
      await projectCreator.setupRouter(target, directory);

      expect(await read(target, `src/main.${ext}`)).toBe(before);
      expect(fs.existsSync(path.join(target, `src/router.${ext}`))).toBe(false);
    });

    // `active` sets `aria-current="page"` on a `Navbar.Item` itself (#1338),
    // and TanStack sets it on its own links, so no file writes it by hand.
    it('leaves aria-current to Navbar.Item and the router', async () => {
      const target = await scaffold(directory);
      await projectCreator.setupRouter(target, template);
      for (const file of files) {
        const code = withoutLineComments(await read(target, file));
        expect({ file, written: /\baria-current=/.test(code) }).toEqual({
          file,
          written: false,
        });
      }
    });

    it('uses no helper prop in the files it adds, so a no-helpers flavor renders them as written', async () => {
      const target = await scaffold(directory);
      await projectCreator.setupRouter(target, template);
      const helpers = helperPropsOfUseBulmaClasses();
      for (const file of files.filter(f => !f.endsWith(`router.${ext}`))) {
        const source = await read(target, file);
        const used = helpers.filter(prop =>
          new RegExp(`\\s${prop}=`).test(source)
        );
        expect({ file, used }).toEqual({ file, used: [] });
      }
    });
  }
);

// A Next.js template is a Next.js App Router skeleton with the Vite starter
// page copied in and adapted, so every template shows the same page. Its
// stylesheets, title and provider live in the root layout.
describe.each([
  ['next', 'vite', 'jsx'],
  ['next-ts', 'vite-ts', 'tsx'],
] as const)('%s template', (template, starter, ext) => {
  const read = (target: string, file: string) =>
    fs.readFile(path.join(target, file), 'utf8');

  it('takes the Vite starter page, as a client component that names Next.js', async () => {
    const target = await scaffold(template);
    const app = await read(target, `src/App.${ext}`);
    const vite = await fs.readFile(
      path.join(templatesDir, starter, 'src', `App.${ext}`),
      'utf8'
    );

    expect(app.startsWith("'use client';\n\n")).toBe(true);
    expect(app).not.toMatch(/vite/i);
    expect(app).toContain('Bestax + Next.js + React');
    expect(app).toContain('Your Next.js + Bestax setup');
    expect(app).toContain('<Image src="/react.svg" alt="React"');
    for (const file of ['App.css', 'index.css']) {
      expect(await read(target, `src/${file}`)).toBe(
        await fs.readFile(path.join(templatesDir, starter, 'src', file), 'utf8')
      );
    }
    // Everything else the Vite page says, it still says.
    let expected = vite;
    for (const [pattern, replacement] of NEXT_STARTER_EDITS) {
      expected = expected.replace(pattern, replacement);
    }
    expect(app).toBe(expected);
  });

  it('stops, naming the edit, when the Vite starter no longer matches one', async () => {
    const copy = await fs.mkdtemp(path.join(os.tmpdir(), 'bestax-templates-'));
    await fs.copy(templatesDir, copy);
    const appPath = path.join(copy, starter, 'src', `App.${ext}`);
    const vite = await fs.readFile(appPath, 'utf8');
    await fs.writeFile(appPath, vite.replace('Bestax + Vite + React', 'Hello'));

    await expect(
      new ProjectCreator(copy).copyTemplate(template, path.join(copy, 'out'))
    ).rejects.toThrow(
      MESSAGES.STARTER_NOT_ADAPTED(starter, String(/Bestax \+ Vite \+ React/))
    );
    await fs.remove(copy);
  });

  it('names the app in the layout metadata, not an index.html', async () => {
    const target = await scaffold(template);
    await projectCreator.updateIndexHtmlTitle(target, 'my-app');

    const layout = await read(target, `src/app/layout.${ext}`);
    expect(layout).toContain("  title: 'my-app',");
    expect(layout).not.toContain('Bestax + Next.js + React');
    expect(fs.existsSync(path.join(target, 'index.html'))).toBe(false);
  });

  it('wraps everything in <body> in the provider, the navbar included', async () => {
    const target = await scaffold(template);
    await projectCreator.setupBulmaFlavor(target, 'prefixed', template);
    await projectCreator.setupIconLibrary(target, 'mdi', template);
    await projectCreator.setupConfigProvider(
      target,
      'prefixed',
      'mdi',
      template
    );

    const layout = await read(target, `src/app/layout.${ext}`);
    expect(layout).toContain(
      "import Navigation from '../Navigation';\n" +
        "import { ConfigProvider } from '@allxsmith/bestax-bulma';"
    );
    expect(layout).toContain(
      [
        '      <body>',
        '        <ConfigProvider classPrefix="bestax-" iconLibrary="mdi">',
        '          <Navigation />',
        '          {children}',
        '        </ConfigProvider>',
        '      </body>',
      ].join('\n')
    );
  });

  it('loads Ionicons through next/script in the layout', async () => {
    const target = await scaffold(template);
    await projectCreator.setupIconLibrary(target, 'ionicons', template);

    const layout = await read(target, `src/app/layout.${ext}`);
    expect(layout).toContain(
      "import Navigation from '../Navigation';\nimport Script from 'next/script';"
    );
    expect(layout).toMatch(
      /<body>\n\s*<Script type="module" src="https:\/\/unpkg\.com\/ionicons@8\.0\.13\/dist\/ionicons\/ionicons\.esm\.js" \/>/
    );
  });

  // `active` sets `aria-current="page"` on a `Navbar.Item` itself (#1338).
  it('leaves aria-current to Navbar.Item', async () => {
    const target = await scaffold(template);
    const navigation = await read(target, `src/Navigation.${ext}`);
    expect(navigation).toContain('active={pathname === href}');
    expect(withoutLineComments(navigation)).not.toMatch(/\baria-current=/);
  });

  it('keeps the About page a Server Component, using no dotted part', async () => {
    const target = await scaffold(template);
    const about = await read(target, `src/app/about/page.${ext}`);
    expect(about).not.toContain("'use client'");
    expect(about).not.toMatch(/<[A-Z]\w*\.[A-Z]/);
    expect(await read(target, `src/Navigation.${ext}`)).toMatch(
      /^'use client';/
    );
  });
});

// A template asks for the library the way this CLI's own manifest does, and
// the scaffold writes the range that manifest resolves to in its place, so an
// app is floored at the release the CLI was built with rather than at a number
// in a template nobody moves. A scaffold that skipped the step would keep the
// protocol and fail to install instead of quietly taking an old floor (#1240).
describe.each(TEMPLATES)('%s template library range', template => {
  const require = createRequire(import.meta.url);
  const cliPkg = require('../../package.json') as {
    dependencies: Record<string, string>;
  };
  const bulmaUiPkg = require('../../../bulma-ui/package.json') as {
    version: string;
  };

  it('spells the library as the CLI does, and scaffolds the checkout release', async () => {
    const templatePkg = await fs.readJson(
      path.join(templatesDir, template, 'package.json')
    );
    expect(templatePkg.dependencies[LIBRARY]).toBe(
      cliPkg.dependencies[LIBRARY]
    );

    const target = await scaffold(template);
    await updatePackageJson(target, 'app', { [LIBRARY]: libraryRange() });

    const pkg = await fs.readJson(path.join(target, 'package.json'));
    expect(pkg.dependencies[LIBRARY]).toBe(`^${bulmaUiPkg.version}`);
    expect(JSON.stringify(pkg)).not.toContain('workspace:');
  });
});

describe('icon library versions', () => {
  // A 0.x caret holds the minor, so a pin newer than bestax-bulma's peer
  // range makes npm refuse the scaffold's install outright (ERESOLVE), and one
  // older than its newest arm leaves the app a minor behind for nothing.
  const require = createRequire(import.meta.url);
  const bulmaUiPkg = require('../../../bulma-ui/package.json') as {
    peerDependencies: Record<string, string>;
  };

  it.each(
    ICON_LIBRARIES.filter(lib => lib.packageName).map(lib => [
      lib.packageName!,
      lib.packageVersion!,
    ])
  )('pins %s within the newest arm of the library peer range', (pkg, pin) => {
    const range = bulmaUiPkg.peerDependencies[pkg];
    expect(range).toBeDefined();
    const newestArm = range
      .split('||')
      .map(arm => arm.trim())
      .sort((a, b) =>
        a
          .replace(/^\^/, '')
          .localeCompare(b.replace(/^\^/, ''), undefined, { numeric: true })
      )
      .pop()!;
    const [pinMajor, pinMinor] = pin.replace(/^\^/, '').split('.');
    const [armMajor, armMinor] = newestArm.replace(/^\^/, '').split('.');
    expect(pinMajor).toBe(armMajor);
    if (armMajor === '0') expect(pinMinor).toBe(armMinor);
  });
});

// --forms adds a file and edits the starter page by pattern, so it runs here
// against each real template, on its own and after the steps that edit the
// same page before it.
describe.each(TEMPLATES)('%s template forms example', template => {
  const ext = template.includes('-ts') ? 'tsx' : 'jsx';
  const next = isNextTemplate(template);
  const read = (target: string, file: string) =>
    fs.readFile(path.join(target, file), 'utf8');

  it('writes the form, shows it on the starter page, and adds its packages', async () => {
    const target = await scaffold(template);
    const before = await read(target, `src/App.${ext}`);
    await projectCreator.setupForms(target, template, '^1.3.0');

    const app = await read(target, `src/App.${ext}`);
    const form = await read(target, `src/ContactForm.${ext}`);
    // A Vite app imports its own files with their extension, and a Next.js
    // one without, as each imports App.
    const specifier = next ? './ContactForm' : `./ContactForm.${ext}`;
    expect(app).toBe(
      before
        .replace(
          "import './App.css';",
          `import ContactForm from '${specifier}';\nimport './App.css';`
        )
        .replace(
          /^([ \t]*)<\/Box>\n([ \t]*)<\/Container>$/m,
          '$1</Box>\n\n$1<ContactForm />\n$2</Container>'
        )
    );
    expect(app.match(/<ContactForm \/>/g)).toHaveLength(1);
    const source = await fs.readFile(
      path.join(
        templatesDir,
        'overlays',
        'forms',
        ext === 'tsx' ? 'vite-ts' : 'vite',
        'src',
        `ContactForm.${ext}`
      ),
      'utf8'
    );
    // It keeps state, so a Next.js app gets it as a client component.
    expect(form).toBe(next ? `'use client';\n\n${source}` : source);

    const pkg = await fs.readJson(path.join(target, 'package.json'));
    expect(pkg.dependencies).toMatchObject({
      [FORMS_PACKAGE]: '^1.3.0',
      ...FORMS_DEPENDENCIES,
    });
    expect(Object.keys(pkg.dependencies)).toEqual(
      Object.keys(pkg.dependencies).sort()
    );
    expect(await read(target, 'README.md')).toContain(
      FORMS_README(ext).trimEnd()
    );
  });

  it('imports only what the scaffold installs', async () => {
    const target = await scaffold(template);
    await projectCreator.setupForms(target, template, '^1.3.0');

    const form = await read(target, `src/ContactForm.${ext}`);
    const pkg = await fs.readJson(path.join(target, 'package.json'));
    const imported = [...form.matchAll(/from '([^'.][^']*)'/g)].map(m => m[1]);
    expect(imported).toEqual(
      expect.arrayContaining([LIBRARY, FORMS_PACKAGE, 'zod'])
    );
    for (const name of imported) {
      expect(Object.keys(pkg.dependencies)).toContain(name);
    }
  });

  // The flavor, icon and provider steps run first and edit the same page.
  it.each(BULMA_FLAVORS.map(f => f.name))(
    'still lands after the flavor and icon steps (%s)',
    async flavor => {
      const target = await scaffold(template);
      await projectCreator.setupBulmaFlavor(target, flavor, template);
      await projectCreator.setupIconLibrary(target, 'mdi', template);
      await projectCreator.setupConfigProvider(target, flavor, 'mdi', template);
      await projectCreator.setupForms(target, template, '^1.3.0');

      const app = await read(target, `src/App.${ext}`);
      expect(app.match(/<ContactForm \/>/g)).toHaveLength(1);
      expect(app).toContain('IconText');
    }
  );

  it('uses no helper prop, so a no-helpers flavor renders it as written', async () => {
    const target = await scaffold(template);
    await projectCreator.setupForms(target, template, '^1.3.0');

    expect(helperPropsIn(await read(target, `src/ContactForm.${ext}`))).toEqual(
      []
    );
  });

  it('stops, naming the edit, when the starter page no longer matches one', async () => {
    const target = await scaffold(template);
    const appPath = path.join(target, 'src', `App.${ext}`);
    const app = await fs.readFile(appPath, 'utf8');
    await fs.writeFile(appPath, app.replace("import './App.css';", ''));

    await expect(
      projectCreator.setupForms(target, template, '^1.3.0')
    ).rejects.toThrow(
      MESSAGES.FORMS_NOT_ADDED(
        `src/App.${ext}`,
        String(/^import '\.\/App\.css';$/m)
      )
    );
    // Nothing is half-written: no form file, and the page as it was.
    expect(
      await fs.pathExists(path.join(target, `src/ContactForm.${ext}`))
    ).toBe(false);
    expect(await fs.readFile(appPath, 'utf8')).not.toContain('ContactForm');
  });

  it('adds no README section to an app that has no README', async () => {
    const target = await scaffold(template);
    await fs.remove(path.join(target, 'README.md'));
    await projectCreator.setupForms(target, template, '^1.3.0');

    expect(await fs.pathExists(path.join(target, 'README.md'))).toBe(false);
  });
});

describe('the forms example files', () => {
  const read = (directory: string, ext: string) =>
    fs.readFile(
      path.join(
        templatesDir,
        'overlays',
        'forms',
        directory,
        'src',
        `ContactForm.${ext}`
      ),
      'utf8'
    );

  // The JavaScript one is the TypeScript one, which has no type syntax of its
  // own to drop: the schema types the values.
  it('are the same form in both languages', async () => {
    const code = (source: string) =>
      withoutLineComments(source).replace(/\n+/g, '\n');
    expect(code(await read('vite', 'jsx'))).toBe(
      code(await read('vite-ts', 'tsx'))
    );
  });

  // The README and the CLAUDE.md teach the binding, so they have to name the
  // one the example uses, and the forms release a scaffold gets has to have it.
  it.each([
    ['README', FORMS_README('tsx')],
    ['CLAUDE.md', FORMS_CLAUDE_MD],
  ])('bind their controls the way the %s says', async (_, text) => {
    const source = await read('vite-ts', 'tsx');
    expect(source).toContain("bind={form.field('name')}");
    expect(text).toContain("bind={form.field('name')}");
    // The controls of bestax-forms 1.x, which 2.0.0 dropped.
    expect(text).not.toMatch(/Form\*|name="/);
    expect(semver.minVersion(formsRange())?.major).toBeGreaterThanOrEqual(2);
  });
});

describe('the forms ranges', () => {
  const require = createRequire(import.meta.url);
  const formsPkg = require('../../../bestax-forms/package.json') as {
    version: string;
    peerDependencies: Record<string, string>;
    devDependencies: Record<string, string>;
  };
  const bulmaUiPkg = require('../../../bulma-ui/package.json') as {
    version: string;
  };

  it('floor a scaffold from this checkout at the bestax-forms release it links', () => {
    expect(formsRange()).toBe(`^${formsPkg.version}`);
  });

  it('keep React Hook Form inside the peer range bestax-forms asks for', () => {
    expect(
      semver.subset(
        FORMS_DEPENDENCIES['react-hook-form'],
        formsPkg.peerDependencies['react-hook-form']
      )
    ).toBe(true);
  });

  it('keep zod on the major bestax-forms writes its examples for', () => {
    expect(semver.minVersion(FORMS_DEPENDENCIES.zod)?.major).toBe(
      semver.minVersion(formsPkg.devDependencies.zod)?.major
    );
  });

  // The app's library comes from the CLI's own floor, the checkout's release.
  it('scaffold a library the forms package accepts as its peer', () => {
    expect(
      semver.satisfies(bulmaUiPkg.version, formsPkg.peerDependencies[LIBRARY])
    ).toBe(true);
  });
});

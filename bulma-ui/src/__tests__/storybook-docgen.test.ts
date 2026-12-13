// @vitest-environment node
/**
 * The Storybook docs pages read Storybook's server-side docgen, which
 * `.storybook/docgen.mjs` adjusts as its own comment says (#2657). An
 * overview shows a doc comment's prose without its block tags (#1642).
 */
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'fs';
import { tmpdir } from 'os';
import { join, relative, sep } from 'path';
import { readDeclarationDocs } from 'storybook/internal/common';
import { parseReferenceModule } from 'storybook/internal/csf-tools';
import * as ts from 'typescript';
import { compilerOptions } from './type-program';
import { sourceFiles } from './sourceFiles';

interface Owner {
  name: string;
  fileName: string;
}
interface Prop {
  description?: string;
  parent?: Owner;
  declarations?: Owner[];
}
interface Entry {
  description?: string;
  argTypes?: Record<string, { description?: string }>;
  reactComponentMeta?: {
    filePath: string;
    exportName: string;
    displayName?: string;
    props: Record<string, Prop>;
  };
  subcomponents?: Record<string, Entry>;
  [key: string]: unknown;
}
type Provider = (input: unknown) => Promise<Entry | undefined>;
interface DocgenModule {
  helperInterfaces(dir?: string): Set<string>;
  isHelperProp(prop: Prop, helpers: Set<string>): boolean;
  currentHelperInterfaces(
    cache: Record<string, unknown>,
    dir?: string
  ): Set<string>;
  compoundDocs(
    file: string,
    exportName: string
  ): { description: string; tags: Record<string, string[]> } | undefined;
  readStoryMeta(storyFile: string):
    | {
        namesComponent: boolean;
        component?: { file: string; exportName: string };
        argTypes: Set<string>;
      }
    | undefined;
  editPayload(
    payload: Entry | undefined,
    helpers: Set<string>,
    cwd?: string
  ): Entry | undefined;
  createDocgenProvider(): (next: Provider) => Provider;
}

const SRC = join(__dirname, '..');
const LIBRARY = join(SRC, '..');
const HELPERS = join(SRC, 'helpers');

let docgen: DocgenModule;
beforeAll(async () => {
  // By a path the type check doesn't follow: the module is plain JavaScript,
  // for Storybook's docgen worker to import.
  const path = '../../.storybook/docgen.mjs';
  docgen = (await import(/* @vite-ignore */ path)) as DocgenModule;
});

const parse = (file: string) =>
  ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true
  );

/** Each `export const X = withSubComponents(…)` in the library's source. */
function compounds() {
  return sourceFiles(SRC).flatMap(file =>
    parse(file).statements.flatMap(statement =>
      ts.isVariableStatement(statement) &&
      statement.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)
        ? statement.declarationList.declarations.flatMap(d =>
            ts.isIdentifier(d.name) &&
            d.initializer &&
            ts.isCallExpression(d.initializer) &&
            d.initializer.expression.getText() === 'withSubComponents'
              ? [{ file, name: d.name.text }]
              : []
          )
        : []
    )
  );
}

const where = (file: string) => relative(SRC, file).split(sep).join('/');

describe('helperInterfaces', () => {
  let declaring: Set<string>;
  beforeAll(() => {
    // The interfaces that declare a member of BulmaClassesProps, as the type
    // checker reads it.
    const file = join(HELPERS, 'useBulmaClasses.tsx');
    const program = ts.createProgram([file], compilerOptions());
    const checker = program.getTypeChecker();
    const declaration = program
      .getSourceFile(file)!
      .statements.find(
        (s): s is ts.InterfaceDeclaration =>
          ts.isInterfaceDeclaration(s) && s.name.text === 'BulmaClassesProps'
      )!;
    const type = checker.getTypeAtLocation(declaration);
    declaring = new Set(
      checker.getPropertiesOfType(type).flatMap(prop =>
        (prop.declarations ?? []).flatMap(d => {
          const owner = d.parent;
          return ts.isInterfaceDeclaration(owner) ? [owner.name.text] : [];
        })
      )
    );
  }, 60_000);

  it('names every interface a helper prop is declared in, and no other', () => {
    const helpers = docgen.helperInterfaces();
    expect(declaring.size).toBeGreaterThan(0);
    expect([...declaring].filter(name => !helpers.has(name))).toEqual([]);
    expect(
      [...helpers].filter(
        name => name !== 'BulmaClassesProps' && !declaring.has(name)
      )
    ).toEqual([]);
  });
});

describe('helperInterfaces in a folder of its own', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'helpers-'));
    mkdirSync(join(dir, '__tests__'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('follows every declaration of a name, and none in stories or tests', () => {
    writeFileSync(
      join(dir, 'a.ts'),
      'export interface BulmaClassesProps extends Omit<A, "x">, B {}\n'
    );
    writeFileSync(join(dir, 'b.ts'), 'export interface A {}\n');
    writeFileSync(join(dir, 'c.ts'), 'export interface A extends C {}\n');
    writeFileSync(
      join(dir, 'd.tsx'),
      'export interface B {}\nexport interface C {}\n'
    );
    writeFileSync(
      join(dir, 'e.stories.tsx'),
      'export interface B extends D {}\nexport interface D {}\n'
    );
    expect([...docgen.helperInterfaces(dir)].sort()).toEqual([
      'A',
      'B',
      'BulmaClassesProps',
      'C',
    ]);
  });

  it('reads the folder again once a file in it changes', () => {
    const file = join(dir, 'a.ts');
    writeFileSync(file, 'export interface BulmaClassesProps {}\n');
    const cache = {};
    expect([...docgen.currentHelperInterfaces(cache, dir)]).toEqual([
      'BulmaClassesProps',
    ]);
    writeFileSync(
      file,
      'export interface BulmaClassesProps extends A {}\nexport interface A {}\n'
    );
    utimesSync(file, new Date(), new Date(Date.now() + 60_000));
    expect([...docgen.currentHelperInterfaces(cache, dir)].sort()).toEqual([
      'A',
      'BulmaClassesProps',
    ]);
  });
});

describe('isHelperProp', () => {
  const helpers = new Set(['BulmaClassesProps', 'BulmaSpacingProps']);
  const spacing = (fileName: string) => ({
    name: 'BulmaSpacingProps',
    fileName,
  });

  it('is a prop only a helper interface declares, in source or in types', () => {
    expect(
      docgen.isHelperProp(
        { declarations: [spacing('src/helpers/useSpacingClasses.tsx')] },
        helpers
      )
    ).toBe(true);
    expect(
      docgen.isHelperProp(
        {
          declarations: [
            spacing('../bulma-ui/dist/types/helpers/useSpacingClasses.d.ts'),
          ],
        },
        helpers
      )
    ).toBe(true);
    expect(
      docgen.isHelperProp(
        { parent: spacing('src/helpers/useSpacingClasses.tsx') },
        helpers
      )
    ).toBe(true);
  });

  it("isn't a prop the component declares itself, too", () => {
    const own = { name: 'BoxProps', fileName: 'src/elements/Box.tsx' };
    expect(docgen.isHelperProp({ declarations: [own] }, helpers)).toBe(false);
    expect(
      docgen.isHelperProp(
        {
          declarations: [spacing('src/helpers/useSpacingClasses.tsx'), own],
        },
        helpers
      )
    ).toBe(false);
  });

  it("isn't a prop of an interface by that name outside the helpers", () => {
    expect(
      docgen.isHelperProp(
        { declarations: [spacing('src/elements/Spacing.tsx')] },
        helpers
      )
    ).toBe(false);
    expect(docgen.isHelperProp({}, helpers)).toBe(false);
  });
});

describe('compoundDocs', () => {
  it("gives every compound component its base's doc comment, tags left out", () => {
    const found = compounds();
    expect(found.length).toBeGreaterThan(0);
    const missing: string[] = [];
    const tagged: string[] = [];
    for (const { file, name } of found) {
      const overview = docgen.compoundDocs(file, name)?.description;
      if (!overview) missing.push(`${where(file)}: ${name}`);
      else if (/(^|\s)@\w/.test(overview)) tagged.push(`${where(file)}`);
    }
    expect(missing).toEqual([]);
    expect(tagged).toEqual([]);
  });

  it('reads the base, not the export', () => {
    // `Figure` has a comment of its own, a line about its part. The page
    // shows its base's, as the API docs page does.
    const figure = join(SRC, 'elements', 'Figure.tsx');
    const docs = docgen.compoundDocs(figure, 'Figure');
    expect(docs?.description).toMatch(/^The `Figure` component renders/);
    // Its tags are the base's too, not the export's lone example.
    expect(Object.keys(docs?.tags ?? {})).toContain('function');
    expect(
      docgen.compoundDocs(join(SRC, 'components', 'Modal.tsx'), 'Modal')
        ?.description
    ).toMatch(/^The `Modal` component/);
  });

  it('follows a default export to its compound', () => {
    expect(
      docgen.compoundDocs(join(SRC, 'layout', 'Hero.tsx'), 'default')
        ?.description
    ).toMatch(/^The `Hero` component/);
  });

  it("is undefined for a component that isn't a compound", () => {
    expect(
      docgen.compoundDocs(join(SRC, 'elements', 'Box.tsx'), 'Box')
    ).toBeUndefined();
    expect(
      docgen.compoundDocs(join(SRC, 'elements', 'Box.tsx'), 'Missing')
    ).toBeUndefined();
  });
});

describe("the server docgen's overview of a component", () => {
  it('is the text TypeScript reads as its doc comment', () => {
    // Storybook reads a component's comment itself and cuts it at the first
    // block tag. #1642 printed the tags as text, so hold its reading to
    // TypeScript's on every documented declaration.
    const modules = new Map<string, ReturnType<typeof parseReferenceModule>>();
    const readModule = (file: string) => {
      if (!modules.has(file)) modules.set(file, parseReferenceModule(file));
      return modules.get(file);
    };
    const mismatches: Record<string, { page: string; typescript: string }> = {};
    let read = 0;
    for (const file of sourceFiles(SRC)) {
      for (const statement of parse(file).statements) {
        const names = ts.isVariableStatement(statement)
          ? statement.declarationList.declarations.flatMap(d =>
              ts.isIdentifier(d.name) ? [d.name.text] : []
            )
          : ts.isFunctionDeclaration(statement) && statement.name
            ? [statement.name.text]
            : [];
        const docs = ts.getJSDocCommentsAndTags(statement).filter(ts.isJSDoc);
        const doc = docs[docs.length - 1];
        if (!doc || names.length === 0) continue;
        const typescript = (ts.getTextOfJSDocComment(doc.comment) ?? '').trim();
        for (const name of names) {
          read++;
          const page =
            readDeclarationDocs({ path: file, exportName: name }, readModule)
              ?.description ?? '';
          if (page !== typescript) {
            mismatches[`${where(file)}: ${name}`] = { page, typescript };
          }
        }
      }
    }
    expect(read).toBeGreaterThan(0);
    expect(mismatches).toEqual({});
  });
});

describe('readStoryMeta', () => {
  it('reads whether a story names its component, and its argTypes', () => {
    const box = docgen.readStoryMeta(join(SRC, 'elements', 'Box.stories.tsx'));
    expect(box?.namesComponent).toBe(true);
    expect(box?.argTypes.has('m')).toBe(true);
    expect(box?.argTypes.has('mt')).toBe(false);
    expect(
      docgen.readStoryMeta(join(SRC, 'skill-examples', 'Icons.stories.tsx'))
        ?.namesComponent
    ).toBe(false);
  });

  it('finds the file its component is imported from', () => {
    expect(
      docgen.readStoryMeta(join(SRC, 'elements', 'Box.stories.tsx'))?.component
    ).toEqual({ file: join(SRC, 'elements', 'Box.tsx'), exportName: 'Box' });
    expect(
      docgen.readStoryMeta(join(SRC, 'layout', 'Hero.stories.tsx'))?.component
    ).toEqual({ file: join(SRC, 'layout', 'Hero.tsx'), exportName: 'default' });
  });

  it('is undefined for a file with no meta it can read', () => {
    expect(
      docgen.readStoryMeta(join(SRC, 'elements', 'Box.tsx'))
    ).toBeUndefined();
    // A spread might name the component, so it isn't read as naming none.
    const dir = mkdtempSync(join(tmpdir(), 'story-meta-'));
    try {
      const spread = join(dir, 'Spread.stories.tsx');
      writeFileSync(
        spread,
        "const meta = { ...shared, title: 'X' };\nexport default meta;\n"
      );
      expect(docgen.readStoryMeta(spread)).toBeUndefined();
      const quoted = join(dir, 'Quoted.stories.tsx');
      writeFileSync(
        quoted,
        "export default { 'component': X, argTypes: { 'm': {} } };\n"
      );
      expect(docgen.readStoryMeta(quoted)).toMatchObject({
        namesComponent: true,
        argTypes: new Set(['m']),
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('editPayload', () => {
  const helpers = new Set(['BulmaClassesProps', 'BulmaSpacingProps']);
  const helper = {
    declarations: [
      {
        name: 'BulmaSpacingProps',
        fileName: 'src/helpers/useSpacingClasses.tsx',
      },
    ],
  };
  const own = (owner: string, fileName: string) => ({
    declarations: [{ name: owner, fileName }],
  });
  const component = (
    fileName: string,
    exportName: string,
    owner: string
  ): Entry => ({
    description: '',
    argTypes: { mt: {}, hasShadow: {} },
    reactComponentMeta: {
      filePath: fileName,
      exportName,
      props: { mt: helper, hasShadow: own(owner, fileName) },
    },
  });

  it('leaves the helper props out of every table', () => {
    const payload: Entry = {
      ...component('src/elements/Box.tsx', 'Box', 'BoxProps'),
      path: './src/elements/Box.stories.tsx',
      subcomponents: {
        Part: component('src/elements/Box.tsx', 'Box', 'BoxProps'),
      },
    };
    const edited = docgen.editPayload(payload, helpers, LIBRARY)!;
    expect(Object.keys(edited.argTypes!)).toEqual(['hasShadow']);
    expect(Object.keys(edited.reactComponentMeta!.props)).toEqual([
      'hasShadow',
    ]);
    const part = edited.subcomponents!.Part;
    expect(Object.keys(part.argTypes!)).toEqual(['hasShadow']);
    expect(Object.keys(part.reactComponentMeta!.props)).toEqual(['hasShadow']);
    // Box isn't a compound, so its overview stays the server docgen's.
    expect(edited.description).toBe('');
  });

  it('keeps a helper prop the story lists in its argTypes', () => {
    const payload: Entry = {
      description: '',
      path: './src/elements/Box.stories.tsx',
      argTypes: { m: {}, mt: {} },
      reactComponentMeta: {
        filePath: 'src/elements/Box.tsx',
        exportName: 'Box',
        props: { m: helper, mt: helper },
      },
    };
    const edited = docgen.editPayload(payload, helpers, LIBRARY)!;
    expect(Object.keys(edited.argTypes!)).toEqual(['m']);
  });

  it('leads a deprecated prop with its note, as the API docs pages do', () => {
    const description = 'Makes the button full-width.';
    const payload: Entry = {
      path: './src/elements/Button.stories.tsx',
      argTypes: { isFullWidth: { description } },
      reactComponentMeta: {
        filePath: 'src/elements/Button.tsx',
        exportName: 'Button',
        props: {
          isFullWidth: {
            description,
            ...own('ButtonOwnProps', 'src/elements/Button.tsx'),
          },
        },
      },
    };
    const edited = docgen.editPayload(payload, helpers, LIBRARY)!;
    const shown =
      '**Deprecated.** Use `isFullwidth` instead — `isFullwidth` wins if ' +
      'both are set. Makes the button full-width.';
    expect(edited.argTypes!.isFullWidth.description).toBe(shown);
    expect(edited.reactComponentMeta!.props.isFullWidth.description).toBe(
      shown
    );
  });

  it("gives a polymorphic component's `as` its own props type's comment", () => {
    // The server docgen finds `as` in the polymorphic helper's unnamed type.
    const as = {
      description: 'The element or component to render.',
      declarations: [
        { name: 'TypeLiteral', fileName: 'src/helpers/polymorphic.ts' },
      ],
    };
    const payload: Entry = {
      path: './src/components/Dropdown.stories.tsx',
      subcomponents: {
        Item: {
          argTypes: { as: {} },
          reactComponentMeta: {
            filePath: 'src/components/Dropdown.tsx',
            exportName: 'Dropdown',
            displayName: 'Dropdown.Item',
            props: { as },
          },
        },
      },
    };
    const edited = docgen.editPayload(payload, helpers, LIBRARY)!;
    expect(edited.subcomponents!.Item.argTypes!.as.description).toMatch(
      /^The element type to render\./
    );
  });

  it("gives a compound its base's overview and tags", () => {
    const payload: Entry = {
      ...component('src/elements/Figure.tsx', 'Figure', 'FigureProps'),
      path: './src/elements/Figure.stories.tsx',
      jsDocTags: { example: ['<Figure>…</Figure>'] },
    };
    const docs = docgen.compoundDocs(
      join(SRC, 'elements', 'Figure.tsx'),
      'Figure'
    )!;
    const edited = docgen.editPayload(payload, helpers, LIBRARY)!;
    expect(edited.description).toBe(docs.description);
    expect(edited.jsDocTags).toEqual(docs.tags);
  });

  it('gives a compound its overview at basic detail too, from its story', () => {
    // Storybook's list of components keeps a payload with no props.
    const payload: Entry = {
      id: 'elements-figure',
      name: 'Figure',
      path: './src/elements/Figure.stories.tsx',
      description: 'Figure component with Caption subcomponent.',
      jsDocTags: {},
    };
    const edited = docgen.editPayload(payload, helpers, LIBRARY)!;
    expect(edited.description).toMatch(/^The `Figure` component renders/);
  });

  it('documents no component on a page whose story names none', () => {
    const payload: Entry = {
      ...component('src/elements/Icon.tsx', 'Icon', 'IconProps'),
      id: 'skills-icons',
      name: 'Icons',
      path: './src/skill-examples/Icons.stories.tsx',
      description: 'The `Icon` component …',
      jsDocTags: { see: ['x'] },
    };
    expect(docgen.editPayload(payload, helpers, LIBRARY)).toEqual({
      id: 'skills-icons',
      name: 'Icons',
      path: './src/skill-examples/Icons.stories.tsx',
      jsDocTags: {},
    });
  });

  it('passes no payload through', () => {
    expect(docgen.editPayload(undefined, helpers, LIBRARY)).toBeUndefined();
  });
});

describe('createDocgenProvider', () => {
  it('edits what the provider it wraps returns', async () => {
    const next = vi.fn(async () => ({
      path: './src/components/Modal.stories.tsx',
      description: '',
      reactComponentMeta: {
        filePath: join(SRC, 'components', 'Modal.tsx'),
        exportName: 'Modal',
        props: {},
      },
    }));
    const provider = docgen.createDocgenProvider()(next);
    const input = { entry: {} };
    const payload = await provider(input);
    expect(next).toHaveBeenCalledWith(input);
    expect(payload?.description).toMatch(/^The `Modal` component/);
  });
});

describe('.storybook/main.ts', () => {
  it('adds docgen.mjs after the providers before it, and keeps the server docgen', async () => {
    // A path the type check doesn't follow, as the story tests load it.
    const path = '../../.storybook/main';
    const { default: main } = (await import(/* @vite-ignore */ path)) as {
      default: {
        features?: { docgenServer?: boolean };
        experimental_docgenProvider: (
          existing: { moduleSpecifier: string }[]
        ) => Promise<{ moduleSpecifier: string }[]>;
      };
    };
    const react = { moduleSpecifier: '/react/docgen-worker.js' };
    const providers = await main.experimental_docgenProvider([react]);
    expect(providers[0]).toBe(react);
    expect(providers[providers.length - 1].moduleSpecifier).toBe(
      join(LIBRARY, '.storybook', 'docgen.mjs')
    );
    expect(main.features?.docgenServer).not.toBe(false);
  });
});

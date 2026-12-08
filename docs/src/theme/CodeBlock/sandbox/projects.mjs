/**
 * Builds the StackBlitz and CodeSandbox projects for one converted example.
 *
 * Both start from the create-bestax `vite-ts` template, so a sandbox looks
 * like the app `npm create bestax` makes. StackBlitz runs that Vite project
 * as it is. CodeSandbox gets the Create React App layout instead, the shape
 * its define API is known to open without an account.
 *
 * Pure: the template files, package versions and the packages beside the
 * library (`EXTRA_PACKAGES` in packages.mjs) come in as arguments, so the
 * docs bundle and the unit tests feed it the same template, and the
 * templates mirror's generator, which imports `isLintPackage` from here,
 * reads no more of the docs than this file.
 */

const LIBRARY = '@allxsmith/bestax-bulma';

/** Any stylesheet import from the library, whatever flavor it names. */
const LIBRARY_STYLESHEET =
  /^import '@allxsmith\/bestax-bulma\/[^']+\.css';\r?$/;
const LIBRARY_STYLESHEET_NAME =
  /^import '@allxsmith\/bestax-bulma\/([^']+\.css)';$/m;

/**
 * The stylesheets the library exports, each by the one path a sandbox imports
 * it under (`publishedSheet` gives the file).
 */
const LIBRARY_SHEETS = new Set([
  'bestax.css',
  'extras.css',
  'versions/bestax-prefixed.css',
  'versions/bestax-no-helpers.css',
  'versions/bestax-no-helpers-prefixed.css',
  'versions/bestax-no-dark-mode.css',
]);

/** Whether a sheet is a prefixed build, whose classes `bestax.css` lacks. */
const isPrefixed = sheet => sheet.endsWith('-prefixed.css');

/**
 * The library stylesheets a sandbox imports in place of the template's
 * `bestax.css`, in the example's order and each once: the ones among the
 * stylesheets an example imports, once one of them is a prefixed build, which
 * `bestax.css` can't stand in for. A sandbox is an app, so it imports what an app with that example
 * would. Otherwise this is empty and the template's `bestax.css` stays, since
 * it draws an example written for any other build as well. A path the library
 * doesn't export is left out, as is any stylesheet that isn't the library's.
 *
 * The page's preview differs: it keeps `bestax.css`, which every preview
 * shares, and adds the builds it has a loader for after it
 * (`FENCE_STYLESHEETS` in `src/components/ShadowPreview/shadowStyles.js`).
 *
 * @param {string[]} stylesheets The stylesheet paths an example imports, as
 *   `importedStylesheets` in `moduleLines.mjs` reads them.
 * @returns {string[]}
 */
export function librarySheetsIn(stylesheets) {
  const sheets = new Set(
    stylesheets
      .filter(path => path.startsWith(`${LIBRARY}/`))
      .map(path =>
        publishedSheet(path.slice(LIBRARY.length + 1)).slice('dist/'.length)
      )
      .filter(sheet => LIBRARY_SHEETS.has(sheet))
  );
  return [...sheets].some(isPrefixed) ? [...sheets] : [];
}

/**
 * The published file behind a stylesheet path the library exports, for a CDN
 * link, as its exports map has it: every sheet sits under `dist/`, whether the
 * path names `dist/` or not, and a `.min.css` path is the same file as its
 * `.css` one.
 *
 * @param {string} sheet A path inside the library, such as `bestax.css`.
 * @returns {string}
 */
export const publishedSheet = sheet =>
  `dist/${sheet.replace(/^dist\//, '').replace(/\.min\.css$/, '.css')}`;

/** The template files a sandbox is built from, by path in the template. */
export const TEMPLATE_FILES = [
  'index.html',
  'package.json',
  'public/bestax.svg',
  'src/index.css',
  'src/main.tsx',
  'tsconfig.app.json',
  'tsconfig.json',
  'tsconfig.node.json',
  'vite.config.ts',
];

/**
 * What each icon library needs in a project, following the icon guide: a
 * stylesheet inside its package, or for Ionicons a script, loaded from a CDN
 * because its package does not export the module a bundler would import.
 */
export const ICON_LIBRARIES = {
  fa: {
    package: '@fortawesome/fontawesome-free',
    stylesheet: 'css/all.min.css',
  },
  mdi: { package: '@mdi/font', stylesheet: 'css/materialdesignicons.min.css' },
  'material-icons': {
    package: 'material-icons',
    stylesheet: 'iconfont/material-icons.css',
  },
  'material-symbols': { package: 'material-symbols', stylesheet: 'index.css' },
  ion: { package: 'ionicons', script: 'dist/ionicons/ionicons.esm.js' },
};

/**
 * The icon libraries an example draws from. Font Awesome is the Icon
 * component's default and several components render icons of their own, so
 * it is always included; the others only when the example names them.
 *
 * @param {string} code
 * @returns {string[]}
 */
export function iconLibrariesIn(code) {
  const found = ['fa'];
  if (/\bmdi\b/.test(code)) found.push('mdi');
  if (/material-icons/.test(code)) found.push('material-icons');
  if (/material-symbols/.test(code)) found.push('material-symbols');
  if (/['"`]ion['"`]|<ion-icon\b/.test(code)) found.push('ion');
  return found;
}

/**
 * The range a sandbox installs a bestax package at, from the version in the
 * package.json the docs build read: that release or a later compatible one.
 *
 * A package that has never been released carries semantic-release's
 * placeholder, `0.0.0-development`, which no registry serves, so its range
 * starts at 1.0.0, the version semantic-release publishes a first release
 * at. A site built before that release then installs it once it is out, and
 * the release commit writes the published version into package.json for the
 * builds after. `latest` would find it as well, but a tag moves to every
 * later major, and a sandbox has no lockfile to hold it back.
 *
 * @param {string} name
 * @param {string | undefined} version
 * @returns {string}
 */
export function releaseRange(name, version) {
  if (!/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(version ?? '')) {
    throw new Error(
      `No release of ${name} was given for sandboxes to install (got ${version}).`
    );
  }
  return version.startsWith('0.0.0-') ? '^1.0.0' : `^${version}`;
}

/**
 * A package beside the library, as `EXTRA_PACKAGES` in packages.mjs lists it,
 * with the version the docs build read from its package.json where one is
 * needed.
 *
 * @typedef {object} ExtraPackage
 * @property {string} name
 * @property {string[]} peers What a sandbox installs with it.
 * @property {string} [version]
 */

/**
 * The versions a sandbox installs: a range from each bestax release the docs
 * build read (`releaseRange`), so a reader gets that release or a later
 * compatible one, and each icon package and each package's peers at the
 * range the docs site itself renders with.
 *
 * @param {string} bestaxVersion The library's version, from its package.json.
 * @param {Record<string, string>} dependencies From docs/package.json.
 * @param {ExtraPackage[]} packages Every package in `EXTRA_PACKAGES`, each
 *   with its version.
 * @returns {Record<string, string>}
 */
export function sandboxVersions(bestaxVersion, dependencies, packages) {
  const declared = name => {
    if (!dependencies[name]) {
      throw new Error(
        `docs/package.json must declare ${name}, which sandboxes install`
      );
    }
    return [name, dependencies[name]];
  };
  const icons = Object.values(ICON_LIBRARIES).map(({ package: name }) =>
    declared(name)
  );
  return {
    [LIBRARY]: releaseRange(LIBRARY, bestaxVersion),
    ...Object.fromEntries(
      packages.map(({ name, version }) => [name, releaseRange(name, version)])
    ),
    ...Object.fromEntries(icons),
    ...Object.fromEntries(packages.flatMap(p => p.peers).map(declared)),
  };
}

/** The lowest version a range allows, for a CDN URL that wants one. */
function lowestVersion(range) {
  return range.replace(/^[\s=v^~>]+/, '');
}

/** A file inside a package, on jsDelivr. */
function cdnUrl(versions, name, file) {
  return `https://cdn.jsdelivr.net/npm/${name}@${lowestVersion(versionOf(versions, name))}/${file}`;
}

function versionOf(versions, name) {
  const range = versions[name];
  if (!range) {
    throw new Error(`No version was given for ${name}.`);
  }
  return range;
}

function sortKeys(object) {
  return Object.fromEntries(
    Object.entries(object).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  );
}

function requireTemplate(template) {
  const missing = TEMPLATE_FILES.filter(
    path => typeof template[path] !== 'string'
  );
  if (missing.length > 0) {
    throw new Error(`The sandbox template is missing ${missing.join(', ')}.`);
  }
}

/** Each package the example imports from, with its peers. */
function extraPackages(packages, versions) {
  return Object.fromEntries(
    packages
      .flatMap(({ name, peers }) => [name, ...peers])
      .map(name => [name, versionOf(versions, name)])
  );
}

/** The npm packages the example's icon libraries install. */
function iconPackages(icons, versions) {
  return Object.fromEntries(
    icons
      .filter(id => ICON_LIBRARIES[id].stylesheet)
      .map(id => [
        ICON_LIBRARIES[id].package,
        versionOf(versions, ICON_LIBRARIES[id].package),
      ])
  );
}

/** `<script>` tags for icon libraries that load from a CDN. */
function iconScripts(icons, versions) {
  return icons
    .filter(id => ICON_LIBRARIES[id].script)
    .map(id => {
      const { package: name, script } = ICON_LIBRARIES[id];
      return `<script type="module" src="${cdnUrl(versions, name, script)}"></script>`;
    });
}

/** `<link>` tags for the icon stylesheets, from a CDN. */
function iconLinks(icons, versions) {
  return icons
    .filter(id => ICON_LIBRARIES[id].stylesheet)
    .map(id => {
      const { package: name, stylesheet } = ICON_LIBRARIES[id];
      return `<link rel="stylesheet" href="${cdnUrl(versions, name, stylesheet)}" />`;
    });
}

/**
 * The template's entry file, importing the example's library stylesheets in
 * place of the template's own, when it imports any, then the stylesheets of
 * the packages beside the library it draws with, then its icon stylesheets.
 */
function withStylesheets(main, icons, sheets, packageSheets) {
  const lines = main.split('\n');
  const at = lines.findIndex(
    line => line.includes(`'${LIBRARY}/`) && line.includes('.css')
  );
  if (at === -1) {
    throw new Error(
      "The template's main.tsx no longer imports the bestax stylesheet, " +
        'so the sandbox builder cannot swap in a prefixed build for it or ' +
        'place the icon imports after it.'
    );
  }
  const imports = icons
    .filter(id => ICON_LIBRARIES[id].stylesheet)
    .map(
      id =>
        `import '${ICON_LIBRARIES[id].package}/${ICON_LIBRARIES[id].stylesheet}';`
    );
  const library = sheets.length
    ? sheets.map(sheet => `import '${LIBRARY}/${sheet}';`)
    : [lines[at]];
  const packaged = packageSheets.map(
    ({ name, sheet }) => `import '${name}/${sheet}';`
  );
  lines.splice(at, 1, ...library, ...packaged, ...imports);
  return lines.join('\n');
}

/**
 * The look of a docs example window, carried into both sandboxes: a dark page
 * with padding around the example, and Bulma's dark palette on the root.
 */
const STAGE_CSS = `
html {
  color-scheme: dark;
}

body {
  background: #16171d;
}

#root {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 1.5rem;
}
`;

/**
 * The attributes that turn on Bulma's dark palette: `data-theme` for
 * `bestax.css`, and `data-bestax-theme` for a prefixed build, which reads only
 * its own.
 */
const DARK_ROOT = 'data-theme="dark" data-bestax-theme="dark"';

/** Sets the dark palette on the root element of a template page. */
function darkRoot(html) {
  return html.replace('<html lang="en">', `<html lang="en" ${DARK_ROOT}>`);
}

/**
 * @typedef {object} SandboxInput
 * @property {string} app The example module, written as `src/App.tsx`.
 * @property {string[]} icons Icon library ids, from `iconLibrariesIn`.
 * @property {string[]} [sheets] Library stylesheets the example imports, from
 *   `librarySheetsIn`, which take the place of the template's own.
 * @property {ExtraPackage[]} [packages] The packages in `EXTRA_PACKAGES` the
 *   example imports from (`packages` from `toExampleModule` names them), which
 *   the project installs with their peers.
 * @property {{ name: string, sheet: string }[]} [packageSheets] The
 *   stylesheets of those packages the example draws with, from
 *   `packageSheetsFor` in packages.mjs, which the project imports after the
 *   library's from the package it installs, so from the same release.
 * @property {Record<string, string>} template The template files, by path.
 * @property {Record<string, string>} versions Version ranges for the library,
 *   the icon packages, and each package in `EXTRA_PACKAGES` and its peers.
 * @property {string} title
 * @property {string} [sourceUrl] The docs page the example came from.
 */

/**
 * Whether a template devDependency is part of its lint setup, which a
 * StackBlitz project leaves out along with the `lint` script. A ported
 * template under templates/ at the repo root strips the same packages
 * (scripts/lib/templates.mjs).
 *
 * @param {string} name
 */
export const isLintPackage = name =>
  name.includes('eslint') || name === 'globals' || name === 'oxlint';

/**
 * The TypeScript both sandboxes install, in place of the template's. The
 * template is on TypeScript 7, whose compiler is a native binary with no
 * WebAssembly build, so StackBlitz's WebContainers can't run its `tsc`, and
 * whose package has no compiler API, which react-scripts loads to check
 * types. TypeScript 6 is the one create-bestax's `--lint eslint` scaffolds
 * keep, and the template's tsconfigs read the same under it.
 */
export const SANDBOX_TYPESCRIPT = '~6.0.3';

/**
 * A project for the StackBlitz SDK's `openProject`.
 *
 * @param {SandboxInput} input
 */
export function stackblitzProject({
  app,
  icons,
  sheets = [],
  packages = [],
  packageSheets = [],
  template,
  versions,
  title,
  sourceUrl,
}) {
  requireTemplate(template);
  const pkg = JSON.parse(template['package.json']);
  pkg.name = 'bestax-example';
  // The template's lint setup is not copied, so its packages and script go.
  delete pkg.scripts.lint;
  pkg.devDependencies = Object.fromEntries(
    Object.entries(pkg.devDependencies).filter(([name]) => !isLintPackage(name))
  );
  pkg.devDependencies.typescript = SANDBOX_TYPESCRIPT;
  pkg.dependencies = sortKeys({
    ...pkg.dependencies,
    [LIBRARY]: versionOf(versions, LIBRARY),
    ...extraPackages(packages, versions),
    ...iconPackages(icons, versions),
  });

  const scripts = iconScripts(icons, versions);
  const html = scripts.length
    ? template['index.html'].replace(
        '</head>',
        `  ${scripts.join('\n    ')}\n  </head>`
      )
    : template['index.html'];

  const copied = TEMPLATE_FILES.filter(
    path =>
      !['index.html', 'package.json', 'src/main.tsx'].includes(path) &&
      template[path] !== undefined
  );
  return {
    title,
    description: sourceUrl ?? title,
    template: 'node',
    files: {
      ...Object.fromEntries(copied.map(path => [path, template[path]])),
      'index.html': darkRoot(html),
      'src/index.css': `${template['src/index.css']}${STAGE_CSS}`,
      'package.json': `${JSON.stringify(pkg, null, 2)}\n`,
      'src/main.tsx': withStylesheets(
        template['src/main.tsx'],
        icons,
        sheets,
        packageSheets
      ),
      'src/App.tsx': app,
    },
  };
}

/**
 * Compiler options for the CodeSandbox editor. `moduleResolution` is `node`
 * rather than the template's `bundler` because the editor's TypeScript
 * predates `bundler` and, given it, cannot find the library's types at all.
 */
const CODESANDBOX_TSCONFIG = {
  compilerOptions: {
    target: 'ES2020',
    lib: ['ES2020', 'DOM', 'DOM.Iterable'],
    module: 'ESNext',
    moduleResolution: 'node',
    jsx: 'react-jsx',
    strict: true,
    skipLibCheck: true,
    isolatedModules: true,
    esModuleInterop: true,
    noEmit: true,
  },
  include: ['src'],
};

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * The `files` object for CodeSandbox's define API.
 *
 * The library's stylesheet and the icon stylesheets load from a CDN here rather
 * than from the installed packages. Its published file starts with a byte-order
 * mark, which CodeSandbox keeps when it inlines a stylesheet, so the `:root` rule
 * after it never matches and the buttons lose their radius.
 *
 * The icon stylesheets CodeSandbox's in-browser bundler inlines a package's CSS without
 * rewriting its relative `url()`s, so the icon fonts would resolve against the
 * sandbox's own address and fail; from the CDN they resolve beside the CSS.
 *
 * A package beside the library imports its stylesheets from the installed
 * package, where the library's sheet was imported, so they come from the
 * release the sandbox installs: a CDN link at the version the docs build read
 * would name a release from before the stylesheet until the site is built
 * again. The AI kit's sheet has neither problem above, which its tests hold it
 * to: it is ASCII, so Sass writes no byte-order mark, and it has no `url()`.
 *
 * @param {SandboxInput} input
 */
export function codesandboxFiles({
  app,
  icons,
  sheets = [],
  packages = [],
  packageSheets = [],
  template,
  versions,
  title,
  sourceUrl,
}) {
  requireTemplate(template);
  const vite = JSON.parse(template['package.json']);
  const fromTemplate = names =>
    Object.fromEntries(
      names.map(name => {
        const version = vite.dependencies[name] ?? vite.devDependencies[name];
        if (!version) {
          throw new Error(
            `The template's package.json no longer lists ${name}, so the ` +
              'CodeSandbox project cannot pin it.'
          );
        }
        return [name, version];
      })
    );

  const main = template['src/main.tsx'];
  if (!main.includes("from './App.tsx'")) {
    throw new Error(
      "The template's main.tsx no longer imports './App.tsx', so the " +
        'CodeSandbox entry cannot be derived from it.'
    );
  }

  const librarySheet = main.match(LIBRARY_STYLESHEET_NAME)?.[1];
  if (!librarySheet) {
    throw new Error(
      "The template's main.tsx no longer imports a bestax stylesheet, so the " +
        'CodeSandbox page cannot link it.'
    );
  }

  const head = [
    '<meta charset="UTF-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    `<title>${escapeHtml(title)}</title>`,
    ...(sheets.length ? sheets : [librarySheet]).map(
      sheet =>
        `<link rel="stylesheet" href="${cdnUrl(versions, LIBRARY, publishedSheet(sheet))}" />`
    ),
    ...iconLinks(icons, versions),
    ...iconScripts(icons, versions),
  ];
  const html = [
    '<!doctype html>',
    `<html lang="en" ${DARK_ROOT}>`,
    '  <head>',
    ...head.map(line => `    ${line}`),
    '  </head>',
    '  <body>',
    '    <div id="root"></div>',
    '  </body>',
    '</html>',
    '',
  ].join('\n');

  return {
    'package.json': {
      content: {
        name: 'bestax-example',
        private: true,
        description: sourceUrl ?? title,
        main: 'src/index.tsx',
        dependencies: sortKeys({
          ...fromTemplate(['react', 'react-dom']),
          [LIBRARY]: versionOf(versions, LIBRARY),
          ...extraPackages(packages, versions),
        }),
        devDependencies: sortKeys({
          ...fromTemplate(['@types/react', '@types/react-dom']),
          typescript: SANDBOX_TYPESCRIPT,
          // The Vite template has none to copy, so it is pinned here.
          'react-scripts': '^5.0.1',
        }),
        scripts: {
          start: 'react-scripts start',
          build: 'react-scripts build',
          test: 'react-scripts test',
          eject: 'react-scripts eject',
        },
      },
    },
    'public/index.html': { content: html },
    'src/index.tsx': {
      content: main
        .split('\n')
        .flatMap(line =>
          LIBRARY_STYLESHEET.test(line)
            ? packageSheets.map(
                ({ name, sheet }) => `import '${name}/${sheet}';`
              )
            : [line]
        )
        .join('\n')
        .replace("from './App.tsx'", "from './App'"),
    },
    'src/index.css': {
      content: `${template['src/index.css']}${STAGE_CSS}`,
    },
    'src/css.d.ts': { content: "declare module '*.css';\n" },
    'src/App.tsx': { content: app },
    'tsconfig.json': {
      content: `${JSON.stringify(CODESANDBOX_TSCONFIG, null, 2)}\n`,
    },
  };
}

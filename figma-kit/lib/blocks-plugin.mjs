// esbuild plugin: the template blocks as a project sees them. There a block sits at src/blocks/<name>, a scene at
// src/scenes/<name> and a demo's files at src/, so their imports only resolve through that layout.
import { join, posix, relative } from 'node:path';
import { readFileSync } from 'node:fs';
export const templateParts = ROOT => ({
  name: 'template-parts',
  setup(b) {
    const T = join(ROOT, 'templates');
    const toProject = f => {
      const m = relative(T, f).match(
        /^_(blocks|scenes)\/([^/]+)\/(src|preview)(?:\/(.*))?$/
      );
      return (
        m && {
          part: `_${m[1]}/${m[2]}`,
          at:
            m[3] === 'src'
              ? `/src/${m[1]}/${m[2]}/${m[4] ?? ''}`
              : `/src/${m[4] ?? ''}`,
        }
      );
    };
    b.onResolve({ filter: /^\.\.?\// }, async a => {
      if (a.pluginData === 'parts') return;
      const from = toProject(a.resolveDir);
      if (!from) return;
      const v = posix.join(from.at, a.path),
        m = v.match(/^\/src\/(blocks|scenes)\/([^/]+)(\/.*)?$/);
      const real = m
        ? join(T, `_${m[1]}`, m[2], 'src', m[3] ?? '')
        : join(T, from.part, 'preview', v.slice(5));
      return b.resolve(real, {
        resolveDir: a.resolveDir,
        kind: a.kind,
        importer: a.importer,
        pluginData: 'parts',
      });
    });
    // the kit's page already has the packages' own style sheets, and an alias would not find the server build for a browser
    b.onResolve({ filter: /^@allxsmith\/bestax-[a-z]+\/.*\.css$/ }, a => ({
      path: a.path,
      namespace: 'no-css',
    }));
    b.onLoad({ filter: /.*/, namespace: 'no-css' }, () => ({
      contents: '',
      loader: 'js',
    }));
    b.onResolve({ filter: /^react-dom\/server$/ }, () => ({
      path: join(ROOT, 'bulma-ui/node_modules/react-dom/server.browser.js'),
    }));
    // create-bestax writes this file into each project, so the repo has none
    b.onResolve({ filter: /\/template\.ts$/ }, a =>
      /\/page-viewer\/src$/.test(a.resolveDir)
        ? { path: 'template.ts', namespace: 'page-viewer' }
        : undefined
    );
    b.onLoad({ filter: /.*/, namespace: 'page-viewer' }, () => ({
      contents:
        "export const template = { title: 'bestax', gallery: 'https://bestax.io/templates/blocks', stackblitz: null, scheme: 'both', pages: [], demo: false, schemeSwitch: false };",
      loader: 'js',
    }));
    // a part's stylesheet goes into the page with it
    b.onLoad({ filter: /\/templates\/_(blocks|scenes)\/.*\.css$/ }, a => ({
      loader: 'js',
      contents: `const s = document.createElement('style'); s.dataset.part = ${JSON.stringify(relative(T, a.path))}; s.textContent = ${JSON.stringify(readFileSync(a.path, 'utf8'))}; document.head.append(s);`,
    }));
  },
});

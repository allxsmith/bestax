/**
 * A template runs from a folder of a host as it does from the root
 * (templates/CLAUDE.md, "Served from a folder"). The lint of the templates
 * holds their code to that, and here each of its rules is held to the fault
 * it is for, and to leaving the right way alone.
 */
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { describe, it } from 'vitest';

const TEMPLATES = join(
  dirname(dirname(fileURLToPath(import.meta.url))),
  'templates'
);

const eslint = new ESLint({ cwd: TEMPLATES });

/** What the folder rules say of `code`, as a line of a template's own. */
async function saidOf(code) {
  const [{ messages }] = await eslint.lintText(`${code}\n`, {
    filePath: join(TEMPLATES, 'agency/src/Example.tsx'),
  });
  const fatal = messages.find(message => message.fatal);
  assert.equal(fatal, undefined, `${code}: ${fatal?.message}`);
  return messages
    .filter(({ ruleId }) => ruleId === 'no-restricted-syntax')
    .map(({ message }) => message);
}

const ROOT_ONLY = {
  'a link to a page': `export const a = <a href="/team">Team</a>;`,
  'a link worked out':
    'export const a = (id: string) => <a href={`/t/${id}`}>x</a>;',
  'a link in braces': `export const a = <a href={'/team'}>Team</a>;`,
  'a picture': `export const a = <img src="/favicon.svg" alt="" />;`,
  "a picture in a component's data": `export const a = [{ src: '/photo.svg' }];`,
  'an address to share':
    'export const a = (id: string) => `${window.location.origin}/t/${id}`;',
  'an address from a path': `export const a = new URL('/team', window.location.href);`,
  'where a navigation goes': `export const a = (navigation: { location: Location }) => navigation.location.pathname === '/team';`,
  'a router with no folder': `import { createBrowserRouter } from 'react-router';\nexport const a = createBrowserRouter([]);`,
};

const RIGHT = {
  'a router link': `import { Link } from 'react-router';\nexport const a = <Link to="/team">Team</Link>;`,
  "a form's action": `import { Form } from 'react-router';\nexport const a = <Form method="post" action="/sign-out" />;`,
  'a file in public/':
    'export const a = <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" />;',
  "another site's address": `export const a = <a href="https://bestax.io/docs">Docs</a>;`,
  'a section of the page': `export const a = <a href="#team">Team</a>;`,
  "the router's own location": `import { useLocation } from 'react-router';\nexport const useIsHome = () => useLocation().pathname === '/';`,
  'a router with its folder': `import { createBrowserRouter } from 'react-router';\nexport const a = createBrowserRouter([], {\n  basename: import.meta.env.BASE_URL,\n});`,
};

describe("the lint of a template's code", () => {
  for (const [what, code] of Object.entries(ROOT_ONLY)) {
    it(`refuses ${what} that opens the root of the host`, async () => {
      assert.equal((await saidOf(code)).length, 1, code);
    });
  }

  for (const [what, code] of Object.entries(RIGHT)) {
    it(`takes ${what}`, async () => {
      assert.deepEqual(await saidOf(code), [], code);
    });
  }
});

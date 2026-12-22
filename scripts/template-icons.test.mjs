/**
 * The template library's icons: every name a template, a block, a scene or
 * the base gives an icon is one Font Awesome Free draws. A wrong name draws
 * nothing and breaks nothing else, so no other check sees it.
 *
 * The first suites hold the reader (scripts/lib/template-icons.mjs) to each
 * way a template names an icon. The last runs it over the repo's templates
 * with the Font Awesome installed here.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, it } from 'vitest';
import {
  closest,
  glyphsOf,
  iconProblems,
  iconsIn,
  readIcons,
} from './lib/template-icons.mjs';

const REPO = join(import.meta.dirname, '..');
const ICONS = readIcons(
  dirname(
    createRequire(join(REPO, 'bulma-ui/package.json')).resolve(
      '@fortawesome/fontawesome-free/package.json'
    )
  )
);

const names = (source, file) => iconsIn(source, file).map(icon => icon.name);

describe('the stylesheet', () => {
  it('gives each glyph and its aliases, and no modifier', () => {
    const glyphs = glyphsOf(
      '.fa-house,.fa-home{--fa:"\\f015"}.fa-spin{animation-name:fa-spin}'
    );
    assert.deepEqual([...glyphs.keys()], ['house', 'home']);
    assert.equal(glyphs.get('home'), glyphs.get('house'));
  });

  it('is read whole from the installed package', () => {
    assert.ok(ICONS.all.has('house') && ICONS.all.has('home'));
    assert.ok(ICONS.brands.has('github') && !ICONS.brands.has('house'));
    assert.ok(ICONS.regular.has('heart') && !ICONS.regular.has('anchor'));
    assert.ok(ICONS.solid.has('home') && !ICONS.solid.has('github'));
    assert.ok(ICONS.modifiers.has('fw') && !ICONS.all.has('fw'));
  });
});

describe('the reader', () => {
  it('reads an icon component, with its line and style', () => {
    assert.deepEqual(
      iconsIn(
        '<>\n<Icon name="star" />\n<Icon name="x" variant="brands" />\n</>'
      ),
      [
        { name: 'star', line: 2, variant: 'solid' },
        { name: 'x', line: 3, variant: 'brands' },
      ]
    );
    assert.deepEqual(names('<IconTile name="fa-star" />'), ['star']);
  });

  it('reads both sides of a condition, and a fallback', () => {
    assert.deepEqual(
      names("<Icon name={dark ? 'sun' : ('moon' as const)} />"),
      ['sun', 'moon']
    );
    assert.deepEqual(names("<Icon name={submit.icon ?? 'plane'} />"), [
      'plane',
    ]);
    assert.deepEqual(names("<Button icon={busy && 'spinner'} />"), ['spinner']);
    assert.deepEqual(names("<Icon name={kind + 'x'} />"), []);
  });

  it('reads the props and fields that take a name', () => {
    assert.deepEqual(
      names('<Input iconLeftName="user" iconLeftSize="small" name="email" />'),
      ['user']
    );
    assert.deepEqual(
      names("<IconText iconProps={{ name: 'phone', size: 'small' }} />"),
      ['phone']
    );
    assert.deepEqual(
      names("const links = [{ icon: 'rss', label: 'Feed' }];", 'a.ts'),
      ['rss']
    );
    assert.deepEqual(names("function Row({ icon = 'tag' }) {}"), ['tag']);
  });

  it('reads a table of icons, and one looked up in place', () => {
    assert.deepEqual(
      names("const ROLE_ICONS = { owner: 'crown', guest: 'user' };"),
      ['crown', 'user']
    );
    assert.deepEqual(names("const icons = ['bed', 'bath'] as const;"), [
      'bed',
      'bath',
    ]);
    assert.deepEqual(names("<Icon name={{ a: 'sun' }[kind]!} />"), ['sun']);
  });

  it('reads what a helper returns, and not a function inside it', () => {
    assert.deepEqual(
      names(
        `function fileIcon(name) {
          const other = () => { return 'nothing'; };
          if (name) return 'file';
          return 'folder';
        }`
      ),
      ['file', 'folder']
    );
    assert.deepEqual(names("const iconOf = x => (x ? 'file' : 'folder');"), [
      'file',
      'folder',
    ]);
    assert.deepEqual(names('declare function fileIcon(): string;'), []);
  });

  it('reads the icons in rows mapped to pairs', () => {
    assert.deepEqual(
      names("[['bus', 'By bus']].map(([icon, text]) => text);"),
      ['bus']
    );
    assert.deepEqual(
      names(
        `const WAYS = [['By bus', 'bus'], other] as const;
         WAYS.map(([text, icon]) => text);`
      ),
      ['bus']
    );
    assert.deepEqual(names("[['a', 'b']].map(([x, y]) => x);"), []);
    assert.deepEqual(names('read().map(([icon]) => icon);'), []);
  });

  it('reads a class written by hand', () => {
    assert.deepEqual(names('<i className="fas fa-star fa-fw" />'), [
      'star',
      'fw',
    ]);
    assert.deepEqual(names('<i className="fa-solid fa-star" />'), ['star']);
    assert.deepEqual(names('<p className="is-size-5" />'), []);
  });

  it("leaves another library's icon alone", () => {
    assert.deepEqual(names('<Icon library="mdi" name="rocket-launch" />'), []);
  });
});

describe('a problem', () => {
  const problems = source => iconProblems(source, 'src/App.tsx', ICONS);

  it('names the file, the icon and the closest real one', () => {
    assert.deepEqual(problems('<Icon name="plane-circle-question" />'), [
      `src/App.tsx:1: Font Awesome Free has no "plane-circle-question" icon. The closest name is "${closest('plane-circle-question', ICONS.all)}".`,
    ]);
    assert.equal(closest('calender', ICONS.all), 'calendar');
  });

  it('is a style the icon does not come in, too', () => {
    assert.match(
      problems('<Icon name="anchor" variant="regular" />')[0],
      /no regular style/
    );
    assert.match(
      problems('<Icon name="house" variant="brands" />')[0],
      /not a brand's icon/
    );
  });

  it("is a brand's icon left in the solid style", () => {
    assert.deepEqual(problems('<Icon name="github" />'), [
      'src/App.tsx:1: "github" is a brand\'s icon. Add variant="brands".',
    ]);
    assert.match(
      problems('<IconTile name="github" variant="solid" />')[0],
      /Add variant="brands"/
    );
    for (const style of ['fas', 'fa', 'fa-solid', 'fa-classic']) {
      assert.deepEqual(problems(`<i className="${style} fa-github" />`), [
        'src/App.tsx:1: "github" is a brand\'s icon. Give it the class fa-brands.',
      ]);
    }
    assert.match(
      problems('<i className="far fa-anchor" />')[0],
      /no regular style/
    );
  });

  it("is not a brand's icon whose style is set elsewhere", () => {
    assert.deepEqual(
      problems(
        `<><Icon name="github" variant={isBrand ? 'brands' : undefined} />
         <Icon name="github" {...props} />
         <Link icon="github" />
         <i className="fab fa-github" />
         <i className="fa-brands fa-github fa-fw" /></>`
      ),
      []
    );
  });

  it('is nothing for a real icon, or a modifier in a class', () => {
    assert.deepEqual(
      problems(
        `<><Icon name="heart" variant="regular" />
         <Icon name="github" variant="brands" />
         <i className="fa fa-heart fa-fw" /></>`
      ),
      []
    );
  });
});

describe("the repo's templates", () => {
  it('name only icons Font Awesome draws', { timeout: 60_000 }, () => {
    const files = execFileSync('git', ['ls-files', '-z', 'templates'], {
      cwd: REPO,
      encoding: 'utf8',
    })
      .split('\0')
      .filter(file => /\.tsx?$/.test(file));
    const sources = files.map(file => [
      file,
      readFileSync(join(REPO, file), 'utf8'),
    ]);
    // A reader that stopped seeing icons would pass every file.
    assert.ok(sources.some(([file, text]) => iconsIn(text, file).length > 0));
    const problems = sources.flatMap(([file, text]) =>
      iconProblems(text, file, ICONS)
    );
    assert.equal(problems.join('\n'), '');
  });
});

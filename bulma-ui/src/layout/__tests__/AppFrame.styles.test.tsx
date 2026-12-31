// `_appframe.scss` lays out the whole frame, at every width, before any
// script runs, so these compile it, with no prefix and under one, and read
// its rules. The sheet is read as text, the way Splitter's is: each rule's
// selector, the at-rules around it, and its declarations.
import * as sass from 'sass';
import path from 'path';

const SCSS = path.resolve(__dirname, '../../scss');
const NODE_MODULES = path.resolve(__dirname, '../../../../node_modules');

const compile = (prefix: string) =>
  sass.compileString(
    `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
     @use 'layout/appframe';`,
    {
      loadPaths: [SCSS, NODE_MODULES],
      quietDeps: true,
      logger: sass.Logger.silent,
    }
  ).css;

interface Rule {
  /** The at-rules around it, outermost first, as written. */
  context: string[];
  selector: string;
  declarations: Record<string, string>;
  /** Every declaration in order, repeats included. */
  all: [string, string][];
}

/** Every style rule in a sheet of sass's expanded output. */
function rulesOf(css: string): Rule[] {
  const rules: Rule[] = [];
  const open: (string | Rule)[] = [];
  let buffer = '';
  for (const char of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (char === '{') {
      const head = buffer.replace(/\s+/g, ' ').trim();
      buffer = '';
      if (head.startsWith('@')) {
        open.push(head);
      } else {
        const rule: Rule = {
          context: open.filter((o): o is string => typeof o === 'string'),
          selector: head,
          declarations: {},
          all: [],
        };
        rules.push(rule);
        open.push(rule);
      }
    } else if (char === '}') {
      const closed = open.pop();
      if (closed && typeof closed !== 'string') {
        for (const declaration of buffer.split(';')) {
          const at = declaration.indexOf(':');
          if (at < 0) continue;
          const property = declaration.slice(0, at).trim();
          const value = declaration
            .slice(at + 1)
            .replace(/\s+/g, ' ')
            .trim();
          closed.declarations[property] = value;
          closed.all.push([property, value]);
        }
      }
      buffer = '';
    } else {
      buffer += char;
    }
  }
  return rules;
}

const PLAIN = rulesOf(compile(''));
const PREFIXED = rulesOf(compile('bestax-'));

/** The rule with exactly this selector, in this context. */
function ruleFor(rules: Rule[], selector: string, context: string[] = []) {
  const rule = rules.find(
    r =>
      r.selector === selector && r.context.join(' | ') === context.join(' | ')
  );
  if (!rule) throw new Error(`no rule for ${selector} in ${context}`);
  return rule;
}

const find = (rules: Rule[], selector: string, context: string[] = []) =>
  ruleFor(rules, selector, context).declarations;

const TABLET = '@media screen and (min-width: 769px), print';
const DESKTOP = '@media screen and (min-width: 1024px)';
const WIDESCREEN = '@media screen and (min-width: 1216px)';

describe('AppFrame styles', () => {
  it('registers its variables on the root, from Bulma tokens', () => {
    expect(find(PLAIN, '.app-frame')).toMatchObject({
      '--bulma-app-frame-header-background': 'var(--bulma-scheme-main)',
      '--bulma-app-frame-nav-width': '16rem',
      '--bulma-app-frame-nav-rail-width': '4rem',
      '--bulma-app-frame-nav-rail-item-size': '2.5rem',
      '--bulma-app-frame-nav-rail-item-radius': 'var(--bulma-radius-large)',
      '--bulma-app-frame-handle-size': '0.75rem',
      '--bulma-app-frame-handle-size-coarse': '1.5rem',
      '--bulma-app-frame-line-active-color': 'var(--bulma-primary)',
      '--bulma-app-frame-line-active-size': '2px',
      '--bulma-app-frame-nav-background': 'var(--bulma-scheme-main)',
      '--bulma-app-frame-aside-width': '20rem',
      '--bulma-app-frame-border-color': 'var(--bulma-border)',
      '--bulma-app-frame-backdrop-background':
        'hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-invert-l), 0.86)',
      '--bulma-app-frame-drawer-shadow': 'var(--bulma-shadow)',
      '--bulma-app-frame-transition-duration': 'var(--bulma-duration)',
    });
  });

  it('puts the header height on Bulma’s variables host, and pads the document’s scroll by it', () => {
    expect(find(PLAIN, ':root')).toEqual({
      '--bulma-app-frame-header-height': 'var(--bulma-navbar-height)',
    });
    expect(find(PLAIN, 'html:has(.app-frame)')).toEqual({
      'scroll-padding-top': 'var(--bulma-app-frame-header-height)',
    });
  });

  describe('below the breakpoint', () => {
    it('stacks the parts in one column at least as tall as the window', () => {
      // The second rule on the root: the first registers the variables.
      const layout = PLAIN.filter(r => r.selector === '.app-frame').find(
        r => 'display' in r.declarations
      ) as Rule;
      expect(layout.declarations).toMatchObject({
        display: 'grid',
        'grid-template-columns': 'minmax(0, 1fr)',
        'grid-template-rows': 'auto 1fr auto auto',
        'grid-template-areas': '"header" "main" "aside" "footer"',
      });
      expect(layout.all.filter(([p]) => p === 'min-height')).toEqual([
        ['min-height', '100vh'],
        ['min-height', '100dvh'],
      ]);
    });

    it('sticks the header to the top', () => {
      expect(find(PLAIN, '.app-frame-header')).toMatchObject({
        'grid-area': 'header',
        position: 'sticky',
        'inset-block-start': '0',
        'z-index': '30',
      });
    });

    it('makes the nav a drawer, out of view and hidden until it opens', () => {
      expect(find(PLAIN, '.app-frame-nav')).toMatchObject({
        position: 'fixed',
        'inset-block': '0',
        'inset-inline-start': '0',
        'z-index': '40',
        'inline-size': 'min(var(--bulma-app-frame-nav-width), 100vw - 3rem)',
        'overflow-y': 'auto',
        'overscroll-behavior': 'contain',
        transform: 'translateX(-100%)',
        visibility: 'hidden',
        // The slide plays, and the drawer hides once it's over.
        'transition-property': 'transform, visibility',
        'transition-delay': '0s, var(--bulma-app-frame-transition-duration)',
      });
      expect(find(PLAIN, '.app-frame-nav:dir(rtl)')).toEqual({
        transform: 'translateX(100%)',
      });
    });

    it('shows the open drawer at once, so focus can move in', () => {
      expect(find(PLAIN, '.app-frame > .app-frame-nav.is-active')).toEqual({
        transform: 'none',
        visibility: 'visible',
        'transition-delay': '0s',
      });
    });

    it('fades the backdrop in under the open drawer', () => {
      expect(find(PLAIN, '.app-frame-backdrop')).toMatchObject({
        position: 'fixed',
        inset: '0',
        'z-index': '39',
        opacity: '0',
        visibility: 'hidden',
      });
      expect(find(PLAIN, '.app-frame > .app-frame-backdrop.is-active')).toEqual(
        {
          opacity: '1',
          visibility: 'visible',
          'transition-delay': '0s',
        }
      );
    });

    it('puts the close button at the far side of the drawer’s top', () => {
      expect(find(PLAIN, '.app-frame-nav > .app-frame-close')).toMatchObject({
        display: 'flex',
        'margin-inline-start': 'auto',
      });
    });
  });

  describe.each([
    ['tablet', TABLET],
    ['desktop', DESKTOP],
    ['widescreen', WIDESCREEN],
  ])('from the %s breakpoint up', (breakpoint, media) => {
    const root = `.app-frame.is-${breakpoint}`;

    it('lays out the column, the page and the aside under the header', () => {
      expect(find(PLAIN, root, [media])).toEqual({
        'grid-template-columns': 'auto minmax(0, 1fr) auto',
        'grid-template-rows': 'auto 1fr auto',
        'grid-template-areas':
          '"header header header" "nav main aside" "nav footer aside"',
      });
    });

    it('sticks the nav column under the header, as tall as the window less it', () => {
      const nav = ruleFor(PLAIN, `${root} > .app-frame-nav`, [media]);
      expect(nav.declarations).toMatchObject({
        'grid-area': 'nav',
        position: 'sticky',
        'inset-block-start': 'var(--bulma-app-frame-header-height)',
        'z-index': 'auto',
        'align-self': 'start',
        'inline-size': 'var(--bulma-app-frame-nav-width)',
        'border-inline-end':
          'var(--bulma-app-frame-border-width) solid var(--bulma-app-frame-border-color)',
        transform: 'none',
        visibility: 'visible',
      });
      expect(nav.all.filter(([p]) => p === 'block-size')).toEqual([
        ['block-size', 'calc(100vh - var(--bulma-app-frame-header-height))'],
        ['block-size', 'calc(100dvh - var(--bulma-app-frame-header-height))'],
      ]);
    });

    it('slides a collapsed column out past its edge, then hides it', () => {
      expect(
        find(PLAIN, `${root}.is-nav-collapsed > .app-frame-nav`, [media])
      ).toEqual({
        'margin-inline-start': 'calc(-1 * var(--bulma-app-frame-nav-width))',
        visibility: 'hidden',
        'transition-delay':
          '0s, 0s, var(--bulma-app-frame-transition-duration)',
      });
    });

    it('slides the column’s edge and its width, and hides it only once it’s out', () => {
      expect(find(PLAIN, `${root} > .app-frame-nav`, [media])).toMatchObject({
        'transition-property': 'margin-inline-start, inline-size, visibility',
        'transition-duration':
          'var(--bulma-app-frame-transition-duration), var(--bulma-app-frame-transition-duration), 0s',
        'transition-delay': '0s',
      });
    });

    describe('the resize handle', () => {
      const handle = `${root} > .app-frame-handle`;

      it('sits at the column’s end in its grid area, straddling its edge, and sticks as it does', () => {
        const rule = ruleFor(PLAIN, handle, [media]);
        expect(rule.declarations).toMatchObject({
          'grid-area': 'nav',
          'justify-self': 'end',
          'align-self': 'start',
          position: 'sticky',
          'inset-block-start': 'var(--bulma-app-frame-header-height)',
          'z-index': '29',
          display: 'block',
          'inline-size': 'var(--bulma-app-frame-handle-size)',
          // Half its width each side: no room in the track.
          'margin-inline': 'calc(-0.5 * var(--bulma-app-frame-handle-size))',
          cursor: 'col-resize',
          'touch-action': 'none',
          'user-select': 'none',
        });
        expect(rule.all.filter(([p]) => p === 'block-size')).toEqual([
          ['block-size', 'calc(100vh - var(--bulma-app-frame-header-height))'],
          ['block-size', 'calc(100dvh - var(--bulma-app-frame-header-height))'],
        ]);
      });

      it('draws its line only while hovered, focused or dragged, over the column’s divider', () => {
        expect(find(PLAIN, `${handle}::before`, [media])).toMatchObject({
          position: 'absolute',
          'inset-inline-start': '50%',
          'border-inline-start':
            '0 solid var(--bulma-app-frame-line-active-color)',
        });
        expect(
          find(
            PLAIN,
            `${handle}:hover::before, ${handle}:focus-visible::before, ${handle}.is-active::before`,
            [media]
          )
        ).toEqual({
          'border-inline-start-width':
            'var(--bulma-app-frame-line-active-size)',
        });
        expect(find(PLAIN, `${handle}:focus`, [media])).toEqual({
          outline: 'none',
        });
        expect(find(PLAIN, `${handle}:focus-visible`, [media])).toMatchObject({
          'outline-offset': '-2px',
        });
      });

      it('takes a wider strip for a coarse pointer', () => {
        // Sass joins the two queries, each part of the tablet's list too.
        const coarse =
          media === TABLET
            ? '@media screen and (min-width: 769px) and (pointer: coarse), print and (pointer: coarse)'
            : `${media} and (pointer: coarse)`;
        expect(find(PLAIN, handle, [coarse])).toEqual({
          'inline-size': 'var(--bulma-app-frame-handle-size-coarse)',
          'margin-inline':
            'calc(-0.5 * var(--bulma-app-frame-handle-size-coarse))',
        });
      });

      it('hides with a column collapsed out of view, unless a drag or focus still holds it, and then sits at the window’s edge', () => {
        const shut = `${root}.is-nav-collapsed > .app-frame-nav:not(.is-rail) + .app-frame-handle`;
        // Any focus, a pointer's too: a drag that shuts the column focused
        // the handle, which mustn't drop that focus as it hides.
        expect(
          find(PLAIN, `${shut}:not(.is-active):not(:focus)`, [media])
        ).toEqual({ display: 'none' });
        expect(find(PLAIN, shut, [media])).toEqual({ translate: '50%' });
        expect(find(PLAIN, `${shut}:dir(rtl)`, [media])).toEqual({
          translate: '-50%',
        });
      });

      it.each([
        ['', PLAIN],
        ['bestax-', PREFIXED],
      ])(
        'loses its line’s color and its ring to the forced-colors rules, which weigh as much and come after (prefix "%s")',
        (prefix, rules) => {
          const p = (s: string) => s.replace(/\.(?=[a-z])/g, `.${prefix}`);
          const forced = ['@media (forced-colors: active)'];
          // The rules that color the line and draw the ring here. The test
          // above holds the hover, focus and drag rule to the line's width.
          for (const part of ['::before', ':focus-visible']) {
            const layout = ruleFor(rules, p(`${handle}${part}`), [media]);
            const fc = ruleFor(
              rules,
              p(`.app-frame.app-frame > .app-frame-handle${part}`),
              forced
            );
            // The same selector with the breakpoint's class swapped for the
            // root's, so the same weight, and after it, so it wins. One with
            // fewer classes lost here, at every width the handle shows (#2019).
            expect(fc.selector).toBe(
              layout.selector.replace(p(`.is-${breakpoint}`), p('.app-frame'))
            );
            expect(rules.indexOf(fc)).toBeGreaterThan(rules.indexOf(layout));
          }
        }
      );

      it('stops the column’s width animating while it’s dragged', () => {
        expect(
          find(PLAIN, `${root} > .app-frame-nav.is-resizing`, [media])
        ).toEqual({ transition: 'none' });
      });

      it('puts the step buttons in a box with no width on the column’s edge, sticking as the handle does', () => {
        const rule = ruleFor(PLAIN, `${root} > .app-frame-buttons`, [media]);
        expect(rule.declarations).toEqual({
          'grid-area': 'nav',
          'justify-self': 'end',
          'align-self': 'start',
          position: 'sticky',
          'inset-block-start': 'var(--bulma-app-frame-header-height)',
          'z-index': '29',
          display: 'flex',
          'flex-direction': 'column',
          'align-items': 'center',
          gap: 'var(--bulma-app-frame-button-gap)',
          'inline-size': '0',
          'block-size': 'calc(100dvh - var(--bulma-app-frame-header-height))',
        });
        expect(rule.all.filter(([p]) => p === 'block-size')).toEqual([
          ['block-size', 'calc(100vh - var(--bulma-app-frame-header-height))'],
          ['block-size', 'calc(100dvh - var(--bulma-app-frame-header-height))'],
        ]);
      });
    });

    describe('collapsed to the rail', () => {
      const rail = `${root}.is-nav-collapsed > .app-frame-nav.is-rail`;

      it('narrows the column to the icons, over the page, unclipped and as tall as its content', () => {
        const nav = ruleFor(PLAIN, rail, [media]);
        expect(nav.declarations).toEqual({
          'z-index': '29',
          'margin-inline-start': '0',
          '--bulma-app-frame-rail-divider':
            'var(--bulma-app-frame-border-width)',
          'inline-size': 'var(--bulma-app-frame-nav-rail-width)',
          'block-size': 'auto',
          'min-block-size':
            'calc(100svh - var(--bulma-app-frame-header-height))',
          overflow: 'visible',
          visibility: 'visible',
          'transition-delay': '0s',
        });
        expect(nav.all.filter(([p]) => p === 'min-block-size')).toEqual([
          [
            'min-block-size',
            'calc(100vh - var(--bulma-app-frame-header-height))',
          ],
          [
            'min-block-size',
            'calc(100svh - var(--bulma-app-frame-header-height))',
          ],
        ]);
      });

      it('lets a rail taller than the window under the header scroll with the page', () => {
        expect(find(PLAIN, `${rail}.is-tall`, [media])).toEqual({
          position: 'relative',
          'inset-block-start': 'auto',
        });
      });

      it('draws each link or button as one square, centered in the rail and never wider than it', () => {
        const side =
          'min(var(--bulma-app-frame-nav-rail-item-size), var(--bulma-app-frame-nav-rail-width) - var(--bulma-app-frame-rail-divider))';
        expect(find(PLAIN, `${rail} .app-frame-rail-tooltip`, [media])).toEqual(
          {
            'inline-size': side,
            'inset-inline-start': `calc((100% - ${side}) / 2)`,
          }
        );
        expect(
          find(PLAIN, `${rail} .app-frame-rail-tooltip > :first-child`, [media])
        ).toEqual({
          display: 'flex',
          'box-sizing': 'border-box',
          'inline-size': '100%',
          'block-size': side,
          padding: '0',
          'align-items': 'center',
          'justify-content': 'center',
        });
      });

      // No heavier than Bulma's own `.menu`, which declares the same variable,
      // so an app's `.menu { --bulma-menu-item-radius: … }` still wins.
      it('gives the square its corners through the menu’s own variable, at the weight of `.menu`', () => {
        expect(find(PLAIN, `:where(${rail}) .menu`, [media])).toEqual({
          '--bulma-menu-item-radius':
            'var(--bulma-app-frame-nav-rail-item-radius)',
        });
        expect(
          find(PLAIN, `${rail} .menu-section-toggle`, [media])['border-radius']
        ).toBe('var(--bulma-menu-item-radius)');
      });

      it('raises the focused item, so the next one doesn’t cover its ring', () => {
        expect(
          find(PLAIN, `${rail} .app-frame-rail-tooltip:has(> :focus-visible)`, [
            media,
          ])
        ).toEqual({ 'z-index': '1' });
      });

      it('shows each tooltip and its bridge, and drops the icon’s margin', () => {
        expect(
          find(
            PLAIN,
            `${rail} .app-frame-rail-tooltip > .tooltip-content, ${rail} .app-frame-rail-tooltip::after`,
            [media]
          )
        ).toEqual({ display: 'block' });
        expect(
          find(PLAIN, `${rail} .menu-item-icon, ${rail} .menu-section-icon`, [
            media,
          ])
        ).toEqual({
          'margin-inline-end': '0',
        });
        // A section's icon as large as the items', not the heading's size.
        expect(
          find(PLAIN, `${rail} .menu-section-toggle`, [media])
        ).toMatchObject({
          'font-size': 'inherit',
        });
      });

      it('hides each label visually, never with display: none, so it stays the name', () => {
        const labels = find(
          PLAIN,
          `${rail} .menu-item-label, ${rail} .menu-section-label`,
          [media]
        );
        expect(labels).toMatchObject({
          position: 'absolute',
          width: '1px',
          height: '1px',
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
        });
        expect(labels.display).toBeUndefined();
        expect(labels.visibility).toBeUndefined();
      });

      it('hides the nested lists, the labels, the chevrons and the sections’ lists', () => {
        expect(
          find(
            PLAIN,
            [
              `${rail} .menu-label`,
              `${rail} .menu-section-chevron`,
              `${rail} .menu-list ul`,
              `${rail} .menu-section-list`,
            ].join(', '),
            [media]
          )
        ).toEqual({ display: 'none' });
      });
    });

    it('drops the close button and the backdrop', () => {
      expect(
        find(
          PLAIN,
          `${root} > .app-frame-nav > .app-frame-close, ${root} > .app-frame-backdrop`,
          [media]
        )
      ).toEqual({ display: 'none' });
    });

    it('sizes the aside', () => {
      expect(find(PLAIN, `${root} > .app-frame-aside`, [media])).toEqual({
        'inline-size': 'var(--bulma-app-frame-aside-width)',
        'border-inline-start':
          'var(--bulma-app-frame-border-width) solid var(--bulma-app-frame-border-color)',
      });
    });
  });

  it('hides the resize handle below the breakpoint, where the nav is a drawer', () => {
    expect(find(PLAIN, '.app-frame-handle')).toEqual({ display: 'none' });
  });

  describe('the step buttons', () => {
    const button = '.app-frame-button';

    it('register their variables on the root, from Bulma tokens', () => {
      expect(find(PLAIN, '.app-frame')).toMatchObject({
        '--bulma-app-frame-button-size': '1.5rem',
        '--bulma-app-frame-button-icon-size': '1rem',
        '--bulma-app-frame-button-color': 'var(--bulma-text)',
        '--bulma-app-frame-button-background': 'var(--bulma-scheme-main)',
        '--bulma-app-frame-button-border-width': '1px',
        '--bulma-app-frame-button-border-color': 'var(--bulma-border)',
        '--bulma-app-frame-button-radius': 'var(--bulma-radius-rounded)',
        '--bulma-app-frame-button-gap': '0.25rem',
        '--bulma-app-frame-button-hover-color':
          'hsl(var(--bulma-primary-h), var(--bulma-primary-s), var(--bulma-primary-on-scheme-l))',
        '--bulma-app-frame-button-disabled-opacity': '0.5',
      });
    });

    it('hide below the breakpoint, with the handle', () => {
      expect(find(PLAIN, '.app-frame-buttons')).toEqual({ display: 'none' });
    });

    it('meet halfway down the handle, one in each half of their box, which lets a press through to the handle', () => {
      expect(find(PLAIN, '.app-frame-buttons-group')).toEqual({
        flex: '1 1 0',
        display: 'flex',
        'flex-direction': 'column',
        'align-items': 'center',
        gap: 'var(--bulma-app-frame-button-gap)',
        'pointer-events': 'none',
      });
      expect(find(PLAIN, '.app-frame-button')['pointer-events']).toBe('auto');
      expect(find(PLAIN, '.app-frame-buttons-group:first-child')).toEqual({
        'justify-content': 'flex-end',
      });
    });

    it('are round and 24px across, their arrows in the text color, the on-scheme primary under the pointer', () => {
      expect(find(PLAIN, button)).toMatchObject({
        'inline-size': 'var(--bulma-app-frame-button-size)',
        'block-size': 'var(--bulma-app-frame-button-size)',
        border:
          'var(--bulma-app-frame-button-border-width) solid var(--bulma-app-frame-button-border-color)',
        'border-radius': 'var(--bulma-app-frame-button-radius)',
        'background-color': 'var(--bulma-app-frame-button-background)',
        color: 'var(--bulma-app-frame-button-color)',
        cursor: 'pointer',
        'touch-action': 'manipulation',
      });
      expect(find(PLAIN, `${button} svg`)).toEqual({
        'inline-size': 'var(--bulma-app-frame-button-icon-size)',
        'block-size': 'var(--bulma-app-frame-button-icon-size)',
      });
      expect(find(PLAIN, `${button}:dir(rtl) svg`)).toEqual({
        transform: 'scaleX(-1)',
      });
      expect(find(PLAIN, `${button}:hover:not([aria-disabled=true])`)).toEqual({
        'border-color': 'var(--bulma-app-frame-button-hover-color)',
        color: 'var(--bulma-app-frame-button-hover-color)',
      });
      expect(find(PLAIN, `${button}:focus-visible`)).toMatchObject({
        'outline-offset': '2px',
      });
    });

    it('fade one at the width’s limit, which keeps its colors under the pointer', () => {
      expect(find(PLAIN, `${button}[aria-disabled=true]`)).toEqual({
        cursor: 'not-allowed',
      });
      // Only the arrow fades: the disc lies over the line, and the ring
      // stays, since focus does.
      expect(find(PLAIN, `${button}[aria-disabled=true] svg`)).toEqual({
        opacity: 'var(--bulma-app-frame-button-disabled-opacity)',
      });
      expect(() => find(PLAIN, `${button}:hover`)).toThrow();
    });

    it('take the highlight under the pointer and a ring in the text color in forced colors, and GrayText at a limit', () => {
      const forced = ['@media (forced-colors: active)'];
      expect(
        find(PLAIN, `${button}:hover:not([aria-disabled=true])`, forced)
      ).toEqual({
        'border-color': 'Highlight',
        color: 'Highlight',
      });
      expect(find(PLAIN, `${button}[aria-disabled=true]`, forced)).toEqual({
        'border-color': 'GrayText',
        color: 'GrayText',
      });
      // At full strength, since its opacity would only fade it.
      expect(find(PLAIN, `${button}[aria-disabled=true] svg`, forced)).toEqual({
        opacity: '1',
      });
      expect(find(PLAIN, `${button}:focus-visible`, forced)).toEqual({
        'outline-color': 'CanvasText',
      });
    });
  });

  it('draws the handle’s line in the highlight color and its ring in the text color in forced colors', () => {
    const forced = ['@media (forced-colors: active)'];
    const handle = '.app-frame.app-frame > .app-frame-handle';
    expect(find(PLAIN, `${handle}::before`, forced)).toEqual({
      'border-color': 'Highlight',
    });
    expect(find(PLAIN, `${handle}:focus-visible`, forced)).toEqual({
      'outline-color': 'CanvasText',
    });
  });

  it('makes the rail’s tooltip wrapper a block and hides its tooltip and bridge, at every width', () => {
    expect(find(PLAIN, '.tooltip.app-frame-rail-tooltip')).toEqual({
      display: 'block',
    });
    expect(
      find(
        PLAIN,
        '.tooltip.app-frame-rail-tooltip > .tooltip-content, .tooltip.app-frame-rail-tooltip::after'
      )
    ).toEqual({ display: 'none' });
  });

  it('shows the frame’s burger at every width, over Bulma’s rule', () => {
    expect(find(PLAIN, '.navbar-burger.app-frame-burger')).toEqual({
      display: 'inline-flex',
    });
  });

  // The rules come from the mixins SkipLink shares, so this holds them whole:
  // a change made there for SkipLink can't change the frame's link.
  it.each([
    ['', PLAIN],
    ['bestax-', PREFIXED],
  ])(
    'keeps the skip link out of sight until it has focus, with the prefix "%s"',
    (prefix, rules) => {
      const link = `.${prefix}app-frame-skip-link`;
      expect(rules.map(r => r.selector).filter(s => s.includes(link))).toEqual([
        link,
        `${link}:focus, ${link}:active`,
      ]);
      expect(find(rules, link)).toEqual({
        position: 'absolute',
        width: '1px',
        height: '1px',
        padding: '0',
        margin: '-1px',
        overflow: 'hidden',
        clip: 'rect(0, 0, 0, 0)',
        'white-space': 'nowrap',
        border: '0',
        transition: 'none',
      });
      expect(find(rules, `${link}:focus, ${link}:active`)).toEqual({
        position: 'fixed',
        'inset-block-start': '0.5rem',
        'inset-inline-start': '0.5rem',
        'z-index': '40',
        width: 'auto',
        height: 'auto',
        margin: '0',
        padding: '0.5em 1em',
        overflow: 'visible',
        clip: 'auto',
        'white-space': 'normal',
        'border-radius': 'var(--bulma-radius)',
        'background-color': 'var(--bulma-app-frame-skip-link-background)',
        color: 'var(--bulma-app-frame-skip-link-color)',
        'box-shadow': 'var(--bulma-shadow)',
        outline:
          '2px solid hsl(var(--bulma-link-h, 229), var(--bulma-link-s, 53%), var(--bulma-link-l, 53%))',
        'outline-offset': '2px',
      });
    }
  );

  it('draws no ring on main, which the skip link focuses', () => {
    expect(find(PLAIN, '.app-frame-main:focus')).toEqual({ outline: 'none' });
  });

  it('gives the drawer a border in forced colors, where its shadow is dropped', () => {
    expect(
      find(PLAIN, '.app-frame-nav', ['@media (forced-colors: active)'])
    ).toEqual({
      'border-inline-end':
        'var(--bulma-app-frame-border-width) solid var(--bulma-app-frame-border-color)',
    });
  });

  // Registered as a length, so a plain `0` divider is one `calc()` can take.
  it('registers the divider’s width as a length', () => {
    expect(compile('')).toMatch(
      /@property --bulma-app-frame-rail-divider \{\s*syntax: ["']<length>["'];\s*inherits: true;\s*initial-value: 0px;\s*\}/
    );
  });

  it('stops every transition under reduced motion', () => {
    expect(
      find(PLAIN, '.app-frame-nav, .app-frame-backdrop', [
        '@media (prefers-reduced-motion: reduce)',
      ])
    ).toEqual({ transition: 'none !important' });
  });

  it('prefixes every class, and only classes', () => {
    const selectors = PREFIXED.filter(
      r => !r.context.some(c => c.startsWith('@keyframes'))
    ).map(r => r.selector);
    const classes = selectors.flatMap(s => s.match(/\.[\w-]+/g) ?? []);
    expect(classes.length).toBeGreaterThan(0);
    expect(classes.filter(c => !c.startsWith('.bestax-'))).toEqual([]);
    expect(selectors).toContain(
      '.bestax-app-frame.bestax-is-desktop.bestax-is-nav-collapsed > .bestax-app-frame-nav'
    );
    expect(selectors).toContain('html:has(.bestax-app-frame)');
    expect(
      selectors.some(s =>
        s.includes(
          '.bestax-app-frame.bestax-is-desktop.bestax-is-nav-collapsed > .bestax-app-frame-nav.bestax-is-rail .bestax-menu-item-label'
        )
      )
    ).toBe(true);
    expect(
      find(
        PREFIXED,
        ':where(.bestax-app-frame.bestax-is-desktop.bestax-is-nav-collapsed > .bestax-app-frame-nav.bestax-is-rail) .bestax-menu',
        [DESKTOP]
      )
    ).toEqual({
      '--bulma-menu-item-radius': 'var(--bulma-app-frame-nav-rail-item-radius)',
    });
  });
});

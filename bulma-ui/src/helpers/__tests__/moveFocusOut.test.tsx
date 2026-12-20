import { focusWithoutTabStop, moveFocusOut } from '../moveFocusOut';

/** A part that's hiding with a link in it, a target and a fallback. */
function setUp() {
  document.body.innerHTML = `
    <nav id="fallback">
      <a id="target" href="#t">Target</a>
      <span id="plain">No link</span>
      <ul id="part"><li><a id="inside" href="#i">Inside</a></li></ul>
    </nav>
    <a id="outside" href="#o">Outside</a>`;
  const $ = (id: string) => document.getElementById(id) as HTMLElement;
  return {
    part: $('part'),
    inside: $('inside'),
    target: $('target'),
    plain: $('plain'),
    fallback: $('fallback'),
    outside: $('outside'),
  };
}

describe('moveFocusOut', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('moves focus from a hiding part to the target', () => {
    const { part, inside, target, fallback } = setUp();
    inside.focus();
    moveFocusOut([part], target, fallback);
    expect(target).toHaveFocus();
    expect(fallback).not.toHaveAttribute('tabindex');
  });

  it('leaves focus that isn’t in a hiding part alone', () => {
    const { part, target, fallback, outside } = setUp();
    outside.focus();
    moveFocusOut([part], target, fallback);
    expect(outside).toHaveFocus();
  });

  it('falls back when the target can’t take focus, with a tabindex until focus leaves', () => {
    const { part, inside, plain, fallback, outside } = setUp();
    inside.focus();
    moveFocusOut([part], plain, fallback);
    expect(fallback).toHaveFocus();
    expect(fallback).toHaveAttribute('tabindex', '-1');
    outside.focus();
    expect(fallback).not.toHaveAttribute('tabindex');
  });

  it('gives the fallback its focus ring, and lets the browser scroll to it', () => {
    const { part, inside, plain, fallback } = setUp();
    const focus = vi.spyOn(fallback, 'focus');
    inside.focus();
    moveFocusOut([part], plain, fallback);
    expect(fallback).toHaveFocus();
    expect(fallback).not.toHaveAttribute('style');
    expect(focus).toHaveBeenCalledTimes(1);
    expect(focus.mock.calls[0][0]?.preventScroll).toBeFalsy();
  });

  it('leaves no tabindex on a fallback that can’t take focus either', () => {
    const { part, inside, plain, fallback } = setUp();
    // As a hidden one can't, which jsdom doesn't lay out to know.
    fallback.focus = vi.fn();
    inside.focus();
    moveFocusOut([part], plain, fallback);
    expect(fallback.focus).toHaveBeenCalled();
    expect(fallback).not.toHaveAttribute('tabindex');
  });

  it('keeps a fallback’s own tabindex', () => {
    const { part, inside, fallback, outside } = setUp();
    fallback.setAttribute('tabindex', '0');
    inside.focus();
    moveFocusOut([part], null, fallback);
    expect(fallback).toHaveFocus();
    outside.focus();
    expect(fallback).toHaveAttribute('tabindex', '0');
  });

  it('does nothing more with no fallback', () => {
    const { part, inside, plain } = setUp();
    inside.focus();
    moveFocusOut([part], plain, null);
    expect(inside).toHaveFocus();
  });
});

describe('focusWithoutTabStop', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  /** A heading, which can't take focus on its own, and a link after it. */
  function setUp(style?: string) {
    document.body.innerHTML = `
      <h1 id="heading"${style ? ` style="${style}"` : ''}>Title</h1>
      <a id="link" href="#l">Link</a>`;
    return {
      heading: document.getElementById('heading') as HTMLElement,
      link: document.getElementById('link') as HTMLElement,
    };
  }

  it('focuses with a tabindex until focus leaves, its ring and scrolling left to the browser', () => {
    const { heading, link } = setUp();
    const focus = vi.spyOn(heading, 'focus');
    expect(focusWithoutTabStop(heading)).toBe(true);
    expect(heading).toHaveFocus();
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(heading).not.toHaveAttribute('style');
    expect(focus.mock.calls[0][0]?.preventScroll).toBeFalsy();
    link.focus();
    expect(heading).not.toHaveAttribute('tabindex');
  });

  it('focuses without scrolling when asked', () => {
    const { heading } = setUp();
    const focus = vi.spyOn(heading, 'focus');
    focusWithoutTabStop(heading, { preventScroll: true });
    expect(heading).toHaveFocus();
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
  });

  it('draws no ring while it holds the tabindex when asked, then leaves no style it didn’t have', () => {
    const { heading, link } = setUp();
    focusWithoutTabStop(heading, { noRing: true });
    expect(heading).toHaveFocus();
    expect(heading.style.outline).toBe('none');
    link.focus();
    expect(heading).not.toHaveAttribute('tabindex');
    expect(heading).not.toHaveAttribute('style');
  });

  it('puts back an outline and a style of its own', () => {
    const { heading, link } = setUp('outline: 1px dotted; color: red');
    focusWithoutTabStop(heading, { noRing: true });
    expect(heading.style.outline).toBe('none');
    link.focus();
    expect(heading.style.outline).toBe('1px dotted');
    expect(heading.style.color).toBe('red');
  });

  it('takes the tabindex and the outline back at once from one that won’t take focus', () => {
    const { heading } = setUp();
    heading.focus = vi.fn();
    expect(focusWithoutTabStop(heading, { noRing: true })).toBe(false);
    expect(heading).not.toHaveAttribute('tabindex');
    expect(heading).not.toHaveAttribute('style');
  });

  it('focuses one with a tabindex of its own once, and leaves it and its ring alone', () => {
    const { heading, link } = setUp();
    heading.setAttribute('tabindex', '0');
    const focus = vi.spyOn(heading, 'focus');
    expect(
      focusWithoutTabStop(heading, { preventScroll: true, noRing: true })
    ).toBe(true);
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
    expect(heading).not.toHaveAttribute('style');
    link.focus();
    expect(heading).toHaveAttribute('tabindex', '0');
  });
});

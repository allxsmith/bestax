// A `hasAutoSize` textarea grows with its content through CSS
// `field-sizing: content` where that applies, and through
// `useAutoSizeFallback` where it doesn't: a browser without the property, or
// a page without bestax's CSS. jsdom has neither the property nor layout, so
// the fallback is what runs here. Every textarea's `scrollHeight` comes from
// its value, wrapped at its own width, held to its min and max width, or at
// the width in `sizes` when it has none, and every element's `offsetWidth` is
// that width, so a test changes what the browser would lay out by changing
// `sizes`. jsdom doesn't resolve `var()`, so the min and max
// height that minRows and maxRows give through Bulma's textarea variables come
// from a stylesheet here, in px (`bounds`).
import React, { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { TextAreaBase } from '../../form/TextAreaBase';
import { TextArea } from '../../form/TextArea';
import { resetDevWarnings } from '../devWarnings';

// A line is 20px, the padding 5px a side and the border 1px, so `count` lines
// take `count * 20 + 12` px under `border-box`, as Bulma sizes a textarea.
const LINE = 20;
const PADDING = 5;
const BORDER = 1;
const BOX: React.CSSProperties = {
  boxSizing: 'border-box',
  lineHeight: `${LINE}px`,
  padding: `${PADDING}px`,
  borderWidth: `${BORDER}px`,
  borderStyle: 'solid',
};
const tall = (count: number) => `${count * LINE + 2 * (PADDING + BORDER)}px`;

const sizes = { width: 200, char: 10 };

/** The lines `text` wraps to in a box `width` wide. */
const linesOf = (text: string, width: number) => {
  // A box too narrow for a character still takes one a line.
  const perLine = Math.max(1, Math.floor(width / sizes.char));
  return text
    .split('\n')
    .reduce((n, line) => n + Math.max(1, Math.ceil(line.length / perLine)), 0);
};

const saved = new Map<string, PropertyDescriptor | undefined>();
beforeAll(() => {
  const getters: Record<string, (this: HTMLElement) => number> = {
    scrollHeight() {
      if (!(this instanceof HTMLTextAreaElement)) return 0;
      const style = getComputedStyle(this);
      const width = Math.min(
        Math.max(
          parseFloat(style.width) || sizes.width,
          parseFloat(style.minWidth) || 0
        ),
        parseFloat(style.maxWidth) || Infinity
      );
      return linesOf(this.value, width) * LINE + 2 * PADDING;
    },
    offsetWidth: () => sizes.width,
  };
  for (const [key, get] of Object.entries(getters)) {
    saved.set(key, Object.getOwnPropertyDescriptor(HTMLElement.prototype, key));
    Object.defineProperty(HTMLElement.prototype, key, {
      configurable: true,
      get,
    });
  }
});

afterAll(() => {
  for (const [key, descriptor] of saved) {
    if (descriptor)
      Object.defineProperty(HTMLElement.prototype, key, descriptor);
    else
      delete (HTMLElement.prototype as unknown as Record<string, unknown>)[key];
  }
});

/** A ResizeObserver whose callbacks a test runs by hand. */
class ManualResizeObserver {
  static all: ManualResizeObserver[] = [];
  constructor(private callback: () => void) {
    ManualResizeObserver.all.push(this);
  }
  observe() {}
  unobserve() {}
  disconnect() {
    ManualResizeObserver.all = ManualResizeObserver.all.filter(o => o !== this);
  }
  static fire() {
    act(() => ManualResizeObserver.all.forEach(o => o.callback()));
  }
}

const global = globalThis as { ResizeObserver?: unknown };
const originalResizeObserver = global.ResizeObserver;

beforeEach(() => {
  Object.assign(sizes, { width: 200, char: 10 });
  ManualResizeObserver.all = [];
  global.ResizeObserver = ManualResizeObserver;
  resetDevWarnings();
});

let sheets: HTMLStyleElement[] = [];

afterEach(() => {
  global.ResizeObserver = originalResizeObserver;
  vi.restoreAllMocks();
  sheets.forEach(sheet => sheet.remove());
  sheets = [];
});

/** Gives every textarea a `min` and `max` height, as a stylesheet would. */
const bounds = (min: string, max = 'none') => {
  const sheet = document.createElement('style');
  sheet.textContent = `.textarea { min-height: ${min}; max-height: ${max}; }`;
  document.head.appendChild(sheet);
  sheets.push(sheet);
  return sheet;
};

const field = () =>
  screen.getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement;

/** Runs what the page queued for its next frame. */
const nextFrame = () =>
  act(
    () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
  );

/** Types `value` into the field, as an `input` event brings it. */
const type = (value: string) => fireEvent.input(field(), { target: { value } });

const height = () => field().style.height;
const overflow = () => field().style.overflowY;

/** The hidden textareas the fallback measures with. */
const copies = () =>
  Array.from(document.querySelectorAll('textarea[aria-hidden="true"]'));

/** Makes `getComputedStyle` say `field-sizing: content` while `on()` is true. */
const fieldSizing = (on: () => boolean) => {
  const real = window.getComputedStyle;
  vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => {
    const style = real(el, pseudo);
    return new Proxy(style, {
      get(target, key) {
        if (key === 'getPropertyValue') {
          return (name: string) =>
            name === 'field-sizing' && on()
              ? 'content'
              : target.getPropertyValue(name);
        }
        const value = Reflect.get(target, key);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
  });
};

describe('the measuring fallback', () => {
  it('grows the field with its text, then stops at its max height and scrolls', () => {
    bounds(tall(1), tall(4));
    render(<TextAreaBase aria-label="Message" hasAutoSize style={BOX} />);
    expect(height()).toBe(tall(1));
    expect(overflow()).toBe('hidden');
    type('one\ntwo\nthree');
    expect(height()).toBe(tall(3));
    expect(overflow()).toBe('hidden');
    type('one\ntwo\nthree\nfour');
    expect(height()).toBe(tall(4));
    expect(overflow()).toBe('hidden');
    type('one\ntwo\nthree\nfour\nfive\nsix');
    expect(height()).toBe(tall(4));
    // The stylesheet's overflow, so the rest scrolls.
    expect(overflow()).toBe('');
    type('one');
    expect(height()).toBe(tall(1));
    expect(overflow()).toBe('hidden');
  });

  it('measures a long line by how it wraps', () => {
    bounds(tall(1));
    render(<TextAreaBase aria-label="Message" hasAutoSize style={BOX} />);
    // 20 characters fit on a line 200px wide.
    type('x'.repeat(50));
    expect(height()).toBe(tall(3));
  });

  it('measures again when a controlled value changes, as a composer clears it after sending', () => {
    bounds(tall(1), tall(6));
    const Composer = ({ value }: { value: string }) => (
      <TextAreaBase
        aria-label="Message"
        hasAutoSize
        style={BOX}
        value={value}
        onChange={() => {}}
      />
    );
    const { rerender } = render(<Composer value={'a\nb\nc'} />);
    expect(height()).toBe(tall(3));
    rerender(<Composer value="" />);
    expect(height()).toBe(tall(1));
  });

  it('measures again once a controlled field refuses an edit', async () => {
    bounds(tall(1), tall(6));
    const OneLine = () => {
      const [value, setValue] = useState('Hi');
      return (
        <TextAreaBase
          aria-label="Message"
          hasAutoSize
          style={BOX}
          value={value}
          onChange={event => setValue(event.target.value.replace(/\n/g, ''))}
        />
      );
    };
    render(<OneLine />);
    // React puts the value back at the end of its handler and renders
    // nothing, since the state didn't change.
    type('Hi\n');
    await act(async () => {});
    expect(field().value).toBe('Hi');
    expect(height()).toBe(tall(1));
  });

  it('reads its min and max height again each time it measures', () => {
    const sheet = bounds(tall(1));
    render(<TextAreaBase aria-label="Message" hasAutoSize style={BOX} />);
    type('1\n2\n3');
    expect(height()).toBe(tall(3));
    sheet.remove();
    bounds(tall(5));
    type('1\n2\n3\n4');
    expect(height()).toBe(tall(5));
  });

  it("keeps to the caller's inline maxHeight, which wins over the bounds as in CSS", () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    bounds(tall(1), tall(10));
    render(
      <TextAreaBase
        aria-label="Message"
        hasAutoSize
        style={{ ...BOX, maxHeight: tall(2) }}
      />
    );
    type('1\n2\n3\n4\n5');
    expect(height()).toBe(tall(2));
    // At the max, so the rest scrolls rather than being cut off.
    expect(overflow()).toBe('');
  });

  it('lets the min height win over a smaller max, as CSS does', () => {
    bounds(tall(3), tall(2));
    render(<TextAreaBase aria-label="Message" hasAutoSize style={BOX} />);
    type('1\n2\n3\n4\n5');
    expect(height()).toBe(tall(3));
    expect(overflow()).toBe('');
  });

  it('sizes an empty field to its placeholder, as CSS does', () => {
    bounds(tall(1));
    render(
      <TextAreaBase
        aria-label="Message"
        hasAutoSize
        style={BOX}
        placeholder={'Write a message.\nShift+Enter adds a line.'}
      />
    );
    expect(height()).toBe(tall(3));
    type('Hi');
    expect(height()).toBe(tall(1));
  });

  it('fits its text with no bound from anywhere', () => {
    render(<TextAreaBase aria-label="Message" hasAutoSize style={BOX} />);
    expect(height()).toBe(tall(1));
    type('1\n2\n3\n4\n5\n6\n7\n8\n9\n10');
    expect(height()).toBe(tall(10));
    expect(overflow()).toBe('hidden');
  });

  it('measures a content-box field without its padding and border', () => {
    bounds(`${2 * LINE}px`, `${4 * LINE}px`);
    render(
      <TextAreaBase
        aria-label="Message"
        hasAutoSize
        style={{ ...BOX, boxSizing: 'content-box' }}
      />
    );
    expect(height()).toBe(`${2 * LINE}px`);
    type('1\n2\n3');
    expect(height()).toBe(`${3 * LINE}px`);
    type('1\n2\n3\n4\n5');
    expect(height()).toBe(`${4 * LINE}px`);
  });

  it('measures again after its form resets, once the field has', async () => {
    bounds(tall(1));
    render(
      <form aria-label="Chat">
        <TextAreaBase
          aria-label="Message"
          hasAutoSize
          style={BOX}
          defaultValue="Hi"
        />
      </form>
    );
    type('1\n2\n3');
    // The measurement queued after the input, so only the reset's is left.
    await act(async () => {});
    expect(height()).toBe(tall(3));
    const form = screen.getByRole('form') as HTMLFormElement;
    await act(async () => {
      form.reset();
      await new Promise(resolve => requestAnimationFrame(resolve));
    });
    expect(field().value).toBe('Hi');
    expect(height()).toBe(tall(1));
  });

  it('measures again after its form resets inside a shadow root', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const container = document.createElement('div');
    host.attachShadow({ mode: 'open' }).appendChild(container);
    try {
      render(
        <form aria-label="Chat">
          <TextAreaBase
            aria-label="Message"
            hasAutoSize
            style={BOX}
            defaultValue="Hi"
          />
        </form>,
        { container }
      );
      const textarea = container.querySelector('textarea')!;
      fireEvent.input(textarea, { target: { value: '1\n2\n3' } });
      // The measurement queued after the input, so only the reset's is left.
      await act(async () => {});
      expect(textarea.style.height).toBe(tall(3));
      // A reset event doesn't leave the shadow root.
      await act(async () => {
        container.querySelector('form')!.reset();
        await new Promise(resolve => requestAnimationFrame(resolve));
      });
      expect(textarea.value).toBe('Hi');
      expect(textarea.style.height).toBe(tall(1));
    } finally {
      host.remove();
    }
  });

  it("leaves another form's reset alone", async () => {
    bounds(tall(1));
    render(
      <>
        <form aria-label="Chat">
          <TextAreaBase aria-label="Message" hasAutoSize style={BOX} />
        </form>
        <form aria-label="Search">
          <textarea aria-label="Query" />
        </form>
      </>
    );
    type('1\n2\n3');
    // The measurement queued after the input.
    await act(async () => {});
    // Set without an input event, so only a measurement would show it.
    field().value = '';
    const other = screen.getByRole('form', { name: 'Search' });
    await act(async () => {
      (other as HTMLFormElement).reset();
      await new Promise(resolve => requestAnimationFrame(resolve));
    });
    expect(height()).toBe(tall(3));
  });

  it('measures again in the frame after its width changes, and not for a height change', async () => {
    bounds(tall(1));
    render(<TextAreaBase aria-label="Message" hasAutoSize style={BOX} />);
    type('x'.repeat(50));
    // The measurement queued after the input.
    await act(async () => {});
    expect(height()).toBe(tall(3));
    // Its own height changing reports a resize at the same width.
    field().value = '';
    ManualResizeObserver.fire();
    await nextFrame();
    expect(height()).toBe(tall(3));
    field().value = 'x'.repeat(50);
    sizes.width = 500;
    ManualResizeObserver.fire();
    // Not inside the observer's callback, where resizing the field would
    // make the browser report a loop.
    expect(height()).toBe(tall(3));
    await nextFrame();
    expect(height()).toBe(tall(1));
  });

  it("wraps its copy at the field's width, whatever a page sets for every textarea", () => {
    const sheet = document.createElement('style');
    sheet.textContent = 'textarea { min-width: 500px; }';
    document.head.appendChild(sheet);
    sheets.push(sheet);
    render(
      <TextAreaBase
        aria-label="Message"
        hasAutoSize
        style={{ ...BOX, width: '200px' }}
      />
    );
    // 20 characters fit on a line 200px wide, and 50 on one 500px wide.
    type('x'.repeat(50));
    expect(height()).toBe(tall(3));
  });

  it('measures again when a web font loads', async () => {
    bounds(tall(1));
    let finish = () => {};
    const fonts = Object.assign(new EventTarget(), {
      status: 'loaded',
      ready: Promise.resolve(),
    });
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: fonts,
    });
    try {
      render(<TextAreaBase aria-label="Message" hasAutoSize style={BOX} />);
      type('x'.repeat(30));
      expect(height()).toBe(tall(2));
      await act(async () => {
        fonts.status = 'loading';
        fonts.ready = new Promise<void>(resolve => {
          finish = resolve;
        });
        fonts.dispatchEvent(new Event('loading'));
      });
      // The web font is narrower, so the text fits on one line.
      sizes.char = 5;
      await act(async () => {
        fonts.status = 'loaded';
        finish();
        await fonts.ready;
      });
      expect(height()).toBe(tall(1));
    } finally {
      delete (document as unknown as Record<string, unknown>).fonts;
    }
  });

  it('waits for a box when it mounts inside display: none', async () => {
    bounds(tall(2));
    sizes.width = 0;
    render(
      <TextAreaBase
        aria-label="Message"
        hasAutoSize
        style={BOX}
        defaultValue="Hi"
      />
    );
    expect(height()).toBe('');
    sizes.width = 200;
    ManualResizeObserver.fire();
    await nextFrame();
    expect(height()).toBe(tall(2));
  });

  it('works without a ResizeObserver', () => {
    bounds(tall(1));
    global.ResizeObserver = undefined;
    render(<TextAreaBase aria-label="Message" hasAutoSize style={BOX} />);
    type('1\n2');
    expect(height()).toBe(tall(2));
  });

  it('grows a TextArea, which renders TextAreaBase inside its Field', () => {
    bounds(tall(1), tall(3));
    render(<TextArea label="Message" hasAutoSize style={BOX} />);
    type('1\n2');
    expect(height()).toBe(tall(2));
  });

  it('measures with one hidden copy, which it removes on unmount', () => {
    const { unmount } = render(
      <TextAreaBase aria-label="Message" hasAutoSize style={BOX} />
    );
    expect(copies()).toHaveLength(1);
    expect(copies()[0]).toHaveAttribute('tabindex', '-1');
    unmount();
    expect(copies()).toHaveLength(0);
  });

  it('gives the height back when hasAutoSize goes off', () => {
    bounds(tall(2));
    const { rerender } = render(
      <TextAreaBase aria-label="Message" hasAutoSize style={BOX} />
    );
    expect(height()).toBe(tall(2));
    rerender(<TextAreaBase aria-label="Message" style={BOX} />);
    expect(height()).toBe('');
    expect(overflow()).toBe('');
    expect(copies()).toHaveLength(0);
    type('1\n2\n3');
    expect(height()).toBe('');
  });

  it('leaves an inline height alone, which stops it growing as in CSS', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <TextAreaBase
        aria-label="Message"
        hasAutoSize
        style={{ ...BOX, height: '50px' }}
      />
    );
    type('1\n2\n3');
    expect(height()).toBe('50px');
    expect(copies()).toHaveLength(0);
  });

  it('leaves an inline blockSize alone, as a height', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <TextAreaBase
        aria-label="Message"
        hasAutoSize
        style={{ ...BOX, blockSize: '50px' }}
      />
    );
    type('1\n2\n3');
    expect(height()).toBe('');
    expect(copies()).toHaveLength(0);
  });

  it.each([
    ['the value it starts with', { defaultValue: 'Hi' }],
    ['the placeholder', { placeholder: 'Hi' }],
    ['a class', { className: 'is-size-7' }],
    ['the size', { size: 'large' as const }],
    ['rows', { rows: 2 }],
    ['minRows', { minRows: 1 }],
    ['maxRows', { maxRows: 9 }],
    ['an inline maxHeight', { style: { ...BOX, maxHeight: '500px' } }],
  ])(
    'measures again after a render that changes %s, and not after one that changes nothing',
    (_what, change) => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      bounds(tall(1));
      const { rerender } = render(
        <TextAreaBase aria-label="Message" hasAutoSize style={BOX} />
      );
      // Set without an input event, so only a measurement would show it.
      field().value = '1\n2\n3';
      rerender(<TextAreaBase aria-label="Message" hasAutoSize style={BOX} />);
      expect(height()).toBe(tall(1));
      rerender(
        <TextAreaBase
          aria-label="Message"
          hasAutoSize
          style={BOX}
          {...change}
        />
      );
      expect(height()).toBe(tall(3));
    }
  );

  it('keeps an inline height that arrives in the render that stops it', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    bounds(tall(2));
    const { rerender } = render(
      <TextAreaBase aria-label="Message" hasAutoSize style={BOX} />
    );
    expect(height()).toBe(tall(2));
    rerender(
      <TextAreaBase
        aria-label="Message"
        hasAutoSize
        style={{ ...BOX, height: '50px' }}
      />
    );
    expect(height()).toBe('50px');
  });

  it("keeps the caller's inline overflowY", () => {
    bounds(tall(1), tall(2));
    const { rerender } = render(
      <TextAreaBase
        aria-label="Message"
        hasAutoSize
        style={{ ...BOX, overflowY: 'scroll' }}
      />
    );
    expect(height()).toBe(tall(1));
    expect(overflow()).toBe('scroll');
    type('1\n2\n3');
    expect(overflow()).toBe('scroll');
    rerender(
      <TextAreaBase
        aria-label="Message"
        style={{ ...BOX, overflowY: 'scroll' }}
      />
    );
    expect(overflow()).toBe('scroll');
  });

  it('does nothing without hasAutoSize', () => {
    render(<TextAreaBase aria-label="Message" rows={2} style={BOX} />);
    type('1\n2\n3');
    expect(height()).toBe('');
    expect(copies()).toHaveLength(0);
    expect(ManualResizeObserver.all).toHaveLength(0);
  });
});

describe('where CSS sizes the field', () => {
  it('adds no listeners and sets no height', () => {
    fieldSizing(() => true);
    const added = vi.spyOn(HTMLTextAreaElement.prototype, 'addEventListener');
    render(<TextAreaBase aria-label="Message" hasAutoSize style={BOX} />);
    type('1\n2\n3');
    expect(height()).toBe('');
    // React listens for `invalid` on the field itself, and nothing else does.
    expect(added.mock.calls.map(([type]) => type)).not.toContain('input');
    expect(copies()).toHaveLength(0);
    expect(ManualResizeObserver.all).toHaveLength(0);
  });

  it('gives the height back once a stylesheet that loads late sizes it', () => {
    bounds(tall(1));
    let loaded = false;
    fieldSizing(() => loaded);
    render(<TextAreaBase aria-label="Message" hasAutoSize style={BOX} />);
    type('1\n2\n3');
    expect(height()).toBe(tall(3));
    expect(overflow()).toBe('hidden');
    loaded = true;
    type('1\n2\n3\n4');
    expect(height()).toBe('');
    expect(overflow()).toBe('');
  });
});

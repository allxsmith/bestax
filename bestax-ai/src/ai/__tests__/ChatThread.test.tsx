import { createRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { ConfigProvider } from '@allxsmith/bestax-bulma';
import { ChatThread, type ChatThreadProps } from '../ChatThread';

// jsdom lays nothing out, so the tests lay the thread out themselves: the
// part that scrolls is VIEW pixels tall, each message is as tall as its
// `data-height` (50 without one), and they sit one after another from the
// top. Scrolling moves the messages up by scrollTop, and the thread's own
// `scrollTo` lands at once and fires a scroll, as a browser's does a moment
// later.
const VIEW = 300;
const DEFAULT_HEIGHT = 50;

const isViewport = (el: Element) =>
  el.classList.contains('scroll-area-viewport') ||
  el.classList.contains('bestax-scroll-area-viewport');

const logOf = (viewport: Element) => viewport.firstElementChild!;

const heightOf = (el: Element) =>
  Number(el.getAttribute('data-height') ?? DEFAULT_HEIGHT);

const contentHeight = (viewport: Element) =>
  Array.from(logOf(viewport).children).reduce(
    (sum, child) => sum + heightOf(child),
    0
  );

const scrollTops = new WeakMap<Element, number>();

const maxTop = (viewport: Element) =>
  Math.max(0, contentHeight(viewport) - VIEW);

const setTop = (el: Element, top: number) =>
  scrollTops.set(el, Math.min(Math.max(0, top), maxTop(el)));

const scrollTo = vi.fn(function (this: HTMLElement, options: ScrollToOptions) {
  setTop(this, options.top!);
  fireEvent.scroll(this);
});

/** The descriptors the tests lay over HTMLElement's, put back after each. */
const layout: Record<string, PropertyDescriptor> = {
  scrollHeight: {
    configurable: true,
    get(this: HTMLElement) {
      return isViewport(this) ? Math.max(VIEW, contentHeight(this)) : 0;
    },
  },
  clientHeight: {
    configurable: true,
    get(this: HTMLElement) {
      return isViewport(this) ? VIEW : 0;
    },
  },
  scrollTop: {
    configurable: true,
    get(this: HTMLElement) {
      return scrollTops.get(this) ?? 0;
    },
    set(this: HTMLElement, value: number) {
      setTop(this, value);
    },
  },
  scrollTo: { configurable: true, writable: true, value: scrollTo },
  getBoundingClientRect: {
    configurable: true,
    writable: true,
    value(this: HTMLElement) {
      let top = 0;
      const log = this.parentElement;
      const viewport = log?.parentElement;
      if (viewport && isViewport(viewport)) {
        for (const sibling of Array.from(log.children)) {
          if (sibling === this) break;
          top += heightOf(sibling);
        }
        top -= viewport.scrollTop;
      }
      return { top, bottom: top + heightOf(this), left: 0, right: 0 };
    },
  },
};

/** A ResizeObserver the tests fire by hand. */
class MockResizeObserver {
  static instances: MockResizeObserver[] = [];
  observed = new Set<Element>();
  constructor(private callback: ResizeObserverCallback) {
    MockResizeObserver.instances.push(this);
  }
  observe(el: Element) {
    this.observed.add(el);
  }
  unobserve(el: Element) {
    this.observed.delete(el);
  }
  disconnect() {
    this.observed.clear();
  }
}

/** Reports a resize to every observer, as the browser does after layout. */
const resize = () =>
  act(() => {
    for (const observer of MockResizeObserver.instances) {
      if (observer.observed.size > 0) {
        observer['callback']([], observer as unknown as ResizeObserver);
      }
    }
  });

const originalMatchMedia = window.matchMedia;

beforeEach(() => {
  MockResizeObserver.instances = [];
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver =
    MockResizeObserver;
  Object.defineProperties(HTMLElement.prototype, layout);
  scrollTo.mockClear();
});

afterEach(() => {
  delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
  for (const key of Object.keys(layout)) {
    delete (HTMLElement.prototype as unknown as Record<string, unknown>)[key];
  }
  window.matchMedia = originalMatchMedia;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

interface Message {
  id: string;
  height?: number;
  /** Marked busy, as a reply still arriving is. */
  busy?: boolean;
}

const messages = (count: number, prefix = 'm'): Message[] =>
  Array.from({ length: count }, (_, i) => ({ id: `${prefix}${i}` }));

const Thread = ({
  items,
  ...props
}: { items: Message[] } & Partial<ChatThreadProps>) => (
  <ChatThread {...props}>
    {items.map(item => (
      <p
        key={item.id}
        data-height={item.height ?? DEFAULT_HEIGHT}
        aria-busy={item.busy || undefined}
      >
        {item.id}
      </p>
    ))}
  </ChatThread>
);

const viewportOf = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.scroll-area-viewport')!;

const bottomOf = (viewport: HTMLElement) => maxTop(viewport);

/** Scrolls the way a reader does: a scroll the thread didn't start. */
const readerScroll = (viewport: HTMLElement, top: number) =>
  act(() => {
    setTop(viewport, top);
    fireEvent.scroll(viewport);
  });

const jumpButton = () =>
  screen.queryByRole('button', { name: 'Jump to latest' });

describe('ChatThread', () => {
  describe('rendering', () => {
    it('renders its children in a log, spaced as a Stack', () => {
      const { container } = render(<Thread items={messages(2)} />);
      const root = container.firstElementChild!;
      expect(root).toHaveClass('chat-thread');
      const log = screen.getByRole('log');
      expect(log).toHaveClass('stack', 'is-vertical', 'chat-thread-log');
      expect(log).toHaveAttribute('aria-relevant', 'additions');
      expect(log).toHaveAttribute('aria-busy', 'false');
      expect(log.children).toHaveLength(2);
      expect(log.parentElement).toHaveClass('scroll-area-viewport');
      expect(log.parentElement!.parentElement).toHaveClass(
        'scroll-area',
        'is-vertical',
        'chat-thread-scroll'
      );
    });

    it('is busy while a reply streams', () => {
      const { rerender } = render(<Thread items={messages(2)} isStreaming />);
      expect(screen.getByRole('log')).toHaveAttribute('aria-busy', 'true');
      rerender(<Thread items={messages(2)} />);
      expect(screen.getByRole('log')).toHaveAttribute('aria-busy', 'false');
    });

    it('puts the helper props, the other attributes and the ref on the root', () => {
      const ref = createRef<HTMLDivElement>();
      const { container } = render(
        <ChatThread
          ref={ref}
          className="mine"
          id="thread"
          p="2"
          textColor="primary"
          bgColor="light"
          style={{ border: '1px solid' }}
        >
          <p>Hello</p>
        </ChatThread>
      );
      const root = container.firstElementChild as HTMLElement;
      expect(ref.current).toBe(root);
      expect(root).toHaveAttribute('id', 'thread');
      expect(root).toHaveClass(
        'chat-thread',
        'mine',
        'p-2',
        'has-text-primary',
        'has-background-light'
      );
      expect(root.style.border).toBe('1px solid');
      expect(root.style.height).toBe('');
    });

    it('takes its height, and a height to grow to, beside its own style', () => {
      const { container, rerender } = render(
        <Thread
          items={messages(1)}
          height={320}
          style={{ border: '1px solid' }}
        />
      );
      const root = container.firstElementChild as HTMLElement;
      expect(root.style.height).toBe('320px');
      expect(root.style.border).toBe('1px solid');
      rerender(<Thread items={messages(1)} maxHeight="30rem" />);
      expect(root.style.maxHeight).toBe('30rem');
      expect(root.style.height).toBe('');
    });

    it('prefixes every class it draws', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <Thread items={messages(10)} />
        </ConfigProvider>
      );
      expect(container.querySelector('.bestax-chat-thread')).not.toBeNull();
      const log = screen.getByRole('log');
      expect(log).toHaveClass('bestax-stack', 'bestax-chat-thread-log');
      expect(log.parentElement!.parentElement).toHaveClass(
        'bestax-chat-thread-scroll'
      );
      const viewport = container.querySelector<HTMLElement>(
        '.bestax-scroll-area-viewport'
      )!;
      readerScroll(viewport, 0);
      expect(jumpButton()).toHaveClass(
        'bestax-button',
        'bestax-chat-thread-jump'
      );
      const classes = Array.from(container.querySelectorAll('*')).flatMap(el =>
        Array.from(el.classList)
      );
      expect(classes.filter(name => !name.startsWith('bestax-'))).toEqual([]);
    });

    it('is a region named for the conversation while its messages overflow it', () => {
      const { rerender } = render(<Thread items={messages(2)} />);
      expect(screen.queryByRole('region')).toBeNull();
      rerender(<Thread items={messages(10)} />);
      resize();
      expect(
        screen.getByRole('region', { name: 'Conversation' })
      ).toHaveAttribute('tabindex', '0');
      rerender(<Thread items={messages(10)} aria-label="Unterhaltung" />);
      expect(screen.getByRole('region', { name: 'Unterhaltung' })).toBe(
        screen.getByRole('log').parentElement
      );
      rerender(
        <>
          <h2 id="support">Support chat</h2>
          <Thread items={messages(10)} aria-labelledby="support" />
        </>
      );
      const region = screen.getByRole('region', { name: 'Support chat' });
      expect(region).not.toHaveAttribute('aria-label');
      expect(region.parentElement!.parentElement).not.toHaveAttribute(
        'aria-labelledby'
      );
    });

    it('calls its onScroll as the thread scrolls', () => {
      const onScroll = vi.fn();
      const { container } = render(
        <Thread items={messages(10)} onScroll={onScroll} />
      );
      onScroll.mockClear();
      readerScroll(viewportOf(container), 20);
      expect(onScroll).toHaveBeenCalledTimes(1);
      expect(onScroll.mock.calls[0][0].target).toBe(viewportOf(container));
    });

    it('carries on safely when its onScroll takes the thread away', () => {
      // The reader's scroll closes the thread, not its own scroll on mount.
      let closeOnScroll = false;
      function Host() {
        const [shown, setShown] = useState(true);
        return shown ? (
          <Thread
            items={messages(10)}
            onScroll={() => {
              // eslint-disable-next-line @eslint-react/dom-no-flush-sync -- an app that closes the thread at once, before the handler goes on
              if (closeOnScroll) flushSync(() => setShown(false));
            }}
          />
        ) : (
          <p>Closed</p>
        );
      }
      const { container } = render(<Host />);
      const viewport = viewportOf(container);
      // An error in an event handler is reported to the window, not thrown.
      const errors: unknown[] = [];
      const report = (event: ErrorEvent) => {
        errors.push(event.error);
        event.preventDefault();
      };
      window.addEventListener('error', report);
      closeOnScroll = true;
      try {
        readerScroll(viewport, 20);
      } finally {
        window.removeEventListener('error', report);
      }
      expect(errors).toEqual([]);
      expect(screen.getByText('Closed')).toBeInTheDocument();
    });

    it('takes the flex container helpers on its root, a flex column', () => {
      const { container } = render(
        <Thread items={messages(2)} alignItems="center" />
      );
      expect(container.firstElementChild).toHaveClass(
        'chat-thread',
        'is-align-items-center'
      );
    });
  });

  describe('following the conversation', () => {
    it('starts at the bottom', () => {
      const { container } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
      expect(scrollTo).toHaveBeenCalledWith({
        top: 200,
        behavior: 'instant',
      });
      expect(jumpButton()).toBeNull();
    });

    it('follows new messages down while at the bottom', () => {
      const { container, rerender } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      rerender(<Thread items={messages(12)} />);
      resize();
      expect(viewport.scrollTop).toBe(300);
      expect(jumpButton()).toBeNull();
    });

    it('stays where the reader scrolled up to, and offers a jump back', () => {
      const { container, rerender } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      readerScroll(viewport, 120);
      expect(jumpButton()).toBeInTheDocument();
      rerender(<Thread items={messages(12)} />);
      resize();
      expect(viewport.scrollTop).toBe(120);
    });

    it('stays where the reader scrolled before its own scroll reported', () => {
      // The browser reports the thread's scroll to the bottom and the
      // reader's scroll up as one event, from where the reader left it.
      scrollTo.mockImplementationOnce(function (
        this: HTMLElement,
        options: ScrollToOptions
      ) {
        setTop(this, options.top!);
      });
      const { container, rerender } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      expect(viewport.scrollTop).toBe(200);
      readerScroll(viewport, 0);
      expect(jumpButton()).toBeInTheDocument();
      rerender(<Thread items={messages(12)} />);
      resize();
      expect(viewport.scrollTop).toBe(0);
    });

    it('stops following on a scroll up of a few pixels, near the bottom', () => {
      const { container, rerender } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      readerScroll(viewport, bottomOf(viewport) - 3);
      rerender(<Thread items={messages(11)} />);
      resize();
      expect(viewport.scrollTop).toBe(197);
      expect(jumpButton()).toBeInTheDocument();
    });

    it('follows again once the reader scrolls back to the bottom', () => {
      const { container, rerender } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      readerScroll(viewport, 120);
      readerScroll(viewport, 160);
      rerender(<Thread items={messages(11)} />);
      resize();
      expect(viewport.scrollTop).toBe(160);
      readerScroll(viewport, bottomOf(viewport) - 4);
      expect(jumpButton()).toBeNull();
      rerender(<Thread items={messages(12)} />);
      resize();
      expect(viewport.scrollTop).toBe(300);
    });

    it('keeps following when the messages shrink under it', () => {
      const { container, rerender } = render(<Thread items={messages(12)} />);
      const viewport = viewportOf(container);
      rerender(<Thread items={messages(11)} />);
      // The browser pulls the position back to the new bottom, and says so.
      readerScroll(viewport, 250);
      rerender(<Thread items={messages(12)} />);
      resize();
      expect(viewport.scrollTop).toBe(300);
    });

    it('follows when the thread itself changes size', () => {
      const { container } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      setTop(viewport, 150);
      resize();
      expect(viewport.scrollTop).toBe(200);
    });

    it('stays where it is with autoScroll off', () => {
      const { container, rerender } = render(
        <Thread items={messages(10)} autoScroll={false} />
      );
      const viewport = viewportOf(container);
      expect(viewport.scrollTop).toBe(0);
      rerender(<Thread items={messages(12)} autoScroll={false} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(0);
      expect(scrollTo).not.toHaveBeenCalled();
      expect(jumpButton()).toBeInTheDocument();
    });

    it('goes to the bottom, past the question, when autoScroll turns on mid-reply', () => {
      const long = [
        ...messages(6),
        { id: 'question', height: 60 },
        { id: 'reply', height: 600 },
      ];
      const { container, rerender } = render(
        <Thread items={messages(6)} autoScroll={false} />
      );
      const viewport = viewportOf(container);
      rerender(<Thread items={long} autoScroll={false} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(0);
      rerender(<Thread items={long} isStreaming />);
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
      long[long.length - 1] = { id: 'reply', height: 700 };
      rerender(<Thread items={[...long]} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
    });

    it('goes to the bottom when autoScroll turns on', () => {
      const { container, rerender } = render(
        <Thread items={messages(10)} autoScroll={false} />
      );
      const viewport = viewportOf(container);
      expect(viewport.scrollTop).toBe(0);
      rerender(<Thread items={messages(10)} />);
      expect(viewport.scrollTop).toBe(200);
      expect(jumpButton()).toBeNull();
    });

    it('starts at the bottom where there is no ResizeObserver, and follows nothing after', () => {
      delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
      const { container, rerender } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      expect(viewport.scrollTop).toBe(200);
      rerender(<Thread items={messages(12)} />);
      expect(viewport.scrollTop).toBe(200);
    });
  });

  describe('the jump button', () => {
    const mockReducedMotion = (reduce: boolean) => {
      window.matchMedia = vi.fn().mockReturnValue({
        matches: reduce,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }) as unknown as typeof window.matchMedia;
    };

    it('scrolls smoothly to the latest, and follows from there', () => {
      const { container, rerender } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      readerScroll(viewport, 40);
      scrollTo.mockClear();
      fireEvent.click(jumpButton()!);
      expect(scrollTo).toHaveBeenCalledWith({ top: 200, behavior: 'smooth' });
      expect(viewport.scrollTop).toBe(200);
      expect(jumpButton()).toBeNull();
      rerender(<Thread items={messages(11)} />);
      resize();
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: 250,
        behavior: 'instant',
      });
    });

    it('jumps at once for a reader who prefers reduced motion', () => {
      mockReducedMotion(true);
      const { container } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      readerScroll(viewport, 40);
      fireEvent.click(jumpButton()!);
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: 200,
        behavior: 'instant',
      });
    });

    it('follows at once when content arrives before a jump lands', () => {
      mockReducedMotion(false);
      const { container, rerender } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      readerScroll(viewport, 40);
      // The jump hasn't landed when more arrives.
      scrollTo.mockImplementationOnce(function (this: HTMLElement) {
        fireEvent.scroll(this);
      });
      fireEvent.click(jumpButton()!);
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: 200,
        behavior: 'smooth',
      });
      rerender(<Thread items={messages(11)} />);
      resize();
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: 250,
        behavior: 'instant',
      });
      expect(viewport.scrollTop).toBe(250);
      expect(jumpButton()).toBeNull();
    });

    it('is a named button, whose name translates', () => {
      const { container } = render(
        <Thread
          items={messages(10)}
          labels={{ jumpToLatest: 'Zum Neuesten' }}
        />
      );
      readerScroll(viewportOf(container), 0);
      const button = screen.getByRole('button', { name: 'Zum Neuesten' });
      expect(button).toHaveAttribute('type', 'button');
      expect(button).toHaveClass('is-rounded', 'chat-thread-jump');
      expect(button.querySelector('svg')).toHaveAttribute(
        'aria-hidden',
        'true'
      );
    });

    it('hands focus to the thread when it goes with focus on it', () => {
      const { container } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      readerScroll(viewport, 0);
      const button = jumpButton()!;
      act(() => button.focus());
      expect(button).toHaveFocus();
      fireEvent.click(button);
      expect(jumpButton()).toBeNull();
      expect(viewport).toHaveFocus();
    });

    it('hands focus to the thread when it goes because the thread stopped overflowing', () => {
      const { container, rerender } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      readerScroll(viewport, 0);
      act(() => jumpButton()!.focus());
      rerender(<Thread items={messages(2)} />);
      // ScrollArea's observer, made first, measures first: the thread is no
      // longer a region, or a tab stop, when the jump button goes.
      const [scrollArea, thread] = MockResizeObserver.instances;
      act(() => scrollArea['callback']([], scrollArea as never));
      expect(viewport).not.toHaveAttribute('tabindex');
      act(() => thread['callback']([], thread as never));
      expect(jumpButton()).toBeNull();
      expect(viewport).toHaveFocus();
      // Focused, it stays a region until focus leaves, as ScrollArea keeps one.
      expect(viewport).toHaveAttribute('role', 'region');
    });

    it('leaves focus alone when it goes without it', () => {
      const { container } = render(
        <>
          <Thread items={messages(10)} />
          <button type="button">Elsewhere</button>
        </>
      );
      const viewport = viewportOf(container);
      readerScroll(viewport, 0);
      const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
      act(() => elsewhere.focus());
      readerScroll(viewport, 200);
      expect(jumpButton()).toBeNull();
      expect(elsewhere).toHaveFocus();
    });

    it('stops a jump when the reader scrolls up during it', () => {
      const { container, rerender } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      readerScroll(viewport, 100);
      scrollTo.mockImplementationOnce(() => {});
      fireEvent.click(jumpButton()!);
      readerScroll(viewport, 60);
      rerender(<Thread items={messages(11)} />);
      resize();
      expect(viewport.scrollTop).toBe(60);
    });
  });

  describe('keeping the question in view', () => {
    // A history that fills the thread, then a question and its reply, which
    // grows as it streams.
    const history = messages(6);
    const turn = (replyHeight: number, questionHeight = 60): Message[] => [
      ...history,
      { id: 'question', height: questionHeight },
      { id: 'reply', height: replyHeight },
    ];
    // The question's top: the history's height.
    const QUESTION_TOP = 300;

    it('follows a reply until the question would leave the top, then stops', () => {
      const { container, rerender } = render(<Thread items={history} />);
      const viewport = viewportOf(container);
      expect(viewport.scrollTop).toBe(0);
      rerender(<Thread items={turn(20)} isStreaming />);
      expect(viewport.scrollTop).toBe(80);
      rerender(<Thread items={turn(200)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(260);
      expect(jumpButton()).toBeNull();
      // Past the thread's height, the reply would push the question out.
      rerender(<Thread items={turn(400)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(QUESTION_TOP);
      expect(jumpButton()).toBeInTheDocument();
      rerender(<Thread items={turn(600)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(QUESTION_TOP);
      // The reply ends, and the reader is left reading it.
      rerender(<Thread items={turn(640)} />);
      resize();
      expect(viewport.scrollTop).toBe(QUESTION_TOP);
    });

    it('stops the scroll padding below the top', () => {
      const { container, rerender } = render(<Thread items={history} />);
      const viewport = viewportOf(container);
      const computed = window.getComputedStyle;
      vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) =>
        el === viewport
          ? ({ scrollPaddingTop: '12px' } as CSSStyleDeclaration)
          : computed(el, pseudo)
      );
      rerender(<Thread items={turn(600)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(QUESTION_TOP - 12);
    });

    it('reads a percentage scroll padding against the thread, and a mixed calc() as none', () => {
      const { container, rerender } = render(<Thread items={history} />);
      const viewport = viewportOf(container);
      const computed = window.getComputedStyle;
      let padding = '10%';
      vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) =>
        el === viewport
          ? ({ scrollPaddingTop: padding } as CSSStyleDeclaration)
          : computed(el, pseudo)
      );
      rerender(<Thread items={turn(600)} isStreaming />);
      resize();
      // 10% of the thread's 300px.
      expect(viewport.scrollTop).toBe(QUESTION_TOP - 30);
      rerender(<Thread items={history} />);
      setTop(viewport, 0);
      padding = 'calc(10% + 4px)';
      rerender(
        <Thread
          items={[
            ...history,
            { id: 'q2', height: 60 },
            { id: 'r2', height: 600 },
          ]}
          isStreaming
        />
      );
      resize();
      expect(viewport.scrollTop).toBe(QUESTION_TOP);
    });

    it('follows to the end once the reader scrolls past the question to the bottom', () => {
      const { container, rerender } = render(<Thread items={history} />);
      const viewport = viewportOf(container);
      rerender(<Thread items={turn(600)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(QUESTION_TOP);
      readerScroll(viewport, bottomOf(viewport));
      rerender(<Thread items={turn(700)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
    });

    it('follows to the end when a reader who scrolled up early comes back past the question', () => {
      const { container, rerender } = render(<Thread items={history} />);
      const viewport = viewportOf(container);
      rerender(<Thread items={turn(20)} isStreaming />);
      readerScroll(viewport, 40);
      rerender(<Thread items={turn(600)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(40);
      readerScroll(viewport, bottomOf(viewport));
      rerender(<Thread items={turn(700)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
    });

    it('still stops at the question for a reader back at the bottom before it', () => {
      const { container, rerender } = render(<Thread items={history} />);
      const viewport = viewportOf(container);
      rerender(<Thread items={turn(20)} isStreaming />);
      readerScroll(viewport, 40);
      readerScroll(viewport, bottomOf(viewport));
      rerender(<Thread items={turn(600)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(QUESTION_TOP);
    });

    it('follows to the end after the jump button', () => {
      const { container, rerender } = render(<Thread items={history} />);
      const viewport = viewportOf(container);
      rerender(<Thread items={turn(600)} isStreaming />);
      resize();
      fireEvent.click(jumpButton()!);
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
      rerender(<Thread items={turn(700)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
    });

    it('holds the next reply at its question again', () => {
      const { container, rerender } = render(<Thread items={history} />);
      const viewport = viewportOf(container);
      rerender(<Thread items={turn(600)} isStreaming />);
      resize();
      fireEvent.click(jumpButton()!);
      rerender(<Thread items={turn(600)} />);
      const next = [
        ...turn(600),
        { id: 'question 2', height: 40 },
        { id: 'reply 2', height: 10 },
      ];
      rerender(<Thread items={next} isStreaming />);
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
      next[next.length - 1] = { id: 'reply 2', height: 500 };
      rerender(<Thread items={[...next]} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(QUESTION_TOP + 660);
    });

    it('follows to the bottom with keepQuestionInView off', () => {
      const { container, rerender } = render(
        <Thread items={history} keepQuestionInView={false} />
      );
      const viewport = viewportOf(container);
      rerender(
        <Thread items={turn(600)} isStreaming keepQuestionInView={false} />
      );
      resize();
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
    });

    it('takes the thread to the bottom when a reply starts, wherever the reader was', () => {
      const { container, rerender } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      readerScroll(viewport, 20);
      rerender(
        <Thread
          items={[...messages(10), { id: 'question' }, { id: 'reply' }]}
          isStreaming
        />
      );
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
    });

    it('holds the reply instead when the question came before isStreaming', () => {
      const { container, rerender } = render(<Thread items={history} />);
      const viewport = viewportOf(container);
      const asked = [...history, { id: 'question', height: 60 }];
      rerender(<Thread items={asked} />);
      rerender(<Thread items={asked} isStreaming />);
      rerender(
        <Thread items={[...asked, { id: 'reply', height: 600 }]} isStreaming />
      );
      resize();
      expect(viewport.scrollTop).toBe(QUESTION_TOP + 60);
    });

    it('stays at the question when a reply goes on after an approval', () => {
      const { container, rerender } = render(<Thread items={history} />);
      const viewport = viewportOf(container);
      rerender(<Thread items={turn(600)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(QUESTION_TOP);
      // A tool call waits for the user: no reply is on its way.
      rerender(<Thread items={turn(640)} />);
      resize();
      // Approved, the same reply goes on, with no new message.
      rerender(<Thread items={turn(640)} isStreaming />);
      rerender(<Thread items={turn(900)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(QUESTION_TOP);
    });

    it('follows a reply that goes on after an approval from the bottom', () => {
      const { container, rerender } = render(<Thread items={history} />);
      const viewport = viewportOf(container);
      rerender(<Thread items={turn(600)} isStreaming />);
      resize();
      rerender(<Thread items={turn(640)} />);
      // The reader scrolls down to the approval, at the bottom.
      readerScroll(viewport, bottomOf(viewport));
      rerender(<Thread items={turn(640)} isStreaming />);
      rerender(<Thread items={turn(900)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
    });

    it('follows a question that arrives after its reply started, as after an upload', () => {
      const { container, rerender } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      readerScroll(viewport, 20);
      // Sent with a file: the reply is on its way before the question shows.
      rerender(<Thread items={messages(10)} isStreaming />);
      expect(viewport.scrollTop).toBe(20);
      const asked = [
        ...messages(10),
        { id: 'question', height: 60 },
        { id: 'reply', height: 20 },
      ];
      rerender(<Thread items={asked} isStreaming />);
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
      asked[asked.length - 1] = { id: 'reply', height: 600 };
      rerender(<Thread items={[...asked]} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(500);
    });

    it('takes a reply that shows after its question as the reply, not a new question', () => {
      const { container, rerender } = render(<Thread items={history} />);
      const viewport = viewportOf(container);
      const asked = [...history, { id: 'question', height: 60 }];
      rerender(<Thread items={asked} isStreaming />);
      expect(viewport.scrollTop).toBe(60);
      readerScroll(viewport, 10);
      rerender(
        <Thread items={[...asked, { id: 'reply', height: 600 }]} isStreaming />
      );
      resize();
      expect(viewport.scrollTop).toBe(10);
    });

    it('leaves a reader scrolled away where they are when a reply shows after its question', () => {
      const { container, rerender } = render(<Thread items={messages(10)} />);
      const viewport = viewportOf(container);
      readerScroll(viewport, 20);
      // The app shows the question before the reply is on its way.
      const asked = [...messages(10), { id: 'question', height: 60 }];
      rerender(<Thread items={asked} />);
      rerender(<Thread items={asked} isStreaming />);
      rerender(
        <Thread items={[...asked, { id: 'reply', height: 600 }]} isStreaming />
      );
      resize();
      expect(viewport.scrollTop).toBe(20);
    });

    it('follows a question sent while another reply streams', () => {
      const { container, rerender } = render(<Thread items={history} />);
      const viewport = viewportOf(container);
      rerender(<Thread items={turn(600)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(QUESTION_TOP);
      // useChat settles that reply and sends the next with no idle render.
      const next = [
        ...turn(600),
        { id: 'question 2', height: 40 },
        { id: 'reply 2', height: 10 },
      ];
      rerender(<Thread items={next} isStreaming />);
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
      next[next.length - 1] = { id: 'reply 2', height: 500 };
      rerender(<Thread items={[...next]} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(QUESTION_TOP + 660);
    });

    it('keeps following when the question is remounted under a new key mid-reply', () => {
      const { container, rerender } = render(<Thread items={history} />);
      const viewport = viewportOf(container);
      rerender(<Thread items={turn(20)} isStreaming />);
      expect(viewport.scrollTop).toBe(80);
      // The question's element is replaced, as when its id changes.
      const rekeyed = (reply: number) => [
        ...history,
        { id: 'question-from-server', height: 60 },
        { id: 'reply', height: reply },
      ];
      rerender(<Thread items={rekeyed(20)} isStreaming />);
      rerender(<Thread items={rekeyed(200)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
    });

    it('leaves a reader where they are when history loads above a streaming reply', () => {
      const first = [...messages(10), { id: 'q1' }, { id: 'r1' }];
      const { container, rerender } = render(
        <Thread items={messages(10)} keepQuestionInView={false} />
      );
      const viewport = viewportOf(container);
      rerender(<Thread items={first} keepQuestionInView={false} isStreaming />);
      readerScroll(viewport, 0);
      // Older history, loaded at the top while the reply streams.
      rerender(
        <Thread
          items={[...messages(2, 'older'), ...first]}
          keepQuestionInView={false}
          isStreaming
        />
      );
      resize();
      expect(viewport.scrollTop).toBe(0);
    });

    it('never scrolls up to a question taller than the thread', () => {
      const { container, rerender } = render(<Thread items={history} />);
      const viewport = viewportOf(container);
      rerender(<Thread items={turn(20, 500)} isStreaming />);
      expect(viewport.scrollTop).toBe(QUESTION_TOP);
      // It stopped at the question, so it stays wherever the reader goes.
      readerScroll(viewport, QUESTION_TOP + 100);
      rerender(<Thread items={turn(200, 500)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(QUESTION_TOP + 100);
    });

    it('follows a reply that was streaming when it mounted to the bottom', () => {
      const { container, rerender } = render(
        <Thread items={turn(100)} isStreaming />
      );
      const viewport = viewportOf(container);
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
      rerender(<Thread items={turn(600)} isStreaming />);
      resize();
      expect(viewport.scrollTop).toBe(bottomOf(viewport));
    });
  });

  describe('announcements', () => {
    const status = () => screen.getByRole('status');
    // Past the status region's wait before it writes.
    const wait = () => act(() => vi.advanceTimersByTime(150));

    it('announces once when a reply starts and once when it ends', () => {
      vi.useFakeTimers();
      const { rerender } = render(<Thread items={messages(2)} />);
      wait();
      expect(status()).toHaveTextContent('');
      rerender(<Thread items={messages(3)} isStreaming />);
      wait();
      expect(status()).toHaveTextContent('Reply started');
      // Each change while it streams says nothing more.
      rerender(<Thread items={messages(4)} isStreaming />);
      wait();
      expect(status()).toHaveTextContent(/^Reply started$/);
      rerender(<Thread items={messages(4)} />);
      wait();
      expect(status()).toHaveTextContent('Reply finished');
      expect(status().children).toHaveLength(2);
    });

    it('announces each reply, in the words it is given', () => {
      vi.useFakeTimers();
      const labels = {
        replyStarted: 'Antwort beginnt',
        replyFinished: 'Antwort fertig',
      };
      const { rerender } = render(
        <Thread items={messages(2)} labels={labels} />
      );
      rerender(<Thread items={messages(2)} labels={labels} isStreaming />);
      wait();
      rerender(<Thread items={messages(2)} labels={labels} />);
      act(() => vi.advanceTimersByTime(2000));
      expect(status()).toHaveTextContent('');
      rerender(<Thread items={messages(2)} labels={labels} isStreaming />);
      wait();
      expect(status()).toHaveTextContent('Antwort beginnt');
      rerender(
        <Thread
          items={messages(2)}
          labels={{ ...labels, replyFinished: 'Antwort fehlgeschlagen' }}
        />
      );
      wait();
      expect(status()).toHaveTextContent('Antwort fehlgeschlagen');
    });

    it('says only that a reply ended when it ends before the start is read', () => {
      vi.useFakeTimers();
      const { rerender } = render(<Thread items={messages(2)} />);
      rerender(<Thread items={messages(2)} isStreaming />);
      rerender(<Thread items={messages(2)} />);
      wait();
      expect(status()).toHaveTextContent(/^Reply finished$/);
    });

    it('keeps the end of a reply to announce when the next one starts at once', () => {
      vi.useFakeTimers();
      const { rerender } = render(<Thread items={messages(2)} />);
      rerender(<Thread items={messages(3)} isStreaming />);
      wait();
      act(() => vi.advanceTimersByTime(2000));
      rerender(<Thread items={messages(3)} />);
      rerender(<Thread items={messages(4)} isStreaming />);
      wait();
      expect(status()).toHaveTextContent('Reply finished');
      expect(status()).toHaveTextContent('Reply started');
    });

    it('announces the end and the start when a question replaces a reply still streaming', () => {
      vi.useFakeTimers();
      const first = [...messages(2), { id: 'q1' }, { id: 'r1' }];
      const { rerender } = render(<Thread items={messages(2)} />);
      rerender(<Thread items={first} isStreaming />);
      wait();
      act(() => vi.advanceTimersByTime(2000));
      expect(status()).toHaveTextContent('');
      rerender(
        <Thread items={[...first, { id: 'q2' }, { id: 'r2' }]} isStreaming />
      );
      wait();
      expect(status()).toHaveTextContent('Reply finished');
      expect(status()).toHaveTextContent('Reply started');
    });

    it('takes messages loaded above a streaming reply as no new reply to announce', () => {
      vi.useFakeTimers();
      const first = [...messages(2), { id: 'q1' }, { id: 'r1' }];
      const { rerender } = render(<Thread items={messages(2)} />);
      rerender(<Thread items={first} isStreaming />);
      wait();
      expect(status()).toHaveTextContent('Reply started');
      act(() => vi.advanceTimersByTime(2000));
      expect(status()).toHaveTextContent('');
      // Older history, loaded at the top while the reply streams.
      rerender(
        <Thread items={[...messages(2, 'older'), ...first]} isStreaming />
      );
      wait();
      expect(status()).toHaveTextContent('');
    });

    it('announces the end and the start when a question replaces a reply that was streaming as it mounted', () => {
      vi.useFakeTimers();
      const first = [...messages(2), { id: 'q1' }, { id: 'r1', busy: true }];
      const { rerender } = render(<Thread items={first} isStreaming />);
      wait();
      act(() => vi.advanceTimersByTime(2000));
      expect(status()).toHaveTextContent('');
      rerender(
        <Thread items={[...first, { id: 'q2' }, { id: 'r2' }]} isStreaming />
      );
      wait();
      expect(status()).toHaveTextContent('Reply finished');
      expect(status()).toHaveTextContent('Reply started');
    });

    it('keeps the count for a question that shows after a reply began as the thread mounted, as during an upload', () => {
      vi.useFakeTimers();
      // Mounted while a file uploads: nothing shown is busy yet.
      const { rerender } = render(<Thread items={messages(2)} isStreaming />);
      wait();
      act(() => vi.advanceTimersByTime(2000));
      rerender(
        <Thread
          items={[...messages(2), { id: 'q1' }, { id: 'r1', busy: true }]}
          isStreaming
        />
      );
      wait();
      expect(status()).toHaveTextContent('');
    });

    it('keeps the count for a question that shows after its reply began, as after an upload', () => {
      vi.useFakeTimers();
      const { rerender } = render(<Thread items={messages(2)} />);
      rerender(<Thread items={messages(2)} isStreaming />);
      wait();
      act(() => vi.advanceTimersByTime(2000));
      rerender(
        <Thread
          items={[...messages(2), { id: 'q1' }, { id: 'r1' }]}
          isStreaming
        />
      );
      wait();
      expect(status()).toHaveTextContent('');
    });

    it('announces a reply that was streaming when it mounted', () => {
      vi.useFakeTimers();
      render(<Thread items={messages(2)} isStreaming />);
      wait();
      expect(status()).toHaveTextContent('Reply started');
    });
  });

  describe('hydrating', () => {
    it('hydrates the server markup without a mismatch, then starts at the bottom', async () => {
      const items = messages(10);
      const container = document.createElement('div');
      container.innerHTML = renderToString(<Thread items={items} />);
      document.body.appendChild(container);
      expect(container.querySelector('[role="log"]')).not.toBeNull();
      expect(container.querySelector('button')).toBeNull();
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      let unmountRoot = () => {};
      try {
        await act(async () => {
          const root = hydrateRoot(container, <Thread items={items} />);
          unmountRoot = () => root.unmount();
        });
        expect(errorSpy).not.toHaveBeenCalled();
        const viewport = viewportOf(container);
        expect(viewport.scrollTop).toBe(bottomOf(viewport));
      } finally {
        await act(async () => unmountRoot());
        document.body.removeChild(container);
      }
    });
  });
});

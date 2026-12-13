import type { MockInstance } from 'vitest';
import { useState, type SyntheticEvent } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { Collapse } from '../Collapse';

describe('Collapse', () => {
  describe('rendering', () => {
    it('renders the collapse container', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>}>Content</Collapse>
      );
      expect(container.querySelector('.collapse')).toBeInTheDocument();
    });

    it('renders the trigger', () => {
      render(<Collapse trigger={<button>Toggle</button>}>Content</Collapse>);
      expect(screen.getByText('Toggle')).toBeInTheDocument();
    });

    it('renders the trigger wrapper with role="button"', () => {
      const { container } = render(
        <Collapse trigger={<span>Toggle</span>}>Content</Collapse>
      );
      expect(container.querySelector('.collapse-trigger')).toHaveAttribute(
        'role',
        'button'
      );
    });

    it('renders children in content area', () => {
      render(
        <Collapse trigger={<button>Toggle</button>} defaultOpen>
          <p>Content text</p>
        </Collapse>
      );
      expect(screen.getByText('Content text')).toBeInTheDocument();
    });

    it('renders collapse-content wrapper', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>}>Content</Collapse>
      );
      expect(container.querySelector('.collapse-content')).toBeInTheDocument();
    });
  });

  describe('uncontrolled mode', () => {
    it('starts closed by default', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>}>Content</Collapse>
      );
      expect(container.querySelector('.collapse')).not.toHaveClass('is-active');
    });

    it('starts open when defaultOpen is true', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} defaultOpen>
          Content
        </Collapse>
      );
      expect(container.querySelector('.collapse')).toHaveClass('is-active');
    });

    it('toggles open state on trigger click', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>}>Content</Collapse>
      );

      const trigger = container.querySelector('.collapse-trigger')!;

      expect(container.querySelector('.collapse')).not.toHaveClass('is-active');
      fireEvent.click(trigger);
      expect(container.querySelector('.collapse')).toHaveClass('is-active');
      fireEvent.click(trigger);
      expect(container.querySelector('.collapse')).not.toHaveClass('is-active');
    });
  });

  describe('controlled mode', () => {
    it('respects open prop', () => {
      const { container, rerender } = render(
        <Collapse trigger={<button>Toggle</button>} open={false}>
          Content
        </Collapse>
      );

      expect(container.querySelector('.collapse')).not.toHaveClass('is-active');

      rerender(
        <Collapse trigger={<button>Toggle</button>} open={true}>
          Content
        </Collapse>
      );

      expect(container.querySelector('.collapse')).toHaveClass('is-active');
    });

    it('does not toggle internally when controlled', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} open={false}>
          Content
        </Collapse>
      );

      const trigger = container.querySelector('.collapse-trigger')!;
      fireEvent.click(trigger);

      // Should still be closed because it's controlled
      expect(container.querySelector('.collapse')).not.toHaveClass('is-active');
    });

    it('follows open while it is given, and its own state, as it last held it, once it goes', () => {
      const onOpenChange = vi.fn();
      const ui = (open?: boolean) => (
        <Collapse
          trigger={<span>Toggle</span>}
          open={open}
          onOpenChange={onOpenChange}
        >
          Content
        </Collapse>
      );
      const { container, rerender } = render(ui());
      const collapse = () => container.querySelector('.collapse');
      const trigger = container.querySelector('.collapse-trigger')!;
      fireEvent.click(trigger);
      expect(collapse()).toHaveClass('is-active');

      rerender(ui(false));
      expect(collapse()).not.toHaveClass('is-active');
      // Held by the caller, so a press only reports.
      fireEvent.click(trigger);
      expect(onOpenChange).toHaveBeenLastCalledWith(true);
      expect(collapse()).not.toHaveClass('is-active');

      rerender(ui());
      expect(collapse()).toHaveClass('is-active');
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });
  });

  describe('callbacks', () => {
    it('calls onOpen when opening', () => {
      const handleOpen = vi.fn();
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} onOpen={handleOpen}>
          Content
        </Collapse>
      );

      const trigger = container.querySelector('.collapse-trigger')!;
      fireEvent.click(trigger);

      expect(handleOpen).toHaveBeenCalledTimes(1);
    });

    it('calls onClose when closing', () => {
      const handleClose = vi.fn();
      const { container } = render(
        <Collapse
          trigger={<button>Toggle</button>}
          defaultOpen
          onClose={handleClose}
        >
          Content
        </Collapse>
      );

      const trigger = container.querySelector('.collapse-trigger')!;
      fireEvent.click(trigger);

      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it('calls onOpenChange with the next state before onOpen and onClose when uncontrolled', () => {
      const calls: string[] = [];
      const { container } = render(
        <Collapse
          trigger={<span>Toggle</span>}
          onOpenChange={open => calls.push(`toggle:${open}`)}
          onOpen={() => calls.push('open')}
          onClose={() => calls.push('close')}
        >
          Content
        </Collapse>
      );

      const trigger = container.querySelector('.collapse-trigger')!;
      fireEvent.click(trigger);
      fireEvent.click(trigger);

      expect(calls).toEqual(['toggle:true', 'open', 'toggle:false', 'close']);
    });

    it('reports a controlled trigger through onOpenChange and leaves the state to the caller', () => {
      const handleToggle = vi.fn();
      const handleOpen = vi.fn();
      const handleClose = vi.fn();
      const { container, rerender } = render(
        <Collapse
          trigger={<span>Toggle</span>}
          open={false}
          onOpenChange={handleToggle}
          onOpen={handleOpen}
          onClose={handleClose}
        >
          Content
        </Collapse>
      );

      const trigger = container.querySelector('.collapse-trigger')!;
      fireEvent.click(trigger);
      expect(handleToggle).toHaveBeenLastCalledWith(true);
      expect(container.querySelector('.collapse')).not.toHaveClass('is-active');

      rerender(
        <Collapse
          trigger={<span>Toggle</span>}
          open
          onOpenChange={handleToggle}
          onOpen={handleOpen}
          onClose={handleClose}
        >
          Content
        </Collapse>
      );
      fireEvent.keyDown(trigger, { key: 'Enter' });
      expect(handleToggle).toHaveBeenLastCalledWith(false);
      fireEvent.keyDown(trigger, { key: ' ' });
      expect(handleToggle).toHaveBeenCalledTimes(3);

      // onOpen/onClose keep their meaning: the Collapse's own state changed.
      expect(handleOpen).not.toHaveBeenCalled();
      expect(handleClose).not.toHaveBeenCalled();
    });

    it('lets onOpenChange drive a controlled Collapse from its own trigger', () => {
      function Harness() {
        const [open, setOpen] = useState(false);
        return (
          <Collapse
            open={open}
            onOpenChange={setOpen}
            trigger={<span>Toggle</span>}
          >
            Content
          </Collapse>
        );
      }
      const { container } = render(<Harness />);

      const trigger = container.querySelector('.collapse-trigger')!;
      fireEvent.click(trigger);
      expect(container.querySelector('.collapse')).toHaveClass('is-active');
      fireEvent.click(trigger);
      expect(container.querySelector('.collapse')).not.toHaveClass('is-active');
    });

    it('still accepts the inherited DOM onToggle, which the trigger does not call', () => {
      // Typed as the DOM event handler it has always been, so existing code
      // passing one keeps compiling; onOpenChange is the trigger's report.
      const domToggle = vi.fn(
        (event: SyntheticEvent<HTMLDivElement>) => event.type
      );
      const onOpenChange = vi.fn();
      const { container } = render(
        <Collapse
          trigger={<span>Toggle</span>}
          onToggle={domToggle}
          onOpenChange={onOpenChange}
        >
          Content
        </Collapse>
      );

      fireEvent.click(container.querySelector('.collapse-trigger')!);
      expect(onOpenChange).toHaveBeenCalledWith(true);
      expect(domToggle).not.toHaveBeenCalled();
    });

    it('does not call callbacks when controlled', () => {
      const handleOpen = vi.fn();
      const handleClose = vi.fn();
      const { container } = render(
        <Collapse
          trigger={<button>Toggle</button>}
          open={false}
          onOpen={handleOpen}
          onClose={handleClose}
        >
          Content
        </Collapse>
      );

      const trigger = container.querySelector('.collapse-trigger')!;
      fireEvent.click(trigger);

      expect(handleOpen).not.toHaveBeenCalled();
      expect(handleClose).not.toHaveBeenCalled();
    });
  });

  describe('keyboard interaction', () => {
    it('toggles on Enter key', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>}>Content</Collapse>
      );

      const trigger = container.querySelector('.collapse-trigger')!;

      expect(container.querySelector('.collapse')).not.toHaveClass('is-active');
      fireEvent.keyDown(trigger, { key: 'Enter' });
      expect(container.querySelector('.collapse')).toHaveClass('is-active');
    });

    it('toggles on Space key', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>}>Content</Collapse>
      );

      const trigger = container.querySelector('.collapse-trigger')!;

      expect(container.querySelector('.collapse')).not.toHaveClass('is-active');
      fireEvent.keyDown(trigger, { key: ' ' });
      expect(container.querySelector('.collapse')).toHaveClass('is-active');
    });

    it('does not toggle on other keys', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>}>Content</Collapse>
      );

      const trigger = container.querySelector('.collapse-trigger')!;

      expect(container.querySelector('.collapse')).not.toHaveClass('is-active');
      fireEvent.keyDown(trigger, { key: 'Tab' });
      expect(container.querySelector('.collapse')).not.toHaveClass('is-active');
    });
  });

  describe('accessibility', () => {
    it('trigger has tabIndex="0"', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>}>Content</Collapse>
      );
      expect(container.querySelector('.collapse-trigger')).toHaveAttribute(
        'tabIndex',
        '0'
      );
    });

    it('trigger has aria-expanded="false" when closed', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>}>Content</Collapse>
      );
      expect(container.querySelector('.collapse-trigger')).toHaveAttribute(
        'aria-expanded',
        'false'
      );
    });

    it('trigger has aria-expanded="true" when open', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} defaultOpen>
          Content
        </Collapse>
      );
      expect(container.querySelector('.collapse-trigger')).toHaveAttribute(
        'aria-expanded',
        'true'
      );
    });

    it('trigger has aria-controls pointing to content', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} ariaId="my-collapse">
          Content
        </Collapse>
      );
      expect(container.querySelector('.collapse-trigger')).toHaveAttribute(
        'aria-controls',
        'my-collapse'
      );
      expect(container.querySelector('.collapse-content')).toHaveAttribute(
        'id',
        'my-collapse'
      );
    });

    it('content has aria-hidden="true" when closed', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>}>Content</Collapse>
      );
      expect(container.querySelector('.collapse-content')).toHaveAttribute(
        'aria-hidden',
        'true'
      );
    });

    it('content has aria-hidden="false" when open', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} defaultOpen>
          Content
        </Collapse>
      );
      expect(container.querySelector('.collapse-content')).toHaveAttribute(
        'aria-hidden',
        'false'
      );
    });
  });

  describe('closed panels leave the tab order', () => {
    // jsdom implements neither `inert` nor a tab order, so this applies the
    // browser's rule itself: a focusable element inside an inert subtree
    // cannot take focus. The attribute it reads is the one React rendered.
    const tabbable = (root: HTMLElement) =>
      Array.from(
        root.querySelectorAll<HTMLElement>(
          'a[href], button, input, select, textarea, [tabindex]'
        )
      )
        .filter(el => el.tabIndex >= 0 && !el.closest('[inert]'))
        .map(el => el.textContent || el.getAttribute('aria-label'));

    const panel = (
      <>
        <a href="#docs">Docs link</a>
        <input aria-label="Email field" />
      </>
    );

    it.each(['fade', 'slide', false] as const)(
      'with animation=%s, takes a closed panel out and puts it back on open',
      animation => {
        const errorSpy = vi
          .spyOn(console, 'error')
          .mockImplementation(() => {});
        const { container } = render(
          <Collapse trigger={<span>Toggle</span>} animation={animation}>
            {panel}
          </Collapse>
        );
        const content = container.querySelector('.collapse-content')!;
        const trigger =
          container.querySelector<HTMLElement>('.collapse-trigger')!;

        // Closed: inert, hidden from assistive tech, only the trigger tabs.
        expect(content).toHaveAttribute('inert');
        expect(content).toHaveAttribute('aria-hidden', 'true');
        expect(tabbable(container)).toEqual(['Toggle']);

        act(() => {
          fireEvent.click(trigger);
        });
        expect(content).not.toHaveAttribute('inert');
        expect(content).toHaveAttribute('aria-hidden', 'false');
        expect(tabbable(container)).toEqual([
          'Toggle',
          'Docs link',
          'Email field',
        ]);

        act(() => {
          fireEvent.click(trigger);
        });
        expect(content).toHaveAttribute('inert');
        expect(tabbable(container)).toEqual(['Toggle']);

        // Spelled for the React in use: neither major warns about it.
        expect(errorSpy).not.toHaveBeenCalled();
        errorSpy.mockRestore();
      }
    );

    it('renders a closed panel inert on the server, and an open one not', () => {
      const closed = renderToStaticMarkup(
        <Collapse trigger={<span>Toggle</span>}>{panel}</Collapse>
      );
      const open = renderToStaticMarkup(
        <Collapse trigger={<span>Toggle</span>} defaultOpen>
          {panel}
        </Collapse>
      );
      expect(closed).toMatch(/class="collapse-content"[^>]*inert=""/);
      expect(open).not.toContain('inert');
    });
  });

  describe('animation', () => {
    it('defaults to fade animation', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>}>Content</Collapse>
      );

      const wrapper =
        container.querySelector('.collapse-content')?.parentElement;
      expect(wrapper?.style.transition).toContain('opacity');
    });

    it('uses height transition for slide animation', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} animation="slide">
          Content
        </Collapse>
      );

      const wrapper =
        container.querySelector('.collapse-content')?.parentElement;
      expect(wrapper?.style.transition).toContain('height');
    });

    it('has no animation when animation={false}', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} animation={false}>
          Content
        </Collapse>
      );

      const wrapper =
        container.querySelector('.collapse-content')?.parentElement;
      expect(wrapper?.style.display).toBe('none');
    });

    it('shows content instantly when animation={false} and open', () => {
      const { container } = render(
        <Collapse
          trigger={<button>Toggle</button>}
          animation={false}
          defaultOpen
        >
          Content
        </Collapse>
      );

      const wrapper =
        container.querySelector('.collapse-content')?.parentElement;
      expect(wrapper?.style.display).toBe('block');
    });

    it('uses opacity for fade animation when open', () => {
      const { container } = render(
        <Collapse
          trigger={<button>Toggle</button>}
          animation="fade"
          defaultOpen
        >
          Content
        </Collapse>
      );

      const wrapper =
        container.querySelector('.collapse-content')?.parentElement;
      expect(wrapper?.style.opacity).toBe('1');
    });

    it('uses opacity 0 for fade animation when closed', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} animation="fade">
          Content
        </Collapse>
      );

      const wrapper =
        container.querySelector('.collapse-content')?.parentElement;
      expect(wrapper?.style.opacity).toBe('0');
    });

    describe('when the system asks for reduced motion', () => {
      const original = window.matchMedia;
      beforeEach(() => {
        window.matchMedia = vi.fn().mockReturnValue({
          matches: true,
          media: '(prefers-reduced-motion: reduce)',
          addEventListener: () => {},
          removeEventListener: () => {},
        });
      });
      afterEach(() => {
        window.matchMedia = original;
      });

      it.each([
        ['fade', 'opacity', '0', '1'],
        ['slide', 'height', '0px', 'auto'],
      ] as const)(
        'keeps the %s layout and drops its transition, open and closed',
        (animation, property, closed, open) => {
          const { container } = render(
            <Collapse trigger={<span>Toggle</span>} animation={animation}>
              Content
            </Collapse>
          );
          const wrapper =
            container.querySelector('.collapse-content')!.parentElement!;
          const trigger = screen.getByRole('button');
          // Closed, squeezed to nothing as without reduced motion.
          expect(wrapper.style.transition).toBe('none');
          expect(wrapper.style.overflow).toBe('hidden');
          expect(wrapper.style[property]).toBe(closed);

          // Open at once: a slide panel's full height with no wait.
          fireEvent.click(trigger);
          expect(trigger).toHaveAttribute('aria-expanded', 'true');
          expect(wrapper.style.transition).toBe('none');
          expect(wrapper.style[property]).toBe(open);

          fireEvent.click(trigger);
          expect(trigger).toHaveAttribute('aria-expanded', 'false');
          expect(wrapper.style.transition).toBe('none');
          expect(wrapper.style[property]).toBe(closed);
        }
      );

      it('leaves a slide panel closed when motion is allowed again', () => {
        // Off at first, then on and off again through the hook's listener
        let reduce = false;
        let listener: ((event: { matches: boolean }) => void) | undefined;
        window.matchMedia = vi.fn().mockImplementation(() => ({
          get matches() {
            return reduce;
          },
          media: '(prefers-reduced-motion: reduce)',
          addEventListener: (
            _type: string,
            fn: (event: { matches: boolean }) => void
          ) => {
            listener = fn;
          },
          removeEventListener: () => {},
        }));
        const flip = (on: boolean) => {
          reduce = on;
          act(() => listener!({ matches: on }));
        };
        const scrollHeight = vi
          .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
          .mockReturnValue(120);
        vi.useFakeTimers();
        try {
          const { container } = render(
            <Collapse trigger={<span>Toggle</span>} animation="slide">
              Content
            </Collapse>
          );
          const wrapper =
            container.querySelector('.collapse-content')!.parentElement!;
          const trigger = screen.getByRole('button');

          // Opened with motion, and settled at its natural height
          fireEvent.click(trigger);
          act(() => {
            vi.advanceTimersByTime(300);
          });
          expect(wrapper.style.height).toBe('auto');

          // Closed under reduced motion, then motion allowed again
          flip(true);
          fireEvent.click(trigger);
          expect(wrapper.style.height).toBe('0px');
          flip(false);
          expect(trigger).toHaveAttribute('aria-expanded', 'false');
          expect(wrapper.style.height).toBe('0px');
        } finally {
          vi.useRealTimers();
          scrollHeight.mockRestore();
        }
      });
    });
  });

  describe('position', () => {
    it('renders trigger before content by default', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>}>
          <p>Content</p>
        </Collapse>
      );

      const collapse = container.querySelector('.collapse')!;
      const children = Array.from(collapse.children);
      expect(children[0]).toHaveClass('collapse-trigger');
    });

    it('renders trigger before content with position="top"', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} position="top">
          <p>Content</p>
        </Collapse>
      );

      const collapse = container.querySelector('.collapse')!;
      const children = Array.from(collapse.children);
      expect(children[0]).toHaveClass('collapse-trigger');
    });

    it('renders trigger after content with position="bottom"', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} position="bottom">
          <p>Content</p>
        </Collapse>
      );

      const collapse = container.querySelector('.collapse')!;
      const children = Array.from(collapse.children);
      // First child should be the content wrapper, second should be trigger
      expect(children[children.length - 1]).toHaveClass('collapse-trigger');
    });
  });

  describe('className handling', () => {
    it('applies custom className', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} className="custom-class">
          Content
        </Collapse>
      );
      expect(container.querySelector('.collapse')).toHaveClass('custom-class');
    });

    it('applies triggerClassName', () => {
      const { container } = render(
        <Collapse
          trigger={<button>Toggle</button>}
          triggerClassName="custom-trigger"
        >
          Content
        </Collapse>
      );
      expect(container.querySelector('.collapse-trigger')).toHaveClass(
        'custom-trigger'
      );
    });

    it('applies contentClassName', () => {
      const { container } = render(
        <Collapse
          trigger={<button>Toggle</button>}
          contentClassName="custom-content"
        >
          Content
        </Collapse>
      );
      expect(container.querySelector('.collapse-content')).toHaveClass(
        'custom-content'
      );
    });

    it('applies is-active class to collapse when open', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} defaultOpen>
          Content
        </Collapse>
      );
      expect(container.querySelector('.collapse')).toHaveClass('is-active');
    });

    it('applies is-active class to content when open', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} defaultOpen>
          Content
        </Collapse>
      );
      expect(container.querySelector('.collapse-content')).toHaveClass(
        'is-active'
      );
    });
  });

  describe('Bulma helper classes', () => {
    it('applies Bulma helper classes from props', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} m="2" p="3">
          Content
        </Collapse>
      );
      const collapse = container.querySelector('.collapse');
      expect(collapse).toHaveClass('m-2', 'p-3');
    });
  });

  describe('HTML attributes', () => {
    it('passes through HTML attributes', () => {
      const { container } = render(
        <Collapse
          trigger={<button>Toggle</button>}
          data-testid="collapse"
          id="my-collapse"
        >
          Content
        </Collapse>
      );
      const collapse = container.querySelector('.collapse');
      expect(collapse).toHaveAttribute('data-testid', 'collapse');
      expect(collapse).toHaveAttribute('id', 'my-collapse');
    });
  });

  describe('slide animation height transitions', () => {
    let rafSpy: MockInstance;
    let scrollHeightSpy: MockInstance | undefined;

    beforeEach(() => {
      vi.useFakeTimers();
      // Run rAF callbacks synchronously so the close transition can be observed
      rafSpy = vi
        .spyOn(window, 'requestAnimationFrame')
        .mockImplementation((cb: FrameRequestCallback) => {
          cb(0);
          return 0 as unknown as number;
        });
      // jsdom returns 0 for scrollHeight; stub it so the open path uses a
      // realistic measured pixel value
      scrollHeightSpy = vi
        .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
        .mockReturnValue(123);
    });

    afterEach(() => {
      rafSpy.mockRestore();
      scrollHeightSpy?.mockRestore();
      act(() => {
        vi.runOnlyPendingTimers();
      });
      vi.useRealTimers();
    });

    it('sets measured height then auto when opening with slide animation', () => {
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} animation="slide">
          Content
        </Collapse>
      );

      const wrapper = container.querySelector('.collapse-content')
        ?.parentElement as HTMLElement;
      // Closed initially: height should be 0
      expect(wrapper.style.height).toBe('0px');

      // Open it via the trigger
      const trigger = container.querySelector('.collapse-trigger')!;
      act(() => {
        fireEvent.click(trigger);
      });

      // After opening, height should be set to the measured scrollHeight (123px)
      expect(wrapper.style.height).toBe('123px');

      // After the 300ms transition timer fires, height should be 'auto'
      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(wrapper.style.height).toBe('auto');
    });

    it('sets measured height then auto on mount when defaultOpen with slide animation', () => {
      const { container } = render(
        <Collapse
          trigger={<button>Toggle</button>}
          animation="slide"
          defaultOpen
        >
          Content
        </Collapse>
      );

      const wrapper = container.querySelector('.collapse-content')
        ?.parentElement as HTMLElement;
      // The opening effect runs on mount and sets height to measured scrollHeight
      expect(wrapper.style.height).toBe('123px');

      // After the 300ms transition timer, height collapses to 'auto'
      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(wrapper.style.height).toBe('auto');
    });

    it('clears the open-transition timer on unmount', () => {
      const clearSpy = vi.spyOn(global, 'clearTimeout');
      const { unmount } = render(
        <Collapse
          trigger={<button>Toggle</button>}
          animation="slide"
          defaultOpen
        >
          Content
        </Collapse>
      );

      unmount();
      expect(clearSpy).toHaveBeenCalled();
      clearSpy.mockRestore();
    });

    it('animates from auto to measured height to 0 when closing slide animation', () => {
      const { container } = render(
        <Collapse
          trigger={<button>Toggle</button>}
          animation="slide"
          defaultOpen
        >
          Content
        </Collapse>
      );

      const wrapper = container.querySelector('.collapse-content')
        ?.parentElement as HTMLElement;

      // Let the open transition settle so internal height becomes 'auto'
      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(wrapper.style.height).toBe('auto');

      // Now close — should hit the auto -> measured -> 0 path
      const trigger = container.querySelector('.collapse-trigger')!;
      act(() => {
        fireEvent.click(trigger);
      });

      // rAF is mocked synchronous, so by the time act() returns, the
      // setHeight(measured) and the rAF setHeight(0) have both flushed.
      // Final committed height should be 0.
      expect(wrapper.style.height).toBe('0px');
      expect(rafSpy).toHaveBeenCalled();
    });

    it('sets height to 0 directly when closing slide animation from non-auto height', () => {
      // Start closed (height = 0), open, then immediately close before the
      // 300ms timer fires so internal height state is still numeric, not 'auto'.
      const { container } = render(
        <Collapse trigger={<button>Toggle</button>} animation="slide">
          Content
        </Collapse>
      );
      const wrapper = container.querySelector('.collapse-content')
        ?.parentElement as HTMLElement;

      const trigger = container.querySelector('.collapse-trigger')!;
      act(() => {
        fireEvent.click(trigger);
      });
      // Height is now the measured pixel value, not 'auto'
      expect(wrapper.style.height).toBe('123px');

      // Close before the auto-transition timer fires
      act(() => {
        fireEvent.click(trigger);
      });
      expect(wrapper.style.height).toBe('0px');
    });

    it('does not run slide-animation effect when animation is not slide', () => {
      const { container } = render(
        <Collapse
          trigger={<button>Toggle</button>}
          animation="fade"
          defaultOpen
        >
          Content
        </Collapse>
      );
      const wrapper = container.querySelector('.collapse-content')
        ?.parentElement as HTMLElement;
      // Fade path uses opacity; height is 'auto' from initial state but the
      // wrapper style for fade uses height: 'auto' when open
      expect(wrapper.style.opacity).toBe('1');
      // rAF should not have been invoked because the slide-effect early-returns
      expect(rafSpy).not.toHaveBeenCalled();
    });
  });

  describe('initial slide height', () => {
    // The effect that measures the panel only runs in the browser, so the
    // server markup is whatever height the state starts from.
    it('renders a controlled open Collapse at full height on the server', () => {
      const html = renderToStaticMarkup(
        <Collapse trigger={<span>Toggle</span>} animation="slide" open>
          Content
        </Collapse>
      );
      expect(html).toContain('height:auto');
      expect(html).not.toContain('height:0px');
    });

    it('renders a controlled closed Collapse at height 0 on the server', () => {
      const html = renderToStaticMarkup(
        <Collapse trigger={<span>Toggle</span>} animation="slide" open={false}>
          Content
        </Collapse>
      );
      expect(html).toContain('height:0px');
    });
  });

  describe('complex content', () => {
    it('renders complex children', () => {
      render(
        <Collapse trigger={<button>Toggle</button>} defaultOpen>
          <div data-testid="child1">First child</div>
          <div data-testid="child2">Second child</div>
        </Collapse>
      );

      expect(screen.getByTestId('child1')).toBeInTheDocument();
      expect(screen.getByTestId('child2')).toBeInTheDocument();
    });

    it('renders complex trigger', () => {
      render(
        <Collapse
          trigger={
            <div>
              <span data-testid="trigger-icon">Icon</span>
              <span data-testid="trigger-text">Title</span>
            </div>
          }
        >
          Content
        </Collapse>
      );

      expect(screen.getByTestId('trigger-icon')).toBeInTheDocument();
      expect(screen.getByTestId('trigger-text')).toBeInTheDocument();
    });
  });
});

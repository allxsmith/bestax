import { act, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { usePrefersReducedMotion } from '../usePrefersReducedMotion';

type Listener = (event: { matches: boolean }) => void;

/** A `matchMedia` answering the reduced-motion query, with its listeners. */
function mockMatchMedia(matches: boolean) {
  const listeners: Listener[] = [];
  const mql = {
    matches,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: vi.fn((_event: string, cb: Listener) => {
      listeners.push(cb);
    }),
    removeEventListener: vi.fn(),
  };
  window.matchMedia = vi.fn().mockReturnValue(mql);
  return { mql, listeners };
}

/** A `matchMedia` whose list has only the older `addListener`. */
function mockLegacyMatchMedia(matches: boolean) {
  const listeners: Listener[] = [];
  const mql = {
    matches,
    media: '(prefers-reduced-motion: reduce)',
    addListener: vi.fn((cb: Listener) => {
      listeners.push(cb);
    }),
    removeListener: vi.fn(),
  };
  window.matchMedia = vi.fn().mockReturnValue(mql);
  return { mql, listeners };
}

function Probe() {
  return <p>{usePrefersReducedMotion() ? 'reduce' : 'motion'}</p>;
}

describe('usePrefersReducedMotion', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('is false on the server', () => {
    mockMatchMedia(true);
    expect(renderToStaticMarkup(<Probe />)).toBe('<p>motion</p>');
  });

  it('reads the media query once mounted', () => {
    mockMatchMedia(true);
    render(<Probe />);
    expect(window.matchMedia).toHaveBeenCalledWith(
      '(prefers-reduced-motion: reduce)'
    );
    expect(screen.getByText('reduce')).toBeInTheDocument();
  });

  it('follows a change to the preference', () => {
    const { listeners } = mockMatchMedia(false);
    render(<Probe />);
    expect(screen.getByText('motion')).toBeInTheDocument();

    act(() => listeners.forEach(listener => listener({ matches: true })));
    expect(screen.getByText('reduce')).toBeInTheDocument();
  });

  it('stops listening on unmount', () => {
    const { mql } = mockMatchMedia(false);
    const { unmount } = render(<Probe />);
    unmount();
    expect(mql.removeEventListener).toHaveBeenCalledWith(
      'change',
      mql.addEventListener.mock.calls[0][1]
    );
  });

  it('falls back to addListener where a media query has no addEventListener', () => {
    const { mql, listeners } = mockLegacyMatchMedia(false);
    const { unmount } = render(<Probe />);
    expect(screen.getByText('motion')).toBeInTheDocument();
    expect(mql.addListener).toHaveBeenCalledTimes(1);

    act(() => listeners.forEach(listener => listener({ matches: true })));
    expect(screen.getByText('reduce')).toBeInTheDocument();

    unmount();
    expect(mql.removeListener).toHaveBeenCalledWith(
      mql.addListener.mock.calls[0][0]
    );
  });

  it('reads a media query it has no way to follow once', () => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
    });
    const { unmount } = render(<Probe />);
    expect(screen.getByText('reduce')).toBeInTheDocument();
    expect(() => unmount()).not.toThrow();
  });

  it('stays false where matchMedia is missing', () => {
    // @ts-expect-error -- an environment without matchMedia
    window.matchMedia = undefined;
    render(<Probe />);
    expect(screen.getByText('motion')).toBeInTheDocument();
  });
});

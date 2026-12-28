import { createRef, useRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConfigProvider } from '../../helpers/Config';
import { SkipLink } from '../SkipLink';

describe('SkipLink', () => {
  it('renders an English link to #main-content', () => {
    render(<SkipLink />);
    const link = screen.getByRole('link', { name: 'Skip to main content' });
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', '#main-content');
    expect(link).toHaveAttribute('class', 'skip-link-anchor');
  });

  it('takes a target and text of its own', () => {
    render(<SkipLink href="#inhalt">Zum Inhalt springen</SkipLink>);
    expect(
      screen.getByRole('link', { name: 'Zum Inhalt springen' })
    ).toHaveAttribute('href', '#inhalt');
  });

  it('passes classes, helper props and attributes to the <a>, and forwards its ref', () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <SkipLink
        ref={ref}
        className="custom"
        textWeight="bold"
        id="skip"
        lang="en"
      />
    );
    const link = screen.getByRole('link');
    expect(ref.current).toBe(link);
    expect(link).toHaveClass(
      'skip-link-anchor',
      'custom',
      'has-text-weight-bold'
    );
    expect(link).toHaveAttribute('id', 'skip');
    expect(link).toHaveAttribute('lang', 'en');
  });

  it('prefixes its class under ConfigProvider', () => {
    render(
      <ConfigProvider classPrefix="bestax-">
        <SkipLink />
      </ConfigProvider>
    );
    expect(screen.getByRole('link')).toHaveAttribute(
      'class',
      'bestax-skip-link-anchor'
    );
  });

  it('is what Tab reaches first, and leaves the jump to the browser', async () => {
    const user = userEvent.setup();
    let prevented: boolean | undefined;
    render(
      <div onClick={e => (prevented = e.defaultPrevented)}>
        <SkipLink />
        <a href="/about">About</a>
      </div>
    );
    await user.tab();
    expect(screen.getByRole('link', { name: /skip/i })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(prevented).toBe(false);
  });

  it('lets onClick move the focus itself, for a hash router', async () => {
    const user = userEvent.setup();
    const before = window.location.href;
    function Page() {
      const main = useRef<HTMLElement>(null);
      return (
        <>
          <SkipLink
            onClick={event => {
              event.preventDefault();
              main.current?.focus();
            }}
          />
          <main id="main-content" tabIndex={-1} ref={main}>
            Page
          </main>
        </>
      );
    }
    render(<Page />);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('main')).toHaveFocus();
    expect(window.location.href).toBe(before);
  });

  it('renders the whole link on the server', () => {
    expect(renderToStaticMarkup(<SkipLink />)).toBe(
      '<a class="skip-link-anchor" href="#main-content">Skip to main content</a>'
    );
  });
});

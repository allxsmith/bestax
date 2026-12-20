import { createRef, type CSSProperties } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { render, screen, fireEvent } from '@testing-library/react';
import TextAreaBase from '../TextAreaBase';
import Field from '../Field';
import { ConfigProvider } from '../../helpers/Config';
import { resetDevWarnings } from '../../helpers/devWarnings';

describe('TextAreaBase', () => {
  it('renders a textarea', () => {
    render(<TextAreaBase />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('renders with placeholder', () => {
    render(<TextAreaBase placeholder="Type here..." />);
    expect(screen.getByPlaceholderText('Type here...')).toBeInTheDocument();
  });

  it('applies Bulma and custom classes', () => {
    render(
      <TextAreaBase
        color="primary"
        size="large"
        className="custom-ta"
        isRounded
        isStatic
        isHovered
        isFocused
        isLoading
        isActive
        hasFixedSize
      />
    );
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveClass('textarea');
    expect(textarea).toHaveClass('is-primary');
    expect(textarea).toHaveClass('is-large');
    expect(textarea).toHaveClass('custom-ta');
    expect(textarea).toHaveClass('is-rounded');
    expect(textarea).toHaveClass('is-static');
    expect(textarea).toHaveClass('is-hovered');
    expect(textarea).toHaveClass('is-focused');
    // is-loading is intentionally NOT applied to <textarea> — Bulma's documented
    // pattern puts is-loading on the wrapping .control instead.
    expect(textarea).not.toHaveClass('is-loading');
    expect(textarea).toHaveClass('is-active');
    expect(textarea).toHaveClass('has-fixed-size');
  });

  it('sets disabled and readOnly', () => {
    render(<TextAreaBase disabled readOnly />);
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
    expect(textarea.disabled).toBe(true);
    expect(textarea.readOnly).toBe(true);
  });

  it('sets rows prop', () => {
    render(<TextAreaBase rows={10} />);
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
    expect(textarea.rows).toBe(10);
  });

  it('shows value when controlled', () => {
    render(<TextAreaBase value="Hello" onChange={() => {}} />);
    expect(screen.getByDisplayValue('Hello')).toBeInTheDocument();
  });

  it('calls onChange handler', () => {
    const handleChange = vi.fn();
    render(<TextAreaBase onChange={handleChange} />);
    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'test' } });
    expect(handleChange).toHaveBeenCalled();
  });

  it('forwards ref to textarea element', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<TextAreaBase ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement);
  });

  it('passes other props to textarea', () => {
    render(<TextAreaBase data-testid="my-textarea" />);
    expect(screen.getByTestId('my-textarea')).toBeInTheDocument();
  });

  it('applies classPrefix when provided via ConfigProvider', () => {
    render(
      <ConfigProvider classPrefix="bulma-">
        <TextAreaBase />
      </ConfigProvider>
    );
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveClass('bulma-textarea');
    expect(textarea).not.toHaveClass('textarea');
  });

  describe('ClassPrefix', () => {
    it('applies prefix to classes when provided', () => {
      render(
        <ConfigProvider classPrefix="bulma-">
          <TextAreaBase data-testid="textarea" />
        </ConfigProvider>
      );
      const textarea = screen.getByTestId('textarea');
      expect(textarea).toHaveClass('bulma-textarea');
    });

    it('uses default classes when no prefix is provided', () => {
      render(<TextAreaBase data-testid="textarea" />);
      const textarea = screen.getByTestId('textarea');
      expect(textarea).toHaveClass('textarea');
    });

    it('uses default classes when classPrefix is undefined', () => {
      render(
        <ConfigProvider classPrefix={undefined}>
          <TextAreaBase data-testid="textarea" />
        </ConfigProvider>
      );
      const textarea = screen.getByTestId('textarea');
      expect(textarea).toHaveClass('textarea');
    });

    it('applies prefix to both main class and helper classes', () => {
      render(
        <ConfigProvider classPrefix="bulma-">
          <TextAreaBase
            color="primary"
            isRounded
            m="2"
            data-testid="textarea"
          />
        </ConfigProvider>
      );
      const textarea = screen.getByTestId('textarea');
      expect(textarea).toHaveClass('bulma-textarea');
      expect(textarea).toHaveClass('bulma-is-primary');
      expect(textarea).toHaveClass('bulma-is-rounded');
      expect(textarea).toHaveClass('bulma-m-2');
    });

    it('works without prefix', () => {
      render(
        <TextAreaBase
          color="danger"
          hasFixedSize
          p="3"
          data-testid="textarea"
        />
      );
      const textarea = screen.getByTestId('textarea');
      expect(textarea).toHaveClass('textarea');
      expect(textarea).toHaveClass('is-danger');
      expect(textarea).toHaveClass('has-fixed-size');
      expect(textarea).toHaveClass('p-3');
    });
  });
});

describe('Field label adoption (#495)', () => {
  it('adopts a labeled Field context id', () => {
    render(
      <Field label="Bio">
        <TextAreaBase />
      </Field>
    );
    expect(screen.getByLabelText('Bio').tagName).toBe('TEXTAREA');
  });

  it('keeps its own id over the context id', () => {
    render(
      <Field label="Bio">
        <TextAreaBase id="mine" />
      </Field>
    );
    expect(screen.getByRole('textbox')).toHaveAttribute('id', 'mine');
  });

  it('renders no id standalone', () => {
    render(<TextAreaBase />);
    expect(screen.getByRole('textbox')).not.toHaveAttribute('id');
  });
});

describe('hasAutoSize', () => {
  /** The height of `count` lines, as TextAreaBase writes it. */
  const lines = (count: number) =>
    `calc(${count} * 1lh + 2 * var(--bulma-textarea-padding) + 2 * var(--bulma-control-border-width))`;
  const minHeight = (el: HTMLElement) =>
    el.style.getPropertyValue('--bulma-textarea-min-height');
  const maxHeight = (el: HTMLElement) =>
    el.style.getPropertyValue('--bulma-textarea-max-height');

  let warn: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    resetDevWarnings();
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    warn.mockRestore();
  });

  it.each([
    ['no prefix', undefined, 'textarea'],
    ['a class prefix', 'bestax-', 'bestax-textarea'],
  ])('adds has-auto-size with %s', (_label, prefix, base) => {
    render(
      <ConfigProvider classPrefix={prefix}>
        <TextAreaBase hasAutoSize aria-label="Message" />
      </ConfigProvider>
    );
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveClass(base, `${prefix ?? ''}has-auto-size`);
  });

  it("writes minRows and maxRows as Bulma's textarea heights, and no rows attribute", () => {
    render(
      <TextAreaBase hasAutoSize minRows={2} maxRows={6} aria-label="Message" />
    );
    const textarea = screen.getByRole('textbox');
    expect(textarea).not.toHaveAttribute('rows');
    expect(minHeight(textarea)).toBe(lines(2));
    expect(maxHeight(textarea)).toBe(lines(6));
  });

  it('takes rows as the fewest lines when minRows is not set', () => {
    render(<TextAreaBase hasAutoSize rows={3} aria-label="Message" />);
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('rows', '3');
    expect(minHeight(textarea)).toBe(lines(3));
    expect(maxHeight(textarea)).toBe('');
  });

  it('keeps rows as given beside minRows, which sets the fewest lines', () => {
    render(
      <TextAreaBase hasAutoSize rows={5} minRows={2} aria-label="Message" />
    );
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('rows', '5');
    expect(minHeight(textarea)).toBe(lines(2));
  });

  it("leaves Bulma's heights, and rows, alone when no bound is set", () => {
    render(<TextAreaBase hasAutoSize aria-label="Message" />);
    const textarea = screen.getByRole('textbox');
    expect(textarea).not.toHaveAttribute('rows');
    expect(textarea).not.toHaveAttribute('style');
  });

  it('writes maxRows alone, without a rows attribute', () => {
    render(<TextAreaBase hasAutoSize maxRows={4} aria-label="Message" />);
    const textarea = screen.getByRole('textbox');
    expect(textarea).not.toHaveAttribute('rows');
    expect(minHeight(textarea)).toBe('');
    expect(maxHeight(textarea)).toBe(lines(4));
  });

  it('keeps the inline style it is given, which wins over a bound', () => {
    render(
      <TextAreaBase
        hasAutoSize
        minRows={1}
        maxRows={4}
        aria-label="Message"
        style={
          {
            color: 'red',
            '--bulma-textarea-max-height': '10em',
          } as CSSProperties
        }
      />
    );
    const textarea = screen.getByRole('textbox');
    expect(textarea.style.color).toBe('red');
    expect(minHeight(textarea)).toBe(lines(1));
    expect(maxHeight(textarea)).toBe('10em');
  });

  it('raises a maxRows below the fewest lines to them, and warns', () => {
    render(
      <TextAreaBase hasAutoSize minRows={5} maxRows={2} aria-label="Message" />
    );
    const textarea = screen.getByRole('textbox');
    expect(maxHeight(textarea)).toBe(lines(5));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(/maxRows \(2\) is below/);
  });

  it('raises a maxRows below rows too', () => {
    render(
      <TextAreaBase hasAutoSize rows={4} maxRows={3} aria-label="Message" />
    );
    expect(maxHeight(screen.getByRole('textbox'))).toBe(lines(4));
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('renders nothing new for minRows and maxRows without hasAutoSize, and warns', () => {
    render(<TextAreaBase minRows={2} maxRows={6} aria-label="Message" />);
    const textarea = screen.getByRole('textbox');
    expect(textarea).not.toHaveClass('has-auto-size');
    expect(textarea).not.toHaveAttribute('rows');
    expect(textarea).not.toHaveAttribute('style');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(/do nothing without hasAutoSize/);
  });

  it.each([
    ['height', { height: '5em' }],
    ['minHeight', { minHeight: '5em' }],
    ['maxHeight', { maxHeight: '5em' }],
    ['blockSize', { blockSize: '5em' }],
    ['minBlockSize', { minBlockSize: '5em' }],
    ['maxBlockSize', { maxBlockSize: '5em' }],
  ])('warns about an inline %s', (_name, style) => {
    render(<TextAreaBase hasAutoSize style={style} aria-label="Message" />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(
      /inline height, minHeight or maxHeight/
    );
  });

  it('warns about nothing on a textarea that is used as before', () => {
    render(
      <TextAreaBase rows={4} style={{ height: '5em' }} aria-label="Message" />
    );
    render(
      <TextAreaBase hasAutoSize minRows={1} maxRows={1} aria-label="Bio" />
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it('hands its element to an object ref and a callback ref', () => {
    const objectRef = createRef<HTMLTextAreaElement>();
    const { unmount } = render(
      <TextAreaBase hasAutoSize ref={objectRef} aria-label="Message" />
    );
    expect(objectRef.current).toBe(screen.getByRole('textbox'));
    unmount();
    expect(objectRef.current).toBeNull();

    const callbackRef = vi.fn();
    const second = render(
      <TextAreaBase hasAutoSize ref={callbackRef} aria-label="Message" />
    );
    expect(callbackRef).toHaveBeenLastCalledWith(screen.getByRole('textbox'));
    second.unmount();
    expect(callbackRef).toHaveBeenLastCalledWith(null);
  });

  it('renders the same markup on the server', () => {
    const html = renderToStaticMarkup(
      <TextAreaBase hasAutoSize minRows={1} maxRows={4} aria-label="Message" />
    );
    expect(html).toContain('class="textarea has-auto-size"');
    expect(html).not.toContain('rows=');
    expect(html).toContain(`--bulma-textarea-min-height:${lines(1)}`);
    expect(html).toContain(`--bulma-textarea-max-height:${lines(4)}`);
  });
});

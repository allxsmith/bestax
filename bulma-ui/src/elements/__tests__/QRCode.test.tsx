import { createRef } from 'react';
import { act, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import decode from 'qr/decode.js';
import { QRCode, type QRCodeProps } from '../QRCode';
import { ConfigProvider } from '../../helpers/Config';
import { resetDevWarnings } from '../../helpers/devWarnings';

const LINK = 'https://bestax.io';

/** Untyped props, for what a caller without TypeScript can pass. */
const untyped = (props: object) => props as unknown as QRCodeProps;

/**
 * What a scanner reads from the drawing as rendered: the SVG's own rectangle
 * and path painted into pixels, at the width it asks for.
 */
const scan = (svg: Element) => {
  const modules = Number(svg.getAttribute('viewBox')!.split(' ')[2]);
  const size = Number(svg.getAttribute('width'));
  // The decoder can't find a code drawn at a pixel a module, so those are
  // scanned enlarged.
  const scale = (size / modules) * (size === modules ? 3 : 1);
  const width = modules * scale;
  const data = new Uint8ClampedArray(width * width * 4);
  const paint = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: string | null
  ) => {
    const value = { white: 255, black: 0 }[color ?? ''] as number;
    for (let py = y * scale; py < (y + h) * scale; py++) {
      const row = py * width;
      data.fill(value, (row + x * scale) * 4, (row + (x + w) * scale) * 4);
    }
  };
  const background = svg.querySelector('rect')!;
  paint(0, 0, modules, modules, background.getAttribute('fill'));
  const path = svg.querySelector('path')!;
  for (const [, x, y, w] of path
    .getAttribute('d')!
    .matchAll(/M(\d+) (\d+)h(\d+)v1h-\3z/g)) {
    paint(Number(x), Number(y), Number(w), 1, path.getAttribute('fill'));
  }
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  return decode(
    { width, height: width, data },
    { effort: Infinity, timeLimit: Infinity }
  );
};

describe('QRCode', () => {
  let warn: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    resetDevWarnings();
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('The code', () => {
    it.each([
      ['a link at the default size', { value: LINK }],
      ['a link drawn small', { value: LINK, size: 66 }],
      ['accents', { value: 'Café à la crème, señor Müller' }],
      ['emoji', { value: 'Hello 👋🏽 🎉' }],
      [
        'a long two-factor link',
        {
          value: `otpauth://totp/Example%20Co:someone%40example.com?secret=${'JBSWY3DPEHPK3PXP'.repeat(4)}&issuer=Example%20Co&algorithm=SHA256`,
        },
      ],
      ['level L', { value: LINK, errorCorrection: 'L' as const }],
      ['level H', { value: LINK, errorCorrection: 'H' as const }],
    ])('reads back as its value: %s', (_, props) => {
      render(<QRCode label="Code" {...props} />);
      expect(scan(screen.getByRole('img'))).toBe(props.value);
      expect(warn).not.toHaveBeenCalled();
    });

    it('is black on white, with four light modules on every side', () => {
      render(<QRCode label="Code" value={LINK} />);
      const svg = screen.getByRole('img');
      // The link fits version 2, 25 modules a side.
      expect(svg).toHaveAttribute('viewBox', '0 0 33 33');
      const background = svg.querySelector('rect')!;
      expect(background).toHaveAttribute('width', '33');
      expect(background).toHaveAttribute('height', '33');
      expect(background).toHaveAttribute('fill', 'white');
      const path = svg.querySelector('path')!;
      expect(path).toHaveAttribute('fill', 'black');
      const runs = [
        ...path.getAttribute('d')!.matchAll(/M(\d+) (\d+)h(\d+)/g),
      ].map(run => run.slice(1).map(Number));
      expect(Math.min(...runs.map(([x]) => x))).toBe(4);
      expect(Math.max(...runs.map(([x, , width]) => x + width))).toBe(29);
      expect(Math.min(...runs.map(([, y]) => y))).toBe(4);
      expect(Math.max(...runs.map(([, y]) => y + 1))).toBe(29);
    });

    it('rounds the size to whole pixels a module', () => {
      const { rerender } = render(<QRCode label="Code" value={LINK} />);
      const svg = screen.getByRole('img');
      expect(svg).toHaveAttribute('shape-rendering', 'crispEdges');
      const expectSize = (pixels: number) => {
        expect(svg).toHaveAttribute('width', String(pixels));
        expect(svg).toHaveAttribute('height', String(pixels));
      };
      expectSize(33 * 5);
      rerender(<QRCode label="Code" value={LINK} size={200} />);
      expectSize(33 * 6);
      // Never less than one.
      rerender(<QRCode label="Code" value={LINK} size={10} />);
      expectSize(33);
      // And the default for what isn't a size.
      for (const size of [0, -5, NaN, Infinity, 'small']) {
        rerender(<QRCode {...untyped({ label: 'Code', value: LINK, size })} />);
        expectSize(33 * 5);
      }
    });

    it('warns when a module gets only one pixel', () => {
      const long = 'a'.repeat(712);
      const { rerender } = render(
        <QRCode label="Code" value={long.slice(1)} />
      );
      // 109 modules, and the default size is nearer two pixels each than one.
      const svg = screen.getByRole('img');
      expect(svg).toHaveAttribute('width', '218');
      expect(warn).not.toHaveBeenCalled();
      rerender(<QRCode label="Code" value={long} />);
      expect(svg).toHaveAttribute('width', '113');
      expect(scan(svg)).toBe(long);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toContain('one pixel a module');
    });

    it('draws a denser code at a higher level, and a new one for a new value', () => {
      const { rerender } = render(<QRCode label="Code" value={LINK} />);
      const svg = screen.getByRole('img');
      rerender(<QRCode label="Code" value={LINK} errorCorrection="H" />);
      expect(svg).toHaveAttribute('viewBox', '0 0 37 37');
      rerender(<QRCode label="Code" value="https://bestax.io/docs" />);
      expect(scan(svg)).toBe('https://bestax.io/docs');
    });
  });

  describe('A value it cannot draw', () => {
    it('renders nothing for an empty value, without a warning', () => {
      const ref = createRef<SVGSVGElement>();
      const { container, rerender } = render(
        <QRCode label="Code" value="" ref={ref} />
      );
      expect(container).toBeEmptyDOMElement();
      expect(ref.current).toBeNull();
      expect(warn).not.toHaveBeenCalled();
      rerender(<QRCode label="Code" value={LINK} ref={ref} />);
      expect(ref.current).toBe(screen.getByRole('img'));
    });

    it('renders nothing for one too long, and warns without repeating it', () => {
      const value = 'secret'.repeat(500);
      const { container, rerender } = render(
        <QRCode label="Code" value={value} />
      );
      expect(container).toBeEmptyDOMElement();
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toContain('too long');
      expect(warn.mock.calls[0][0]).not.toContain('secret');
      rerender(<QRCode label="Code" value="short enough" />);
      expect(scan(screen.getByRole('img'))).toBe('short enough');
    });

    it('takes what an untyped caller passes without throwing', () => {
      const { container, rerender } = render(
        <QRCode {...untyped({ label: 'Code' })} />
      );
      expect(container).toBeEmptyDOMElement();
      rerender(<QRCode {...untyped({ label: 'Code', value: null })} />);
      expect(container).toBeEmptyDOMElement();
      rerender(<QRCode {...untyped({ label: 'Code', value: 12345 })} />);
      expect(scan(screen.getByRole('img'))).toBe('12345');
      // The name isn't always a string either.
      rerender(<QRCode {...untyped({ label: 42, value: LINK })} />);
      expect(screen.getByRole('img', { name: '42' })).toBeInTheDocument();
      // An unknown level is the default one.
      rerender(<QRCode label="Code" value={LINK} />);
      const path = () =>
        screen.getByRole('img').querySelector('path')!.getAttribute('d');
      const byDefault = path();
      rerender(
        <QRCode
          {...untyped({ label: 'Code', value: LINK, errorCorrection: 'high' })}
        />
      );
      expect(path()).toBe(byDefault);
    });
  });

  describe('Its name', () => {
    it('is label, or the element aria-labelledby points at', () => {
      const { rerender } = render(<QRCode value={LINK} label="Open bestax" />);
      expect(
        screen.getByRole('img', { name: 'Open bestax' })
      ).toBeInTheDocument();
      rerender(
        <>
          <h2 id="heading">Scan to pay</h2>
          <QRCode value={LINK} aria-labelledby="heading" />
        </>
      );
      expect(
        screen.getByRole('img', { name: 'Scan to pay' })
      ).toBeInTheDocument();
      expect(warn).not.toHaveBeenCalled();
    });

    it('takes aria-label from an untyped caller', () => {
      render(<QRCode {...untyped({ value: LINK, 'aria-label': 'Open' })} />);
      expect(screen.getByRole('img', { name: 'Open' })).toBeInTheDocument();
      expect(warn).not.toHaveBeenCalled();
    });

    it.each([{}, { label: '' }, { label: '  ' }])(
      'warns in development without one: %j',
      props => {
        render(<QRCode {...untyped({ value: LINK, ...props })} />);
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain('no accessible name');
      }
    );
  });

  describe('The element', () => {
    it('passes on the ref, attributes, class and helper props', () => {
      const ref = createRef<SVGSVGElement>();
      render(
        <QRCode
          ref={ref}
          value={LINK}
          label="Code"
          id="code"
          data-testid="code"
          className="mine"
          m="4"
        />
      );
      const svg = screen.getByTestId('code');
      expect(ref.current).toBe(svg);
      expect(svg).toHaveAttribute('id', 'code');
      expect(svg).toHaveClass('mine', 'm-4');
    });

    it('keeps padding and borders outside the code, so they never shrink it', () => {
      const { rerender } = render(<QRCode value={LINK} label="Code" p="6" />);
      const svg = screen.getByRole('img');
      expect(svg).toHaveClass('p-6');
      expect(svg).toHaveStyle({ boxSizing: 'content-box' });
      rerender(<QRCode value={LINK} label="Code" style={{ opacity: 0.9 }} />);
      expect(svg).toHaveStyle({ boxSizing: 'content-box', opacity: '0.9' });
    });

    it('has no class attribute without a class', () => {
      render(<QRCode value={LINK} label="Code" />);
      expect(screen.getByRole('img')).not.toHaveAttribute('class');
    });

    it('never lets an attribute passed in change the drawing or its role', () => {
      render(
        <QRCode
          {...untyped({
            value: LINK,
            label: 'Code',
            role: 'presentation',
            width: 10,
            height: 10,
            viewBox: '0 0 1 1',
            shapeRendering: 'auto',
            fill: 'white',
            stroke: 'black',
            strokeWidth: 1,
          })}
        />
      );
      const svg = screen.getByRole('img');
      expect(svg).toHaveAttribute('width', '165');
      expect(svg).toHaveAttribute('height', '165');
      expect(svg).toHaveAttribute('shape-rendering', 'crispEdges');
      expect(scan(svg)).toBe(LINK);
      for (const shape of svg.children) {
        expect(shape).toHaveAttribute('stroke', 'none');
      }
    });

    it('prefixes its helper classes with classPrefix', () => {
      render(
        <ConfigProvider classPrefix="bestax-">
          <QRCode value={LINK} label="Code" m="4" />
        </ConfigProvider>
      );
      expect(screen.getByRole('img').getAttribute('class')).toBe('bestax-m-4');
    });
  });

  it('hydrates its server markup with nothing to fix', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const element = <QRCode value={LINK} label="Code" />;
    const container = document.createElement('div');
    container.innerHTML = renderToString(element);
    document.body.append(container);
    const before = container.innerHTML;
    expect(scan(container.querySelector('svg')!)).toBe(LINK);
    const root = await act(async () => hydrateRoot(container, element));
    expect(container.innerHTML).toBe(before);
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    container.remove();
  });
});

import { getColorModeScript } from '../colorModeScript';

const root = document.documentElement;

/** Runs the script the way a page does, from an inline script's text. */
const run = (script: string) => new Function(script)();

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  root.removeAttribute('data-theme');
  root.removeAttribute('data-bestax-theme');
});

describe('getColorModeScript', () => {
  it.each(['light', 'dark'])('writes a saved %s', mode => {
    localStorage.setItem('theme', mode);
    run(getColorModeScript());
    expect(root).toHaveAttribute('data-theme', mode);
    expect(root).not.toHaveAttribute('data-bestax-theme');
  });

  it('takes a pinned scheme off for a saved system', () => {
    root.setAttribute('data-theme', 'light');
    root.setAttribute('data-bestax-theme', 'light');
    localStorage.setItem('theme', 'system');
    run(getColorModeScript({ classPrefix: 'bestax-' }));
    expect(root).not.toHaveAttribute('data-theme');
    expect(root).not.toHaveAttribute('data-bestax-theme');
  });

  it.each([null, 'purple', ''])(
    'leaves a pinned scheme alone when %j is saved',
    saved => {
      root.setAttribute('data-theme', 'light');
      if (saved !== null) localStorage.setItem('theme', saved);
      run(getColorModeScript());
      expect(root).toHaveAttribute('data-theme', 'light');
    }
  );

  it('reads the key and writes the prefix it is given', () => {
    localStorage.setItem('theme', 'light');
    localStorage.setItem('my-app:mode', 'dark');
    run(
      getColorModeScript({ storageKey: 'my-app:mode', classPrefix: 'bestax-' })
    );
    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(root).toHaveAttribute('data-bestax-theme', 'dark');
  });

  it('leaves the page alone, and throws nothing, when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    root.setAttribute('data-theme', 'light');
    expect(() => run(getColorModeScript())).not.toThrow();
    expect(root).toHaveAttribute('data-theme', 'light');
  });

  it('still writes data-theme when the prefix makes a bad attribute name', () => {
    localStorage.setItem('theme', 'dark');
    expect(() =>
      run(getColorModeScript({ classPrefix: 'my app ' }))
    ).not.toThrow();
    expect(root).toHaveAttribute('data-theme', 'dark');
  });

  // Every character that could end the string, the script or its tag.
  const hostile = [
    '</script><script>window.pwned=1</script>',
    '</SCRIPT\n><img src=x onerror=window.pwned=1>',
    '<!--<script>',
    '");window.pwned=1;("',
    "');window.pwned=1;('",
    '\\");window.pwned=1;//',
    '`${window.pwned=1}`',
    'a\nwindow.pwned=1\r//',
    'a\u2028window.pwned=1//',
    'a\u2029window.pwned=1//',
    ']]>&quot;&lt;',
  ];

  it.each(hostile)('keeps %j inside the string', value => {
    localStorage.setItem(value, 'dark');
    const script = getColorModeScript({
      storageKey: value,
      classPrefix: value,
    });
    expect(script).not.toMatch(/[<>\u2028\u2029\n\r]/);

    // The parser sees one script, holding all of it.
    const page = new DOMParser().parseFromString(
      `<head><script>${script}</script></head><body><p>after</p></body>`,
      'text/html'
    );
    expect(page.querySelectorAll('script')).toHaveLength(1);
    expect(page.querySelector('script')?.textContent).toBe(script);
    expect(page.querySelector('img')).toBeNull();
    expect(page.body.innerHTML).toBe('<p>after</p>');

    // It reads that very key, and runs nothing from it.
    run(script);
    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(window).not.toHaveProperty('pwned');
  });

  it('is the same string each time, so a policy can hold its hash', () => {
    expect(getColorModeScript()).toBe(getColorModeScript({}));
    expect(getColorModeScript({ storageKey: 'a' })).not.toBe(
      getColorModeScript()
    );
  });
});

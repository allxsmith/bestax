import { describe, expect, it } from 'vitest';
import exemptions from './a11y-exemptions.mjs';
import {
  StallError,
  appliesIn,
  checkInTab,
  colorsMatch,
  coverFor,
  describeFailures,
  formatTarget,
  invalidExemptions,
  judge,
  measuredColors,
  pageMatches,
  pagesFromSitemap,
  parseArgs,
  retryStall,
  settleAnimations,
  trackSteps,
  withTimeout,
} from './a11y-scan-lib.mjs';

describe('parseArgs', () => {
  it('takes one color mode and an optional report file', () => {
    expect(parseArgs(['--theme=dark'])).toEqual({
      theme: 'dark',
      report: undefined,
    });
    expect(parseArgs(['--theme=light', '--report=out.json'])).toEqual({
      theme: 'light',
      report: 'out.json',
    });
  });

  it('refuses a missing, repeated or unknown color mode', () => {
    expect(() => parseArgs([])).toThrow(/once/);
    expect(() => parseArgs(['--theme=light', '--theme=dark'])).toThrow(/once/);
    expect(() => parseArgs(['--theme', 'dark'])).toThrow(/once/);
    expect(() => parseArgs(['--theme=sepia'])).toThrow(/once/);
  });

  it('refuses a repeated or empty report, and anything else', () => {
    expect(() =>
      parseArgs(['--theme=light', '--report=a', '--report=b'])
    ).toThrow(/at most once/);
    expect(() => parseArgs(['--theme=light', '--report='])).toThrow(
      /needs a file/
    );
    expect(() => parseArgs(['--theme=light', '--all'])).toThrow(
      /Unknown argument: --all/
    );
    expect(() => parseArgs(['--theme=light', '--themes=dark'])).toThrow(
      /Unknown argument: --themes=dark/
    );
  });
});

describe('pagesFromSitemap', () => {
  it('lists each page path once, in order, without the origin', () => {
    const xml = `<?xml version="1.0"?><urlset>
      <url><loc>https://bestax.io/docs/intro</loc></url>
      <url><loc> https://bestax.io/ </loc></url>
      <url><loc>https://bestax.io/docs/intro</loc></url>
      <url><loc>https://bestax.io/blog/tags/react</loc></url>
    </urlset>`;
    expect(pagesFromSitemap(xml)).toEqual([
      '/docs/intro',
      '/',
      '/blog/tags/react',
    ]);
  });

  it('fails on a sitemap with no pages', () => {
    expect(() => pagesFromSitemap('<urlset></urlset>')).toThrow(/no pages/);
  });
});

describe('matching exemptions', () => {
  const contrast = {
    rule: 'color-contrast',
    pages: ['/blog/*', '/docs/intro'],
    themes: ['dark'],
    issue: 1,
  };
  const links = { rule: 'link-in-text-block', pages: ['/'], reason: 'why' };
  const search = {
    rule: 'label-content-name-mismatch',
    pages: ['/*'],
    targets: ['.DocSearch'],
    issue: 2,
  };

  it('matches a path, or a prefix ending in *', () => {
    expect(pageMatches('/docs/intro', '/docs/intro')).toBe(true);
    expect(pageMatches('/docs/intro', '/docs/intro/more')).toBe(false);
    expect(pageMatches('/blog/*', '/blog/2026/post')).toBe(true);
    expect(pageMatches('/blog/*', '/docs/blog')).toBe(false);
  });

  it('applies in the color modes it names, or in both', () => {
    expect(appliesIn(contrast, 'dark')).toBe(true);
    expect(appliesIn(contrast, 'light')).toBe(false);
    expect(appliesIn(links, 'light')).toBe(true);
  });

  it('finds every exemption and page pattern that covers an element', () => {
    const v = { rule: 'color-contrast', page: '/blog/x', target: 'a' };
    expect(coverFor([contrast, links], v, 'dark')).toEqual([
      { exemption: contrast, pattern: '/blog/*' },
    ]);
    expect(coverFor([contrast, links], v, 'light')).toEqual([]);
    expect(
      coverFor(
        [contrast, links],
        { rule: 'label', page: '/', target: 'a' },
        'light'
      )
    ).toEqual([]);
    // Two that overlap both cover it.
    const narrower = { ...contrast, pages: ['/blog/x'], issue: 3 };
    expect(coverFor([contrast, narrower], v, 'dark')).toEqual([
      { exemption: contrast, pattern: '/blog/*' },
      { exemption: narrower, pattern: '/blog/x' },
    ]);
  });

  it('covers only the elements an exemption lists, when it lists any', () => {
    const v = target => ({
      rule: 'label-content-name-mismatch',
      page: '/docs/x',
      target,
    });
    expect(coverFor([search], v('.DocSearch'), 'light')).toHaveLength(1);
    expect(coverFor([search], v('button.other'), 'light')).toEqual([]);
  });

  it('fails what nothing covers, element by element', () => {
    const mixed = {
      rule: 'label-content-name-mismatch',
      page: '/docs/intro',
      targets: ['.DocSearch', 'button.other'],
    };
    const uncovered = {
      rule: 'label',
      page: '/docs/intro',
      targets: ['input'],
    };
    const { failing } = judge([mixed, uncovered], [search], 'dark');
    expect(failing).toEqual([
      { ...mixed, targets: ['button.other'] },
      uncovered,
    ]);
  });

  it('finds each page pattern that covered nothing, in the color modes it applies in', () => {
    const covered = {
      rule: 'color-contrast',
      page: '/docs/intro',
      targets: ['a'],
    };
    const { stale } = judge([covered], [contrast, links], 'dark');
    // `/docs/intro` covered something; `/blog/*` and `links` didn't.
    expect(stale).toEqual([
      { exemption: contrast, pattern: '/blog/*' },
      { exemption: links, pattern: '/' },
    ]);
    // In light mode `contrast` doesn't apply, so it isn't stale there.
    expect(judge([], [contrast, links], 'light').stale).toEqual([
      { exemption: links, pattern: '/' },
    ]);
  });

  it('judges nothing stale when pages failed to load', () => {
    expect(judge([], [contrast, links], 'dark', true).stale).toEqual([]);
  });

  const blue = {
    rule: 'color-contrast',
    pages: ['/*'],
    colors: [
      { fg: '#3590c3' },
      { fg: '#1e6b99', bg: '#303846' },
      { bg: '#282a36' },
    ],
    reason: 'kept by design',
  };
  const element = colors => ({
    rule: 'color-contrast',
    page: '/docs/intro',
    target: 'a > code',
    colors,
  });

  it('covers only an element whose measured colors match a pair it lists', () => {
    // An fg alone matches on any background.
    expect(
      coverFor([blue], element({ fg: '#3590c3', bg: '#323234' }), 'dark')
    ).toHaveLength(1);
    // A pair with both needs both.
    expect(
      coverFor([blue], element({ fg: '#1e6b99', bg: '#303846' }), 'light')
    ).toHaveLength(1);
    expect(
      coverFor([blue], element({ fg: '#1e6b99', bg: '#ffffff' }), 'light')
    ).toEqual([]);
    // A bg alone matches any text on it.
    expect(
      coverFor([blue], element({ fg: '#6272a4', bg: '#282a36' }), 'dark')
    ).toHaveLength(1);
    expect(
      coverFor([blue], element({ fg: '#4259fe', bg: '#22294e' }), 'dark')
    ).toEqual([]);
    // An element axe measured no colors for isn't covered.
    expect(coverFor([blue], element(null), 'dark')).toEqual([]);
    expect(coverFor([blue], element(undefined), 'dark')).toEqual([]);
  });

  it('names the pairs that matched, and finds each pair that matched nothing', () => {
    const [footer, chip] = [
      { fg: '#3590c3', bg: '#303846' },
      { fg: '#3590c3', bg: '#323234' },
    ];
    const pairs = { ...blue, colors: [footer, chip] };
    expect(
      coverFor([pairs], element({ fg: '#3590c3', bg: '#303846' }), 'dark')
    ).toEqual([{ exemption: pairs, pattern: '/*', pairs: [footer] }]);
    const v = {
      rule: 'color-contrast',
      page: '/',
      targets: ['.footer a'],
      colors: [{ fg: '#3590c3', bg: '#303846' }],
    };
    expect(judge([v], [pairs], 'dark').staleColors).toEqual([
      { exemption: pairs, pair: chip },
    ]);
    // An entry none of whose pairs matched is reported by its pairs, not
    // its page patterns.
    const nothing = judge([], [pairs], 'dark');
    expect(nothing.staleColors).toHaveLength(2);
    expect(nothing.stale).toEqual([]);
    // Not when pages failed to load, nor in a color mode it doesn't apply in.
    expect(judge([v], [pairs], 'dark', true).staleColors).toEqual([]);
    expect(
      judge([], [{ ...pairs, themes: ['dark'] }], 'light').staleColors
    ).toEqual([]);
  });

  it('keeps each failing element with its own colors', () => {
    const v = {
      rule: 'color-contrast',
      page: '/',
      targets: ['.footer a', '.hero b', '.eyebrow'],
      colors: [
        { fg: '#3590c3', bg: '#303846' },
        { fg: '#4259fe', bg: '#22294e' },
        { fg: '#3590c3', bg: '#1e2936' },
      ],
    };
    expect(judge([v], [blue], 'dark').failing).toEqual([
      {
        ...v,
        targets: ['.hero b'],
        colors: [{ fg: '#4259fe', bg: '#22294e' }],
      },
    ]);
  });
});

describe("the site's by-design contrast exemptions", () => {
  // The entries that outlast #2215's blanket one, on colors axe measured on
  // the built site.
  const kept = exemptions.filter(
    e => e.rule === 'color-contrast' && e.issue !== 2215
  );
  const covered = (theme, fg, bg) =>
    coverFor(
      kept,
      {
        rule: 'color-contrast',
        page: '/docs/x',
        target: 'x',
        colors: { fg, bg },
      },
      theme
    ).length > 0;

  it("cover the footer's links, the dark scheme's blue and the code highlighting (#2207, #2208)", () => {
    expect(covered('light', '#1e6b99', '#303846')).toBe(true);
    expect(covered('light', '#00a4db', '#f6f8fa')).toBe(true);
    expect(covered('light', '#637777', '#011627')).toBe(true);
    expect(covered('dark', '#3590c3', '#303846')).toBe(true);
    expect(covered('dark', '#3590c3', '#242526')).toBe(true);
    expect(covered('dark', '#3590c3', '#262628')).toBe(true);
    expect(covered('dark', '#3590c3', '#323234')).toBe(true);
    expect(covered('dark', '#3590c3', '#2b2b2d')).toBe(true);
    expect(covered('dark', '#3590c3', '#1e2936')).toBe(true);
    expect(covered('dark', '#6272a4', '#282a36')).toBe(true);
    expect(covered('dark', '#637777', '#011627')).toBe(true);
  });

  it('leave the rest of the site to #2215, and the light primary off the footer', () => {
    // The homepage hero's terminal lines, and white on a feature tile's
    // badge in the dark blue, which neither finding named.
    expect(covered('light', '#b4bac0', '#f9fafa')).toBe(false);
    expect(covered('dark', '#545e6a', '#212934')).toBe(false);
    expect(covered('dark', '#ffffff', '#3590c3')).toBe(false);
    // The library's own colors in a live example, its blue among them.
    expect(covered('dark', '#69748c', '#16171d')).toBe(false);
    expect(covered('dark', '#1e6c99', '#16171d')).toBe(false);
    // The light primary anywhere but the footer, the dark one on a surface
    // the finding didn't name or in light, and one scheme's code background
    // in the other.
    expect(covered('light', '#1e6b99', '#ffffff')).toBe(false);
    expect(covered('dark', '#3590c3', '#ffffff')).toBe(false);
    expect(covered('light', '#3590c3', '#323234')).toBe(false);
    expect(covered('light', '#6272a4', '#282a36')).toBe(false);
    expect(covered('dark', '#00a4db', '#f6f8fa')).toBe(false);
  });
});

describe('measuredColors', () => {
  it("reads axe's color-contrast data, lowercased", () => {
    expect(
      measuredColors({
        any: [
          {
            id: 'color-contrast',
            data: {
              fgColor: '#3590C3',
              bgColor: '#303846',
              contrastRatio: 3.33,
            },
          },
        ],
      })
    ).toEqual({ fg: '#3590c3', bg: '#303846' });
  });

  it('is null when axe measured no colors', () => {
    expect(measuredColors({ any: [] })).toBeNull();
    expect(
      measuredColors({
        any: [{ id: 'color-contrast', data: { fgColor: '#fff' } }],
      })
    ).toBeNull();
    expect(measuredColors({})).toBeNull();
  });

  it('matches a pair on each side the pair gives', () => {
    const colors = { fg: '#3590c3', bg: '#303846' };
    expect(colorsMatch({ fg: '#3590c3' }, colors)).toBe(true);
    expect(colorsMatch({ bg: '#303846' }, colors)).toBe(true);
    expect(colorsMatch({ fg: '#3590c3', bg: '#ffffff' }, colors)).toBe(false);
    expect(colorsMatch({ fg: '#3590c3' }, null)).toBe(false);
  });
});

describe('formatTarget', () => {
  it('joins shadow roots with >>> and frames with >>', () => {
    expect(formatTarget(['.DocSearch'])).toBe('.DocSearch');
    expect(formatTarget([['.live-preview', 'button.button']])).toBe(
      '.live-preview >>> button.button'
    );
    expect(formatTarget(['iframe', ['#host', 'input']])).toBe(
      'iframe >> #host >>> input'
    );
  });
});

describe('invalidExemptions', () => {
  it('needs a rule, pages, known color modes and an issue or a reason', () => {
    expect(
      invalidExemptions([
        { rule: 'label', pages: ['/'], issue: 12 },
        { rule: 'label', pages: ['/'], reason: 'axe is wrong here' },
        {
          rule: 'color-contrast',
          pages: ['/'],
          colors: [{ fg: '#3590c3' }, { fg: '#1e6b99', bg: '#303846' }],
          reason: 'kept by design',
        },
      ])
    ).toEqual([]);
    expect(
      invalidExemptions([
        { pages: ['/'], issue: 1 },
        { rule: 'label', pages: [], issue: 1 },
        { rule: 'label', pages: ['/'], themes: ['sepia'], issue: 1 },
        { rule: 'label', pages: ['/'], issue: 0, reason: ' ' },
        { rule: 'label', pages: ['/'], targets: [], issue: 1 },
        { rule: 'label', pages: ['/'], colors: [{ fg: '#3590c3' }], issue: 1 },
        { rule: 'color-contrast', pages: ['/'], colors: [], issue: 1 },
        { rule: 'color-contrast', pages: ['/'], colors: [{}], issue: 1 },
        {
          rule: 'color-contrast',
          pages: ['/'],
          colors: [{ fg: '#3590C3' }, { bg: '#fff' }],
          issue: 1,
        },
        {
          rule: 'color-contrast',
          pages: ['/'],
          colors: [{ fg: '#1e6b99', background: '#303846' }],
          issue: 1,
        },
      ])
    ).toEqual([
      'Exemption 1 (no rule) names no rule.',
      'Exemption 2 (label) names no pages.',
      'Exemption 3 (label) names a color mode other than light or dark.',
      'Exemption 4 (label) needs an issue number or a reason.',
      'Exemption 5 (label) lists no targets.',
      'Exemption 6 (label) lists colors, which only color-contrast has.',
      'Exemption 7 (color-contrast) needs each of its colors to give an fg, a bg or both, as lowercase #rrggbb, and nothing else.',
      'Exemption 8 (color-contrast) needs each of its colors to give an fg, a bg or both, as lowercase #rrggbb, and nothing else.',
      'Exemption 9 (color-contrast) needs each of its colors to give an fg, a bg or both, as lowercase #rrggbb, and nothing else.',
      'Exemption 10 (color-contrast) needs each of its colors to give an fg, a bg or both, as lowercase #rrggbb, and nothing else.',
    ]);
  });

  it('passes the real exemptions file', () => {
    expect(invalidExemptions(exemptions)).toEqual([]);
  });
});

describe('describeFailures', () => {
  it("prints a contrast failure's measured colors beside its target", () => {
    expect(
      describeFailures([
        {
          page: '/',
          rule: 'color-contrast',
          help: 'Contrast',
          targets: ['.hero b', '.tag'],
          colors: [{ fg: '#4259fe', bg: '#22294e' }, null],
        },
      ])
    ).toEqual([
      'color-contrast: Contrast (1 pages)',
      '  /',
      '    .hero b (#4259fe on #22294e)',
      '    .tag',
    ]);
  });

  it('groups by rule and shortens long target lists', () => {
    const lines = describeFailures([
      { page: '/b', rule: 'label', help: 'Inputs need names', targets: ['#a'] },
      {
        page: '/a',
        rule: 'image-alt',
        help: 'Images need alt',
        targets: ['img.1', 'img.2', 'img.3', 'img.4', 'img.5'],
      },
    ]);
    expect(lines).toEqual([
      'image-alt: Images need alt (1 pages)',
      '  /a',
      '    img.1',
      '    img.2',
      '    img.3',
      '    and 2 more',
      'label: Inputs need names (1 pages)',
      '  /b',
      '    #a',
    ]);
  });
});

describe('settleAnimations', () => {
  /**
   * A stand-in for a Web Animations API animation, with `end()` and
   * `cancel()` to move it on the way the browser would.
   */
  function animation({
    endTime = 100,
    playState = 'running',
    property = 'opacity',
  } = {}) {
    let resolve;
    let reject;
    const anim = {
      playState,
      effect: {
        getComputedTiming: () => ({ endTime }),
        getKeyframes: () => [{ offset: 0, [property]: '0' }],
      },
      finished: new Promise((res, rej) => {
        resolve = res;
        reject = rej;
      }),
      end() {
        anim.playState = 'finished';
        resolve();
      },
      cancel() {
        anim.playState = 'idle';
        reject(new Error('AbortError'));
      },
    };
    anim.finished.catch(() => {});
    return anim;
  }
  /** A document (or shadow root) holding `animations` and `hosts`. */
  function rootWith(animations, hosts = []) {
    return {
      // As a browser does, a cancelled animation drops out of the list.
      getAnimations: () => animations.filter(a => a.playState !== 'idle'),
      querySelectorAll: () => hosts,
    };
  }
  const tick = ms => new Promise(resolve => setTimeout(resolve, ms));
  /** Starts settling, and tracks whether it has finished. */
  function settle(timeoutMs, doc) {
    const state = { done: false };
    state.result = settleAnimations(timeoutMs, doc).then(result => {
      state.done = true;
      return result;
    });
    return state;
  }

  it('waits for a running animation that will end, and not for one that loops', async () => {
    const fade = animation();
    const settling = settle(
      10_000,
      rootWith([fade, animation({ endTime: Infinity })])
    );
    await tick(20);
    expect(settling.done).toBe(false);
    fade.end();
    expect(await settling.result).toEqual({ timedOut: false });
  });

  it('leaves alone one that is paused, already finished, or moves an element without fading it', async () => {
    expect(
      await settleAnimations(
        10_000,
        rootWith([
          animation({ playState: 'paused' }),
          animation({ playState: 'finished' }),
          animation({ property: 'transform' }),
        ])
      )
    ).toEqual({ timedOut: false });
  });

  it('skips one with no effect, which has nothing to fade', async () => {
    const bare = animation();
    bare.effect = null;
    expect(await settleAnimations(10_000, rootWith([bare]))).toEqual({
      timedOut: false,
    });
  });

  it('waits again for an animation that starts as another ends', async () => {
    const first = animation();
    const second = animation();
    const animations = [first];
    const settling = settle(10_000, rootWith(animations));
    animations.push(second);
    first.end();
    await tick(20);
    expect(settling.done).toBe(false);
    second.end();
    expect(await settling.result).toEqual({ timedOut: false });
  });

  it('waits for one inside a shadow root', async () => {
    const fade = animation();
    const settling = settle(
      10_000,
      rootWith([], [{ shadowRoot: rootWith([fade]) }, { shadowRoot: null }])
    );
    await tick(20);
    expect(settling.done).toBe(false);
    fade.end();
    expect(await settling.result).toEqual({ timedOut: false });
  });

  it('treats a cancelled animation as ended', async () => {
    const fade = animation();
    const settling = settle(10_000, rootWith([fade]));
    fade.cancel();
    expect(await settling.result).toEqual({ timedOut: false });
  });

  it('says it timed out when a running animation outlasts the timeout', async () => {
    const start = Date.now();
    expect(await settleAnimations(30, rootWith([animation()]))).toEqual({
      timedOut: true,
    });
    expect(Date.now() - start).toBeGreaterThanOrEqual(25);
  });

  it('works from its source alone, as page.evaluate sends it', async () => {
    const isolated = new Function(`return ${settleAnimations}`)();
    const fade = animation();
    const settling = isolated(10_000, rootWith([fade]));
    fade.end();
    expect(await settling).toEqual({ timedOut: false });
  });
});

/** A promise that never settles, as a stalled tab's never does. */
const never = () => new Promise(() => {});

describe('withTimeout', () => {
  it('resolves when the promise finishes before the deadline', async () => {
    await expect(
      withTimeout(Promise.resolve('ok'), 1_000, () => 'Timed out.')
    ).resolves.toBe('ok');
  });

  it('rejects as a stall, with a message made when the deadline passes', async () => {
    let step = 'loading';
    const stalled = withTimeout(never(), 20, () => `Timed out ${step}.`);
    step = 'scrolling';
    await expect(stalled).rejects.toThrow('Timed out scrolling.');
    await expect(stalled).rejects.toBeInstanceOf(StallError);
  });

  it("passes on the promise's own failure, which is no stall", async () => {
    const failed = withTimeout(
      Promise.reject(new Error('404')),
      1_000,
      () => 'Timed out.'
    );
    await expect(failed).rejects.toThrow('404');
    await expect(failed).rejects.not.toBeInstanceOf(StallError);
  });
});

describe('trackSteps', () => {
  it('names the step it is on and the time spent there', () => {
    let time = 0;
    const steps = trackSteps(() => time);
    steps.start('loading the page');
    time = 3_000;
    steps.start('scrolling down it');
    time = 120_000;
    expect(steps.describe()).toBe('scrolling down it (117s on that step)');
  });
});

describe('checkInTab', () => {
  const tab = () => {
    const page = { closed: 0, close: async () => void page.closed++ };
    return page;
  };

  it('returns what the visit found and closes the tab', async () => {
    const page = tab();
    const result = await checkInTab(
      { newPage: async () => page },
      async visited => ({ visited }),
      { timeoutMs: 1_000 }
    );
    expect(result.visited).toBe(page);
    expect(page.closed).toBe(1);
  });

  it('names the step that stalled and closes the tab', async () => {
    const page = tab();
    await expect(
      checkInTab(
        { newPage: async () => page },
        (_page, steps) => {
          steps.start('running axe');
          return never();
        },
        { timeoutMs: 20 }
      )
    ).rejects.toThrow(
      /^Timed out after 0\.02s running axe \(0s on that step\)\.$/
    );
    expect(page.closed).toBe(1);
  });

  it('gives up on a tab that never opens', async () => {
    await expect(
      checkInTab({ newPage: never }, async () => {}, { timeoutMs: 20 })
    ).rejects.toThrow('opening a tab');
  });

  it('closes a tab that opens too late, without visiting it', async () => {
    const page = tab();
    let open;
    let visited = false;
    const newPage = () => new Promise(resolve => (open = resolve));
    await expect(
      checkInTab({ newPage }, async () => void (visited = true), {
        timeoutMs: 20,
      })
    ).rejects.toBeInstanceOf(StallError);
    open(page);
    await new Promise(resolve => setTimeout(resolve));
    expect(page.closed).toBe(1);
    expect(visited).toBe(false);
  });

  it("doesn't wait forever for a tab to close", async () => {
    await expect(
      checkInTab(
        { newPage: async () => ({ close: never }) },
        async () => 'ok',
        {
          timeoutMs: 1_000,
          closeTimeoutMs: 20,
        }
      )
    ).resolves.toBe('ok');
  });
});

describe('retryStall', () => {
  const run = async outcomes => {
    const stalls = [];
    let tries = 0;
    const result = await retryStall(
      async () => {
        const outcome = outcomes[tries++];
        if (outcome instanceof Error) throw outcome;
        return outcome;
      },
      error => stalls.push(error.message)
    ).catch(error => error);
    return { result, stalls, tries };
  };

  it('checks a page that answers once, and keeps its violations', async () => {
    const found = { violations: ['label'] };
    expect(await run([found])).toEqual({ result: found, stalls: [], tries: 1 });
  });

  it("reports the first stall and keeps the second try's violations", async () => {
    const found = { violations: ['label'] };
    expect(await run([new StallError('first'), found])).toEqual({
      result: found,
      stalls: ['first'],
      tries: 2,
    });
  });

  it('fails a page that stalls twice', async () => {
    const second = new StallError('second');
    const { result, stalls, tries } = await run([
      new StallError('first'),
      second,
      { violations: [] },
    ]);
    expect(result).toBe(second);
    expect(stalls).toEqual(['first']);
    expect(tries).toBe(2);
  });

  it("doesn't try again after any other failure", async () => {
    const failure = new Error('The server answered 404.');
    expect(await run([failure, { violations: [] }])).toEqual({
      result: failure,
      stalls: [],
      tries: 1,
    });
  });
});

import { useMemo } from 'react';
import root from 'react-shadow';
// What an app with the theme loads: the library's stylesheet, as
// `import '@allxsmith/bestax-bulma/bestax.css'` gives it, and the icons'.
import rawBestaxStyles from '!!raw-loader!@allxsmith/bestax-bulma/dist/bestax.css';
import {
  fontAwesomeStyles,
  supportsConstructableStyleSheets,
} from '@site/src/components/ShadowPreview/shadowStyles';
import { pageToHost } from '@site/src/components/ShadowPreview/hostStyles.mjs';

/**
 * What the page's `<html>` and `<body>` do in an app, on the frame's own box,
 * since neither is in a shadow root.
 */
const PAGE = `
  .theme-page {
    background-color: var(--bulma-body-background-color);
    color: var(--bulma-body-color);
    font-family: var(--bulma-body-family);
    font-size: 1rem;
    line-height: var(--bulma-body-line-height);
    min-height: 100%;
  }
  .theme-page :is(button, input, select, textarea) {
    font-family: inherit;
  }
`;

const base = [pageToHost(rawBestaxStyles), fontAwesomeStyles, PAGE];

let baseSheets = null;

/** One stylesheet of `css`. */
function sheetOf(css) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  return sheet;
}

/**
 * Renders children as a page with a theme on it, in the scheme it's given: a
 * shadow root that stands for the page, loaded with the library's stylesheet
 * and then the theme's own, so the theme applies as it does in an app and
 * nothing of this site's gets in. The library's sheet is parsed once for
 * every frame on the page.
 */
export default function ThemeFrame({ css, scheme, extraStyles, children }) {
  const own = `${pageToHost(css)}\n${extraStyles ?? ''}`;
  const sheets = useMemo(() => {
    if (!supportsConstructableStyleSheets()) return null;
    baseSheets ??= base.map(sheetOf);
    return [...baseSheets, sheetOf(own)];
  }, [own]);
  return (
    <root.div
      mode="open"
      data-theme={scheme}
      style={{ colorScheme: scheme, height: '100%' }}
      styleSheets={sheets ?? undefined}
    >
      {/* Fallback for browsers without constructable stylesheets. */}
      {!sheets &&
        [...base, own].map((text, i) => <style key={i}>{text}</style>)}
      <div className="theme-page">{children}</div>
    </root.div>
  );
}

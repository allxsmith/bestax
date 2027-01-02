import { lazy } from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import { useColorMode } from '@docusaurus/theme-common';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import MountWhenNear from '@site/src/components/MountWhenNear';
import { themePath } from './themes.mjs';
import styles from './styles.module.css';

// The library's stylesheet, the charts and the themes' fonts load once a card
// comes near the viewport, in a chunk of their own.
const ThemePreview = lazy(() => import('./ThemePreview'));

const TITLE = 'Themes';
const DESCRIPTION =
  'Ready-made looks that come with bestax, in light and dark. Put one on with a CSS import or a prop.';

/** A theme's colors as a row of dots, in the reader's scheme. */
function Dots({ swatch }) {
  return (
    <span className={styles.dots} aria-hidden="true">
      {swatch.colors.map((color, i) => (
        <span key={i} style={{ background: color }} />
      ))}
    </span>
  );
}

/**
 * One theme: sample components wearing it, its name and what it looks like.
 * The name's link covers the card. The sample is a picture of the theme
 * rather than something to use, so it's inert, which keeps its controls out
 * of the tab order and away from screen readers.
 */
function ThemeCard({ theme }) {
  const { colorMode } = useColorMode();
  const swatch = theme.swatches[colorMode];
  return (
    <li className={styles.card}>
      <div className={styles.sample} style={{ background: swatch.page }} inert>
        <MountWhenNear className={styles.sampleSlot}>
          <ThemePreview css={theme.css} scheme={colorMode} isCard />
        </MountWhenNear>
      </div>
      <div className={styles.cardBody}>
        <div className={styles.cardHead}>
          <Heading as="h2" className={styles.cardTitle}>
            <Link to={themePath(theme.id)} className={styles.cardLink}>
              {theme.name}
            </Link>
          </Heading>
          <Dots swatch={swatch} />
        </div>
        <p>{theme.line}</p>
        <p className={styles.muted}>Good for {theme.bestFor}.</p>
      </div>
    </li>
  );
}

/** The Themes section's home, at /themes: every theme, on a card. */
export default function ThemesPage({ themes }) {
  return (
    <Layout title={TITLE} description={DESCRIPTION}>
      <main className="container margin-vert--lg">
        <header className={styles.header}>
          <Heading as="h1">{TITLE}</Heading>
          <p className={styles.lead}>{DESCRIPTION}</p>
          <p className={styles.muted}>
            The cards follow this site&rsquo;s light and dark switch. Many of
            the looks come from the <Link to="/templates">templates</Link>. Want
            one of your own?{' '}
            <Link to="/docs/guides/features/themes#roll-your-own">
              Roll your own theme
            </Link>{' '}
            shows how.
          </p>
        </header>
        <ul className={clsx('clean-list', styles.grid)}>
          {themes.map(theme => (
            <ThemeCard key={theme.id} theme={theme} />
          ))}
        </ul>
      </main>
    </Layout>
  );
}

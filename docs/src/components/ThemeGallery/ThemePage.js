import { lazy } from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import CodeBlock from '@theme/CodeBlock';
import InstallLine from '@site/src/components/InstallLine';
import MountWhenNear from '@site/src/components/MountWhenNear';
import Breadcrumbs from '@site/src/components/TemplateGallery/Breadcrumbs';
import {
  THEMES_PATH,
  themeCssPath,
  themeImports,
  themePath,
} from './themes.mjs';
import styles from './styles.module.css';

// Loaded as the preview comes near, as on the section's home.
const ThemePreview = lazy(() => import('./ThemePreview'));

const SCHEMES = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];

/** The theme on a page of components, in each scheme, side by side. */
function Previews({ theme }) {
  return (
    <div
      className={styles.pair}
      // It scrolls sideways on a narrow screen, so the keyboard can reach it.
      tabIndex={0}
      role="group"
      aria-label={`${theme.name} in light and dark`}
    >
      {SCHEMES.map(({ id, label }) => (
        <section
          key={id}
          className={styles.frame}
          style={{ background: theme.swatches[id].page }}
          aria-label={label}
        >
          <MountWhenNear className={styles.frameSlot}>
            <ThemePreview css={theme.css} scheme={id} />
          </MountWhenNear>
        </section>
      ))}
    </div>
  );
}

/** A theme's own page, at /themes/<id>: what it looks like and its code. */
export default function ThemePage({ theme, previous, next }) {
  const file = `${theme.id}.css`;
  const href = useBaseUrl(themeCssPath(theme.id));
  return (
    <Layout
      title={`${theme.name} theme`}
      description={`${theme.line} A ready-made theme for bestax, in light and dark.`}
    >
      <main className="container margin-vert--lg">
        <Breadcrumbs
          items={[{ label: 'Themes', to: THEMES_PATH }, { label: theme.name }]}
        />
        <header className={styles.themeHeader}>
          <Heading as="h1">{theme.name}</Heading>
          <p className={styles.lead}>{theme.line}</p>
          <p className={styles.muted}>
            Good for {theme.bestFor}.
            {theme.origin && (
              <>
                {' '}
                The look comes from the{' '}
                <Link to={theme.origin.path}>{theme.origin.title}</Link>{' '}
                template.
              </>
            )}
          </p>
          <p>
            <Link href="#use-it" className="button button--primary">
              Get the code
            </Link>
          </p>
        </header>
        <Heading as="h2" id="preview" className={styles.sectionTitle}>
          On real components
        </Heading>
        <Previews theme={theme} />
        <Heading as="h2" id="use-it" className={styles.sectionTitle}>
          Use it
        </Heading>
        <ol className={styles.steps}>
          <li>
            <p>Install its fonts:</p>
            <InstallLine command={`add ${theme.packages.join(' ')}`} />
          </li>
          <li>
            <p>
              Save the stylesheet below as <code>{file}</code> beside your
              app&rsquo;s entry file, or{' '}
              <a href={href} download={file} data-noBrokenLinkCheck>
                download it
              </a>
              .
            </p>
            <CodeBlock language="css" title={file} className={styles.code}>
              {theme.css}
            </CodeBlock>
          </li>
          <li>
            <p>Import the fonts and the theme after the library&rsquo;s CSS:</p>
            <CodeBlock language="tsx" title="main.tsx">
              {themeImports(theme)}
            </CodeBlock>
          </li>
        </ol>
        <p>
          The theme follows the reader&rsquo;s system, and{' '}
          <Link to="/docs/api/components/colormodetoggle">ColorModeToggle</Link>{' '}
          lets them pick. For one scheme only, put <code>data-theme</code> on{' '}
          <code>&lt;html&gt;</code>. Each value is a Bulma variable, so change
          any of them, or set one on top with{' '}
          <Link to="/docs/api/helpers/theme">Theme</Link>; the{' '}
          <Link to="/docs/guides/features/css-variables">
            CSS variables guide
          </Link>{' '}
          says what each one does. With a prefixed build, add the prefix to the
          component classes at the end of the file, such as <code>.title</code>,
          and to <code>data-theme</code>, <code>theme-dark</code> and{' '}
          <code>theme-light</code>.
        </p>
        <nav className={styles.pager} aria-label="More themes">
          <Link to={themePath(previous.id)}>← {previous.name}</Link>
          <Link to={THEMES_PATH}>All themes</Link>
          <Link to={themePath(next.id)} className={styles.next}>
            {next.name} →
          </Link>
        </nav>
      </main>
    </Layout>
  );
}

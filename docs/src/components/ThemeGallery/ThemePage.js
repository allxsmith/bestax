import { lazy } from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import CodeBlock from '@theme/CodeBlock';
import Details from '@theme/Details';
import InstallLine from '@site/src/components/InstallLine';
import MountWhenNear from '@site/src/components/MountWhenNear';
import Breadcrumbs from '@site/src/components/TemplateGallery/Breadcrumbs';
import {
  THEMES_PATH,
  themeCssCode,
  themePath,
  themePresetCode,
} from './themes.mjs';
import styles from './styles.module.css';

// Loaded as the preview comes near, as on the section's home.
const ThemePreview = lazy(() => import('./ThemePreview'));

const GUIDE = '/docs/guides/features/themes';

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
        <p>
          {theme.name} comes with bestax-bulma. First install its{' '}
          {theme.fonts.length > 1 ? 'fonts' : 'font'}:
        </p>
        <div className={styles.install}>
          <InstallLine command={`add ${theme.packages.join(' ')}`} />
        </div>
        <p>Then put it on your app in one of two ways.</p>
        <Heading as="h3" id="with-the-stylesheet">
          Import its stylesheet
        </Heading>
        <p>
          Import the theme&rsquo;s CSS after the library&rsquo;s. That&rsquo;s
          all it takes, and it works on pages rendered on a server too.
        </p>
        <CodeBlock language="tsx" title="main.tsx">
          {themeCssCode(theme)}
        </CodeBlock>
        <Heading as="h3" id="with-the-prop">
          Or set it with Theme
        </Heading>
        <p>
          For an app that sets its look in code, hand the theme to{' '}
          <Link to="/docs/api/helpers/theme">Theme</Link>, with no stylesheet of
          its own to import. Your app carries only the theme it imports, and can
          change themes while it runs. It&rsquo;s applied once the app&rsquo;s
          script runs, so a page rendered on a server should import the
          stylesheet instead.
        </p>
        <CodeBlock language="tsx" title="main.tsx">
          {themePresetCode(theme)}
        </CodeBlock>
        <p>
          Either way it follows the reader&rsquo;s system, and{' '}
          <Link to="/docs/api/components/colormodetoggle">ColorModeToggle</Link>{' '}
          lets them pick light or dark. To change a color or two, set it on{' '}
          <Link to="/docs/api/helpers/theme">Theme</Link>, which applies on top.
          The <Link to={GUIDE}>themes guide</Link> has the rest, prefixed builds
          included.
        </p>
        <Heading as="h2" id="roll-your-own" className={styles.sectionTitle}>
          Roll your own
        </Heading>
        <p>
          A theme is a CSS file of Bulma variables.{' '}
          <Link to={`${GUIDE}#roll-your-own`}>Roll your own theme</Link> builds
          one step by step, or start from this one.
        </p>
        <Details summary={<summary>{theme.name}&rsquo;s CSS</summary>}>
          <CodeBlock language="css" className={styles.code}>
            {theme.css}
          </CodeBlock>
        </Details>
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

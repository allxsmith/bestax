import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import ThemedImage from '@theme/ThemedImage';
import { GALLERY } from './paths.mjs';
import Breadcrumbs from './Breadcrumbs';
import styles from './styles.module.css';

const TITLE = 'Blocks and scenes';
const DESCRIPTION =
  'The sections and drawings the templates are built from, each with the templates that use it.';

/** One block or scene: its capture, what it is, and who uses it. */
function Part({ part, kind }) {
  // The capture in the reader's own color mode, when the part has both.
  const light = part.preview?.light ?? part.preview?.dark;
  const dark = part.preview?.dark ?? light;
  return (
    <li className={styles.card}>
      <div className={styles.shot}>
        {light ? (
          <ThemedImage
            sources={{ light: light.src, dark: dark.src }}
            width={light.width}
            height={light.height}
            alt={`${part.title}, shown on its own`}
            loading="lazy"
          />
        ) : (
          <p className={styles.partNoShot}>No capture yet</p>
        )}
      </div>
      <div className={styles.partBody}>
        <Heading as="h3" id={part.slug} className={styles.partTitle}>
          {part.title}
        </Heading>
        <p className={styles.partDescription}>{part.description}</p>
        {part.templates.length ? (
          <p className={styles.partUsedBy}>
            Used by{' '}
            {part.templates.map((template, i) => (
              <span key={template.path}>
                {i > 0 && ', '}
                <Link to={template.path}>{template.title}</Link>
              </span>
            ))}
          </p>
        ) : (
          <p className={styles.partUsedBy}>No template uses this {kind} yet.</p>
        )}
      </div>
    </li>
  );
}

/** A list of parts under its heading, or nothing when there are none. */
function Parts({ id, title, intro, parts, kind }) {
  if (parts.length === 0) return null;
  return (
    <section className={styles.homeSection} aria-labelledby={id}>
      <Heading as="h2" id={id} className={styles.sectionTitle}>
        {title}
      </Heading>
      <p className={styles.intro}>{intro}</p>
      <ul className={clsx('clean-list', styles.grid)}>
        {parts.map(part => (
          <Part key={part.id} part={part} kind={kind} />
        ))}
      </ul>
    </section>
  );
}

/**
 * The blocks and scenes the templates are built from, at /templates/blocks:
 * each one's capture on its own, what it is, and the templates that hold
 * it. A fix to one reaches every template listed under it.
 */
export default function BlocksPage({ blocks, scenes }) {
  return (
    <Layout title={TITLE} description={DESCRIPTION}>
      <main className="container margin-vert--lg">
        <Breadcrumbs
          items={[{ label: 'Templates', to: GALLERY }, { label: TITLE }]}
        />
        <header className={styles.landingHeader}>
          <Heading as="h1">{TITLE}</Heading>
          <p className={styles.intro}>{DESCRIPTION}</p>
        </header>
        <Parts
          id="blocks"
          title="Blocks"
          intro="Sections built only from bestax components, which a template copies into src/blocks/ when it names them."
          parts={blocks}
          kind="block"
        />
        <Parts
          id="scenes"
          title="Scenes"
          intro="Pictures drawn as React components, which a template copies into src/scenes/ when it names them."
          parts={scenes}
          kind="scene"
        />
      </main>
    </Layout>
  );
}

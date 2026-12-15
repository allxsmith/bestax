import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import { GALLERY } from './paths.mjs';
import Breadcrumbs from './Breadcrumbs';
import TemplateBrowser from './TemplateBrowser';
import styles from './styles.module.css';

/**
 * A collection's page, at /templates/collections/<id>: a hand-picked set
 * from templates/collections.json, opening with its intro, then its
 * templates in the grid with every filter.
 */
export default function CollectionPage({
  labels,
  title,
  description,
  intro,
  rows,
}) {
  return (
    <Layout title={title} description={description}>
      <main className="container margin-vert--lg">
        <Breadcrumbs
          items={[{ label: 'Templates', to: GALLERY }, { label: title }]}
        />
        <header className={styles.landingHeader}>
          <p className={styles.eyebrow}>Collection</p>
          <Heading as="h1">{title}</Heading>
          <p className={styles.intro}>{intro}</p>
        </header>
        <TemplateBrowser labels={labels} rows={rows} title="Templates" />
      </main>
    </Layout>
  );
}

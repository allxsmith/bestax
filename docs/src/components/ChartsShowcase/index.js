import { lazy } from 'react';
import Link from '@docusaurus/Link';
import InstallLine from '@site/src/components/InstallLine';
import MountWhenNear from '@site/src/components/MountWhenNear';
import styles from './styles.module.css';

// Recharts and the charts package load only when the section comes near the
// viewport, in a chunk of their own.
const ChartCards = lazy(() => import('./ChartCards'));

/**
 * The homepage's charts section: what @allxsmith/bestax-charts is, three live
 * charts that each switch to their data table, and where to go next.
 */
export default function ChartsShowcase() {
  return (
    <section className={styles.section} aria-labelledby="charts-showcase-title">
      <div className="container">
        <p className={styles.eyebrow}>Charts</p>
        <h2 id="charts-showcase-title" className={styles.heading}>
          Charts in Bulma&rsquo;s colors
        </h2>
        <p className={styles.intro}>
          <code>@allxsmith/bestax-charts</code> draws Recharts&rsquo; charts
          with Bulma&rsquo;s colors. Each one follows <code>Theme</code> and
          dark mode, writes its numbers in your <code>LocaleProvider</code>
          &rsquo;s locale, and comes with a data table a screen reader can read.
          Switch a chart to its table to see it.
        </p>
        <MountWhenNear className={styles.slot}>
          <ChartCards />
        </MountWhenNear>
        <div className={styles.footer}>
          <InstallLine
            className={styles.install}
            command="add @allxsmith/bestax-charts recharts react-is"
          />
          <ul className={styles.links}>
            <li>
              <Link to="/docs/guides/library/charts">
                Read the Charts guide <span aria-hidden="true">→</span>
              </Link>
            </li>
            <li>
              <Link to="/docs/guides/library/charts/gallery">
                See the gallery <span aria-hidden="true">→</span>
              </Link>
            </li>
            <li>
              <Link to="/docs/category/charts">
                Browse the chart API <span aria-hidden="true">→</span>
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

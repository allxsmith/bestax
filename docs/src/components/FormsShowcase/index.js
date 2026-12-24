import { lazy } from 'react';
import Link from '@docusaurus/Link';
import InstallLine from '@site/src/components/InstallLine';
import MountWhenNear from '@site/src/components/MountWhenNear';
import styles from './styles.module.css';

// React Hook Form, zod and the forms package load only when the section comes
// near the viewport, in a chunk of their own.
const SignupDemo = lazy(() => import('./SignupDemo'));

const LINKS = [
  { to: '/docs/guides/library/forms', label: 'Read the Forms guide' },
  { to: '/docs/category/forms', label: 'Browse the forms API' },
];

/**
 * The homepage's forms section: what @allxsmith/bestax-forms is, a live form
 * that validates with zod, and where to go next. The form controls have a
 * section of their own further up, and this one is about validating them.
 */
export default function FormsShowcase() {
  return (
    <section className={styles.section} aria-labelledby="forms-showcase-title">
      <div className="container">
        <div className={styles.layout}>
          <div>
            <p className={styles.eyebrow}>Forms</p>
            <h2 id="forms-showcase-title" className={styles.heading}>
              Validate a form from one schema
            </h2>
            <p className={styles.lede}>
              <code>@allxsmith/bestax-forms</code> binds React Hook Form to
              bestax-bulma&rsquo;s form controls. Write the rules once, with zod
              or any other Standard Schema validator, and give each control its
              field&rsquo;s name. The control shows its own error, and your{' '}
              <code>onSubmit</code> gets values typed from the schema.
            </p>
            <p className={styles.note}>
              Send this form empty to see the errors, then fix it. It stays in
              your browser.
            </p>
            <InstallLine command="add @allxsmith/bestax-forms react-hook-form zod" />
            <ul className={styles.links}>
              {LINKS.map(link => (
                <li key={link.to}>
                  <Link to={link.to}>
                    {link.label} <span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <MountWhenNear className={styles.slot}>
            <SignupDemo />
          </MountWhenNear>
        </div>
      </div>
    </section>
  );
}

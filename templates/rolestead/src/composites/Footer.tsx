import { SiteFooter } from '../blocks/site-footer';
import { SITE } from '../data/jobs';
import { Brand } from './Brand';

export function Footer() {
  return (
    <SiteFooter
      brand={<Brand />}
      about={SITE.blurb}
      columns={[
        {
          title: 'Job seekers',
          items: [
            { label: 'Find jobs', to: '/jobs' },
            { label: 'Companies', to: '/companies' },
            { label: 'Saved jobs', to: '/saved' },
            { label: 'My applications', to: '/applications' },
          ],
        },
        {
          title: 'Employers',
          items: [
            { label: 'Post a job', to: '/post' },
            { label: 'Sign in', to: '/sign-in' },
          ],
        },
        {
          title: 'Get in touch',
          items: [
            {
              label: SITE.email,
              href: `mailto:${SITE.email}`,
              icon: 'envelope',
            },
            { label: SITE.phone, icon: 'phone' },
            { label: SITE.address, icon: 'location-dot' },
          ],
        },
      ]}
      copyright={`© 2026 ${SITE.name}. An invented job board, with invented companies and people.`}
    />
  );
}

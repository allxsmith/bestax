import { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router';
import { Button, Icon, Input, Link, Paragraph } from '@allxsmith/bestax-bulma';
import { ErrorPage } from '../blocks/error-page';
import { ErrorNav } from '../composites/ErrorNav';
import { LinkRows } from '../composites/LinkRows';
import { Probe } from '../composites/Probe';
import { SITE } from '../content';

const PLACES = [
  {
    icon: 'signal',
    title: 'Status',
    text: 'Webhooks are slow in EU West',
    to: '/',
  },
  {
    icon: 'clock-rotate-left',
    title: 'Incident history',
    text: 'Every incident and planned job',
    to: '/history',
  },
  {
    icon: 'screwdriver-wrench',
    title: 'Planned maintenance',
    text: 'What the site shows while we’re down',
    to: '/errors/maintenance',
  },
];

export function NotFound() {
  const navigate = useNavigate();
  // The key of the first page a tab opens, which has nothing to go back to.
  const first = useLocation().key === 'default';
  const [query, setQuery] = useState('');
  const asked = query.trim().toLowerCase();
  const found = PLACES.filter(place =>
    `${place.title} ${place.text}`.toLowerCase().includes(asked)
  );
  return (
    <ErrorPage
      header={<ErrorNav />}
      scene={<Probe palette="night" seed={25} />}
      code="Error 404"
      icon="compass"
      color="primary"
      title="This page drifted out of range"
      text="The link might be broken, or the page has moved. Search for it, or head somewhere we know is there."
      actions={
        <>
          <Button as={RouterLink} to="/" color="primary" size="medium">
            <Icon name="house" />
            <span>Go to the status page</span>
          </Button>
          {!first && (
            <Button size="medium" onClick={() => void navigate(-1)}>
              <Icon name="arrow-left" />
              <span>Go back</span>
            </Button>
          )}
        </>
      }
      foot={
        <>
          Followed a link on our site?{' '}
          <Link href={`mailto:${SITE.support}?subject=Broken%20link`}>
            Tell us it’s broken
          </Link>
          .
        </>
      }
    >
      <Input
        type="search"
        aria-label="Search these pages"
        placeholder="Search these pages"
        iconLeftName="magnifying-glass"
        value={query}
        onChange={event => setQuery(event.target.value)}
      />
      {found.length > 0 && (
        <LinkRows
          label="Places that are there"
          rows={found.map(place => ({
            ...place,
            end: (
              <Link as={RouterLink} to={place.to} aria-label={place.title}>
                <Icon name="chevron-right" size="small" />
              </Link>
            ),
          }))}
        />
      )}
      <Paragraph role="status">
        {found.length === 0 && `Nothing here matches “${query.trim()}”.`}
      </Paragraph>
    </ErrorPage>
  );
}

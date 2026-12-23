import { Link } from 'react-router';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import { FeatureGrid } from '../blocks/feature-grid';
import { Band } from '../blocks/marketing-kit';
import { PageIntro } from '../composites/PageIntro';

const PLACES = [
  {
    icon: 'seedling',
    title: 'Our work',
    text: 'Street trees, Creek Days, schoolyard groves and Tree Keepers.',
    to: '/work',
  },
  {
    icon: 'calendar',
    title: 'Volunteer days',
    text: 'The next days we plant, and the spots left on each.',
    to: '/volunteer',
  },
  {
    icon: 'chart-simple',
    title: 'Impact',
    text: 'What gifts planted this year, and where every dollar went.',
    to: '/impact',
  },
];

export function NotFound() {
  return (
    <>
      <PageIntro
        icon="signs-post"
        crumb="Not found"
        title="This path is overgrown"
        text="The page you’re after isn’t here. It may have moved, or the link may be old."
        actions={
          <>
            <Button as={Link} to="/" color="primary">
              <Icon name="house" />
              <span>Back home</span>
            </Button>
            <Button as={Link} to="/donate">
              <Icon name="heart" />
              <span>Donate</span>
            </Button>
          </>
        }
      />
      <Band>
        <FeatureGrid
          headingLevel="h2"
          features={PLACES.map(({ to, ...place }) => ({
            ...place,
            footer: (
              <Button
                as={Link}
                to={to}
                size="small"
                color="primary"
                isOutlined
                aria-label={`Go there: ${place.title}`}
              >
                <span>Go there</span>
                <Icon name="arrow-right" />
              </Button>
            ),
          }))}
        />
      </Band>
    </>
  );
}

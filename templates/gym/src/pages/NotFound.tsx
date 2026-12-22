import { Link } from 'react-router';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import { FeatureGrid } from '../blocks/feature-grid';
import { Band } from '../blocks/marketing-kit';
import { PageIntro } from '../composites/PageIntro';

const PLACES = [
  {
    icon: 'calendar-week',
    title: 'Timetable',
    text: 'Every class this week, and the spots left in each.',
    to: '/timetable',
  },
  {
    icon: 'id-card',
    title: 'Memberships',
    text: 'Prices, passes and what each one includes.',
    to: '/memberships',
  },
  {
    icon: 'ticket',
    title: 'Free first class',
    text: 'Book any class and tell us it’s your first.',
    to: '/timetable?first=1',
  },
];

export function NotFound() {
  return (
    <>
      <PageIntro
        icon="triangle-exclamation"
        crumb="Not found"
        title="Wrong platform"
        text="This page left without you. The timetable, the memberships and your free class are all still here."
        actions={
          <>
            <Button as={Link} to="/" color="primary">
              <Icon name="house" />
              <span>Back home</span>
            </Button>
            <Button as={Link} to="/timetable" color="white" isOutlined>
              <Icon name="calendar-week" />
              <span>Timetable</span>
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

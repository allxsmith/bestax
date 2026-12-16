import { Link } from 'react-router';
import {
  Button,
  Card,
  EmptyState,
  Icon,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import { Menu as MenuBoard, type MenuTab } from '../blocks/menu';
import { EmberBand } from '../composites/EmberBand';
import { MenuRail } from '../composites/MenuRail';
import { PageIntro } from '../composites/PageIntro';
import { WineList } from '../composites/WineList';
import { BRUNCH, DESSERT, DINNER, DRINKS, MARKS } from '../content';

const TABS: MenuTab[] = [
  {
    value: 'dinner',
    label: 'Dinner',
    icon: 'utensils',
    served: 'Tuesday to Sunday from 5 PM',
    sections: DINNER,
  },
  {
    value: 'brunch',
    label: 'Brunch',
    icon: 'mug-saucer',
    served: 'Saturday and Sunday, 10 AM to 2:30 PM',
    sections: BRUNCH,
  },
  {
    value: 'drinks',
    label: 'Drinks',
    icon: 'wine-glass',
    served: 'Every night, at the bar or the table',
    sections: DRINKS,
    filters: false,
    extra: <WineList />,
  },
  {
    value: 'dessert',
    label: 'Dessert',
    icon: 'ice-cream',
    served: 'Every night, until the kitchen closes',
    sections: DESSERT,
  },
];

export function Menu() {
  return (
    <>
      <EmberBand>
        <PageIntro
          icon="utensils"
          crumb="Menu"
          title="The menu"
          text="It follows what the farms and boats bring in, so it changes a little every week."
          actions={
            <>
              <Button as={Link} to="/reserve" color="primary">
                <Icon name="calendar-check" />
                <span>Book a table</span>
              </Button>
              <Button color="white" isOutlined onClick={() => window.print()}>
                <Icon name="print" />
                <span>Print the menu</span>
              </Button>
            </>
          }
        />
      </EmberBand>
      <MenuBoard
        tabs={TABS}
        marks={MARKS}
        filterBy={['v', 'vg', 'gf']}
        aside={tab => <MenuRail tab={tab} />}
        empty={({ tab, pressed, hidden, clear, show }) => {
          const diets = pressed
            .map(mark => mark.label.toLowerCase())
            .join(' and ');
          return (
            <>
              <Card>
                <Card.Content py="6">
                  <EmptyState
                    icon={<Icon name={pressed[0]?.icon ?? 'filter'} />}
                    title={`Nothing ${diets} on ${tab.label.toLowerCase()} this week`}
                    description={`The kitchen can make a ${diets} plate on request. Ask your server, or say so in the notes when you book.`}
                  >
                    <Button onClick={clear}>
                      <Icon name="filter-circle-xmark" />
                      <span>
                        {pressed.length > 1
                          ? 'Clear the filters'
                          : 'Clear the filter'}
                      </span>
                    </Button>
                    {tab.value !== 'dinner' && (
                      <Button
                        color="primary"
                        isLight
                        onClick={() => show('dinner')}
                      >
                        <Icon name="utensils" />
                        <span>See the dinner menu</span>
                      </Button>
                    )}
                  </EmptyState>
                </Card.Content>
              </Card>
              <Paragraph textAlign="centered" textColor="grey" mt="4">
                {hidden === 1
                  ? `The one dish on this menu is hidden by the ${pressed.length > 1 ? 'filters' : 'filter'}.`
                  : `All ${hidden} dishes on this menu are hidden by the ${pressed.length > 1 ? 'filters' : 'filter'}.`}
              </Paragraph>
            </>
          );
        }}
      />
    </>
  );
}

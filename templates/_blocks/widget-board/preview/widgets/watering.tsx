import { Button, Paragraph, Tag, Title } from '@allxsmith/bestax-bulma';
import { useState } from 'react';
import {
  choice,
  defineWidget,
  number,
  WidgetCorner,
} from '../blocks/widget-board';

const BEDS = [
  { value: 'squash', label: 'Squash bed' },
  { value: 'beans', label: 'Bean rows' },
  { value: 'herbs', label: 'Herb corner' },
];

export const watering = defineWidget({
  id: 'watering',
  name: 'Watering',
  about: 'Runs the tap on one bed for a while.',
  icon: 'droplet',
  sizes: ['wide', 'small', 'tall', 'large'],
  settings: {
    bed: choice('Bed', BEDS, 'squash'),
    minutes: number('Minutes', 10, { min: 1, max: 60 }),
  },
  title: ({ bed }) => BEDS.find(one => one.value === bed)?.label ?? 'Watering',
  component: function Watering({ settings }) {
    const [isOn, setIsOn] = useState(false);
    return (
      <>
        <WidgetCorner>
          <Tag isRounded>{isOn ? 'On' : 'Off'}</Tag>
        </WidgetCorner>
        <Title as="p" textSize="3" mb="1">
          {settings.minutes} min
        </Title>
        <Paragraph textSize="7" mb="3">
          Last watered Tuesday
        </Paragraph>
        <Button
          size="small"
          alignSelf="flex-start"
          onClick={() => setIsOn(!isOn)}
        >
          {isOn ? 'Stop' : 'Water it now'}
        </Button>
      </>
    );
  },
});

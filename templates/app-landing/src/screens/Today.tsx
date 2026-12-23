import {
  Avatar,
  Box,
  Flex,
  Icon,
  Paragraph,
  RingProgress,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import type { Tone } from '../types';
import { Label, Note, Pill, PlantDot, ScreenHead, TabBar } from './parts';

const PLANTS: {
  name: string;
  kind: string;
  icon: string;
  tone: Tone;
  task: string;
  taskTone?: Tone;
  isDone?: boolean;
}[] = [
  {
    name: 'Marlo',
    kind: 'Monstera',
    icon: 'leaf',
    tone: 'success',
    task: 'Water 10 oz',
    taskTone: 'info',
  },
  { name: 'Pip', kind: 'Pothos', icon: 'seedling', tone: 'info', task: 'Mist' },
  {
    name: 'Olive',
    kind: 'Fiddle-leaf fig',
    icon: 'spa',
    tone: 'warning',
    task: 'Turn',
    taskTone: 'success',
  },
  {
    name: 'Sid',
    kind: 'Snake plant',
    icon: 'clover',
    tone: 'link',
    task: 'Water 5 oz',
    taskTone: 'info',
    isDone: true,
  },
];

/** The app's first screen: what today's plants need. */
export function TodayScreen() {
  return (
    <>
      <Paragraph textSize="7" textColor="grey" px="4">
        Tuesday, March 3
      </Paragraph>
      <ScreenHead
        title="Morning, June"
        end={<Avatar name="June Lowry" size="32x32" color="primary" />}
      />
      <Box
        shadow="shadowless"
        bgColor="primary"
        backgroundColorShade="soft"
        mx="4"
        mb="2"
        p="3"
        display="flex"
        alignItems="center"
        gap="2"
      >
        <RingProgress
          label="Done today"
          value={1}
          max={4}
          color="primary"
          size="small"
        >
          <Strong textSize="7">1/4</Strong>
        </RingProgress>
        <div>
          <Strong display="block">3 plants need you</Strong>
          <Span textSize="7" className="rain-tinted">
            About 4 minutes today
          </Span>
        </div>
      </Box>
      <Note tone="info" icon="cloud-rain">
        <Strong>Rain at 4 PM.</Strong> The balcony pots can skip today.
      </Note>
      <Label>Today</Label>
      {PLANTS.map(plant => (
        <Flex key={plant.name} alignItems="center" gap="1" px="4" py="1">
          <PlantDot icon={plant.icon} tone={plant.tone} />
          <div className="rain-grow">
            <Strong
              display="block"
              className={plant.isDone ? 'rain-done' : undefined}
            >
              {plant.name}
            </Strong>
            <Span textSize="7" textColor="grey">
              {plant.kind}
            </Span>
          </div>
          <Pill tone={plant.taskTone}>{plant.task}</Pill>
          <Icon
            name={plant.isDone ? 'circle-check' : 'circle'}
            variant={plant.isDone ? 'solid' : 'regular'}
            textColor={plant.isDone ? 'primary' : 'grey-light'}
          />
        </Flex>
      ))}
      <TabBar active="Today" />
    </>
  );
}

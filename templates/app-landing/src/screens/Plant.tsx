import {
  Button,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  Progress,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import type { Tone } from '../types';
import { Label, Pill, PlantDot, ScreenHead } from './parts';

const RHYTHM = [
  { label: 'Water', value: 'every 8 d' },
  { label: 'Last', value: '6 d ago' },
  { label: 'Next', value: 'Thursday' },
];

const LOG: { icon: string; text: string; date: string; tone: Tone }[] = [
  { icon: 'droplet', text: 'Watered, 10 oz', date: 'Feb 25', tone: 'info' },
  { icon: 'rotate', text: 'Turned a quarter', date: 'Feb 20', tone: 'link' },
  { icon: 'star', text: 'New leaf unfurled', date: 'Feb 14', tone: 'success' },
  { icon: 'flask', text: 'Fed, half strength', date: 'Feb 1', tone: 'warning' },
];

/** One plant's page: how it's doing, and everything done for it. */
export function PlantScreen() {
  return (
    <>
      <Flex justifyContent="space-between" px="4" mb="3">
        <Span textColor="primary" colorShade="on-scheme" textSize="7">
          <Icon name="chevron-left" size="small" /> Plants
        </Span>
        <Icon name="ellipsis" size="small" textColor="grey" />
      </Flex>
      <Flex alignItems="center" pl="4">
        <PlantDot icon="spa" tone="warning" isLarge />
        <div className="rain-grow">
          <ScreenHead title="Olive" text="Fiddle-leaf fig, bedroom" />
        </div>
      </Flex>
      <Flex gap="1" px="4" mb="3">
        <Pill tone="warning" icon="sun">
          Bright, indirect
        </Pill>
        <Pill icon="paw">Keep from pets</Pill>
      </Flex>
      <Columns
        isMobile
        gap="0"
        mx="4"
        mt="0"
        mb="4"
        className="rain-card rain-thirds"
      >
        {RHYTHM.map(({ label, value }) => (
          <Column key={label} px="0" py="2" textAlign="centered">
            <Span display="block" textSize="7" textColor="grey">
              {label}
            </Span>
            <Strong textSize="7">{value}</Strong>
          </Column>
        ))}
      </Columns>
      <Flex justifyContent="space-between" px="4" mb="1" textSize="7">
        <Strong>Soil moisture</Strong>
        <Span textColor="grey">38%</Span>
      </Flex>
      <div className="rain-inset">
        <Progress
          aria-label="Soil moisture"
          value={38}
          max={100}
          color="info"
          size="small"
        />
      </div>
      <Label>Care log</Label>
      {LOG.map(({ icon, text, date, tone }) => (
        <Flex key={text} alignItems="center" gap="1" px="4" py="1">
          <Icon
            name={icon}
            textSize="7"
            radius="rounded"
            bgColor={tone}
            textColor={tone}
            colorShade="invert"
          />
          <Paragraph className="rain-grow" textSize="7">
            <Strong textWeight="medium">{text}</Strong>
          </Paragraph>
          <Span textSize="7" textColor="grey">
            {date}
          </Span>
        </Flex>
      ))}
      <Flex mt="auto" px="4" pb="5">
        <Button color="primary" isFullwidth>
          <Icon name="plus" />
          <span>Log care</span>
        </Button>
      </Flex>
    </>
  );
}

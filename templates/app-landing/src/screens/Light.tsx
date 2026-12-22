import {
  Button,
  Flex,
  Icon,
  Paragraph,
  RingProgress,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { Pill, ScreenHead, TabBar } from './parts';

/** The light meter: a reading, and the plants that suit it. */
export function LightScreen() {
  return (
    <>
      <ScreenHead
        title="Light meter"
        text="Hold your phone where the plant will sit."
      />
      <Flex flexDirection="column" alignItems="center" mb="3">
        <RingProgress
          className="rain-meter"
          label="Light"
          isMeter
          value={1850}
          max={3000}
          aria-valuetext="1,850 lux"
          color="info"
          size="large"
          isRounded
        >
          <Title as="p" textSize="4" textWeight="bold" mb="0">
            1,850
          </Title>
          <Span textSize="7" textColor="grey">
            lux
          </Span>
        </RingProgress>
        <Flex mt="3">
          <Pill tone="success" icon="sun">
            Bright, indirect
          </Pill>
        </Flex>
        <Paragraph textSize="7" textColor="grey" mt="1">
          East window, 3 ft back
        </Paragraph>
      </Flex>
      <div className="rain-card rain-inset">
        <Strong textSize="7">Happy here</Strong>
        <Flex gap="0.5" flexWrap="wrap" mt="1" mb="2">
          {['Pothos', 'Monstera', 'Calathea', 'Peace lily'].map(plant => (
            <Pill key={plant} tone="success" icon="check">
              {plant}
            </Pill>
          ))}
        </Flex>
        <Strong textSize="7">Too dim for</Strong>
        <Flex gap="0.5" flexWrap="wrap" mt="1">
          {['Cacti', 'Bird of paradise'].map(plant => (
            <Pill key={plant} icon="xmark">
              {plant}
            </Pill>
          ))}
        </Flex>
      </div>
      <Flex px="4" mt="3">
        <Button color="primary" isFullwidth>
          <Icon name="location-dot" />
          <span>Save this spot</span>
        </Button>
      </Flex>
      <TabBar active="Light" />
    </>
  );
}

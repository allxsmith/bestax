import {
  Avatar,
  Box,
  Button,
  Flex,
  Icon,
  Paragraph,
  Section,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { PhoneFrame } from './blocks/device-frame';

/** A small screen of the kind an app shows: who it's for, a list, a button. */
const Screen = () => (
  <>
    <Flex justifyContent="space-between" alignItems="center" px="5" mb="4">
      <Title as="p" textSize="4" textWeight="bold" mb="0">
        Morning, June
      </Title>
      <Avatar name="June Lowry" size="32x32" color="primary" />
    </Flex>
    {['Water Marlo', 'Mist Pip', 'Feed Olive'].map(task => (
      <Box key={task} mx="4" mb="3" p="3">
        <Flex gap="2" alignItems="center">
          <Icon name="seedling" textColor="primary" colorShade="on-scheme" />
          <div>
            <Strong>{task}</Strong>
            <Paragraph textSize="7">Before noon</Paragraph>
          </div>
        </Flex>
      </Box>
    ))}
    <Flex mt="auto" px="4" pb="6">
      <Button color="primary" isFullwidth>
        Done for today
      </Button>
    </Flex>
  </>
);

// Three widths of one screen, which looks the same in each.
export default function App() {
  return (
    <Section>
      <Flex gap="6" flexWrap="wrap" alignItems="flex-end">
        <PhoneFrame label="An app's list for the day, large" width={320}>
          <Screen />
        </PhoneFrame>
        <PhoneFrame label="An app's list for the day">
          <Screen />
        </PhoneFrame>
        <PhoneFrame label="An app's list for the day, small" width={180}>
          <Screen />
        </PhoneFrame>
      </Flex>
    </Section>
  );
}

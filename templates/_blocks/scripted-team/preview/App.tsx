import '@allxsmith/bestax-ai/bestax-ai.css';
import {
  Button,
  Column,
  Columns,
  Container,
  Flex,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { TeamProvider, createTeam, marrowby } from './blocks/scripted-team';
import { CallLanes } from './CallLanes';
import { TeamWindow } from './TeamWindow';

// The block on its own. Two windows of one browser share a visit, and here
// they sit side by side on one page, each with a team of its own, joined the
// way two real windows are. At #casey and #guest the page is one of them.
const ONLY = { '#casey': 'casey', '#guest': 'rowan' }[window.location.hash];

const ALONE = ONLY !== undefined;

// The page's own window, and the one beside it.
const mine = createTeam({ script: marrowby, me: ONLY ?? 'casey' });
const beside = ALONE
  ? undefined
  : createTeam({ script: marrowby, me: 'rowan' });

export default function App() {
  return (
    <TeamProvider team={mine}>
      <Section>
        <Container>
          <Title as="h1" size="4" mb="2">
            Scripted team
          </Title>
          <Flex
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap="3"
            mb="5"
          >
            <Paragraph>
              Write to a channel, and someone in it answers. Pause the team, and
              it all waits for you.
            </Paragraph>
            {!ALONE && (
              <Button
                as="a"
                size="small"
                href="#guest"
                target="_blank"
                rel="noopener"
              >
                Open the guest in a new window
              </Button>
            )}
          </Flex>
          <Columns>
            <Column sizeDesktop={ALONE ? 'full' : 'half'}>
              <TeamWindow />
            </Column>
            {beside && (
              <Column sizeDesktop="half">
                <TeamProvider team={beside}>
                  <TeamWindow />
                </TeamProvider>
              </Column>
            )}
          </Columns>
          <CallLanes />
        </Container>
      </Section>
    </TeamProvider>
  );
}

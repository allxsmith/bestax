import { Link, useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { useSession } from '../blocks/auth-kit';
import { NightPanel } from '../composites/NightPanel.tsx';
import { NEXT } from '../data/content.ts';
import { fullMonthDay, longDay } from '../data/dates.ts';
import { NEXT_SEASON, TOWNS, homeOf } from '../data/league.ts';
import { useRegistrations } from '../store.ts';

/** What the page shows when it's opened with nothing sent from this browser. */
const SAMPLE = {
  first: 'Iris',
  last: 'Ellery',
  town: 'kettle-bend',
  program: 'U12',
  pay: 'rink',
  total: 430,
};

/** The page a sent registration lands on: whose it is, and what happens next. */
export function Registered() {
  const session = useSession();
  const [params] = useSearchParams();
  const saved = useRegistrations(session?.user.id);
  const registration =
    saved.find(one => one.child === params.get('player')) ??
    saved[saved.length - 1] ??
    SAMPLE;
  const town = TOWNS.find(one => one.id === registration.town) ?? TOWNS[0];
  const steps = [
    [
      'person-skating',
      'Evaluation skate',
      `${longDay(NEXT.evaluation)}, 9:00 AM at ${homeOf(town)}.${
        registration.pay === 'rink'
          ? ` Bring the fee of $${registration.total} to the office window.`
          : ''
      }`,
    ],
    [
      'envelope-open-text',
      'Team placement',
      `An email from the team manager by ${fullMonthDay(NEXT.placement)}.`,
    ],
    [
      'list-check',
      'Gear check',
      'Helmet with a full cage, neck guard, mouth guard. The checklist is in the email.',
    ],
  ];
  return (
    <Section>
      <Container>
        <Columns isCentered>
          <Column sizeTablet="10" sizeDesktop="7">
            <Box p="0" overflow="clipped">
              <NightPanel p="6" textAlign="centered">
                <Icon
                  name="check"
                  size="large"
                  textSize="4"
                  radius="rounded"
                  bgColor="success"
                  textColor="success"
                  colorShade="invert"
                />
                <Title as="h1" textSize="2" textColor="white" mt="4" mb="2">
                  {registration.first} is registered
                </Title>
                <Paragraph>
                  {registration.program} for {NEXT_SEASON}, in {town.name}.
                </Paragraph>
              </NightPanel>
              <Block p="5" mb="0">
                <Paragraph textAlign="centered" mb="5">
                  A receipt is on its way to {session?.user.email}. You can
                  change anything on the form from Your family until the
                  evaluation skate.
                </Paragraph>
                {steps.map(([icon, title, text], s) => (
                  <Box
                    key={title}
                    shadow="shadowless"
                    bgColor="scheme-main-bis"
                    p="4"
                    mb="3"
                  >
                    <Flex gap="3">
                      <PaleTag color="primary" isRounded aria-hidden>
                        {s + 1}
                      </PaleTag>
                      <Block mb="0">
                        <IconText
                          display="inline-flex"
                          flexWrap="nowrap"
                          textWeight="semibold"
                          iconProps={{ name: icon, textColor: 'grey' }}
                        >
                          {title}
                        </IconText>
                        <Paragraph textSize="7">{text}</Paragraph>
                      </Block>
                    </Flex>
                  </Box>
                ))}
                <Buttons isCentered mt="5" mb="0">
                  <Button as={Link} to="/family" color="primary">
                    <Icon name="house-user" />
                    <span>Your family</span>
                  </Button>
                  <Button as={Link} to="/register?player=new">
                    <Icon name="user-plus" />
                    <span>Register another child</span>
                  </Button>
                </Buttons>
              </Block>
            </Box>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

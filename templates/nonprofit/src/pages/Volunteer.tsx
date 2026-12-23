import { Link, useSearchParams } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Card,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  Title,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { IconRow } from '../composites/IconRow';
import { PageIntro } from '../composites/PageIntro';
import { softly, ToneTile } from '../composites/Tones';
import { VolunteerDays } from '../composites/VolunteerDays';
import { EXPECT, PROGRAMS, PROGRAM_KEYS } from '../content';

/** The next volunteer days. `?kind=creek` in the address keeps one program's. */
export function Volunteer() {
  const [params, setParams] = useSearchParams();
  const kind = PROGRAM_KEYS.find(key => key === params.get('kind'));
  const show = (next?: string) =>
    setParams(next ? { kind: next } : {}, {
      replace: true,
      preventScrollReset: true,
    });
  return (
    <>
      <PageIntro
        icon="hand-holding-heart"
        crumb="Volunteer"
        title="Volunteer days"
        text="A crew lead, a spade and a Saturday morning. No experience needed: gloves, tools, boots and lunch are on us."
        aside={
          <Box mb="0">
            <Flex alignItems="center" gap="1.5">
              <ToneTile name="people-group" />
              <div>
                <Title as="p" textSize="4" textWeight="bold" mb="0">
                  3,900
                </Title>
                <Paragraph>neighbors this year</Paragraph>
              </div>
            </Flex>
          </Box>
        }
      />
      <Band>
        <Columns isDesktop gap="5">
          <Column>
            <Buttons role="group" aria-label="Kinds of volunteer day" mb="4">
              <ToggleButton
                size="small"
                isRounded
                color="primary"
                pressed={!kind}
                onPressedChange={() => show()}
              >
                Every day
              </ToggleButton>
              {PROGRAM_KEYS.map(key => (
                <ToggleButton
                  key={key}
                  size="small"
                  isRounded
                  color="primary"
                  pressed={kind === key}
                  onPressedChange={on => show(on ? key : undefined)}
                >
                  <Icon name={PROGRAMS[key].icon} size="small" />
                  <span>{PROGRAMS[key].day}</span>
                </ToggleButton>
              ))}
            </Buttons>
            <VolunteerDays kind={kind} />
            <Paragraph textAlign="centered" mt="5">
              More days are added on the first of each month.
            </Paragraph>
          </Column>
          <Column sizeDesktop="4">
            <Card mb="5">
              <Card.Content>
                <Title as="h2" textSize="5" textWeight="semibold" mb="4">
                  What to expect
                </Title>
                <Flex flexDirection="column" gap="1.5">
                  {EXPECT.map(([icon, text]) => (
                    <IconRow key={text} icon={icon} text={text} />
                  ))}
                </Flex>
              </Card.Content>
            </Card>
            <Box shadow="shadowless" {...softly('primary')}>
              <Title
                as="h2"
                textSize="5"
                textWeight="semibold"
                textColor="inherit"
                mb="2"
              >
                Bringing a group?
              </Title>
              <Paragraph mb="4">
                Teams, classes and clubs of up to forty get a Creek Day of their
                own.
              </Paragraph>
              <Button
                as={Link}
                to="/about?about=group#message"
                color="primary"
                size="small"
              >
                <Icon name="envelope" />
                <span>Plan a group day</span>
              </Button>
            </Box>
          </Column>
        </Columns>
      </Band>
    </>
  );
}

import { Link as RouterLink, useLocation } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  DescriptionList,
  Icon,
  Section,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { NextSteps } from '../composites/NextSteps';
import { Lead, SectionTitle } from '../composites/Type';
import { SAMPLE_BRIEF, type Brief } from '../content';

/** The day two working days on, as "Thursday, 18 December". */
function replyBy(from: Date) {
  const day = new Date(from);
  for (let left = 2; left > 0;) {
    day.setDate(day.getDate() + 1);
    if (day.getDay() !== 0 && day.getDay() !== 6) left -= 1;
  }
  return day.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

const NEXT = [
  {
    icon: 'envelope-open-text',
    title: 'We read it together',
    text: 'Monday’s studio meeting, with the whole team.',
  },
  {
    icon: 'video',
    title: 'An intro call',
    text: 'Mira suggests three times when she replies.',
  },
  {
    icon: 'file-signature',
    title: 'A proposal',
    text: 'Scope and a fixed estimate, a week after the call.',
  },
];

/**
 * The page after the brief is sent, with the brief the form handed it. A
 * visitor who opens the address directly sees a sample brief, so the page
 * always has something to show.
 */
export function Sent() {
  const state = useLocation().state as {
    brief?: Brief;
    sentAt?: number;
  } | null;
  const brief = state?.brief ?? SAMPLE_BRIEF;
  // Counted from the sending, so a reload days later promises the same day.
  const by = replyBy(state?.sentAt ? new Date(state.sentAt) : new Date());
  const first = brief.name.split(' ')[0];
  return (
    <Section>
      <Container py="5">
        <Columns isCentered>
          <Column sizeDesktop="9">
            <Box shadow="shadowless" p="0" textAlign="centered">
              <Icon
                name="circle-check"
                size="large"
                textSize="2"
                radius="rounded"
                bgColor="success"
                backgroundColorShade="soft"
                textColor="success"
                colorShade="on-scheme"
                p="5"
              />
              <Box shadow="shadowless" p="0" mt="5" mb="0">
                <SectionTitle as="h1">
                  Thanks, {first}. Your brief is with us.
                </SectionTitle>
              </Box>
              <Lead mt="3">
                We’ll reply to{' '}
                {/* A long address breaks, which no helper sets. */}
                <Span style={{ overflowWrap: 'anywhere' }}>
                  {brief.email}
                </Span>{' '}
                by <Strong>{by}</Strong>. A copy of what you sent is on its way
                to you now.
              </Lead>
            </Box>
            <Columns mt="5">
              <Column sizeTablet="half">
                <Box fullHeight mb="0">
                  <Title as="h2" textSize="5" mb="4">
                    What you sent
                  </Title>
                  <DescriptionList orientation="horizontal" hasDividers>
                    {brief.company && (
                      <DescriptionList.Item
                        label="Company"
                        value={brief.company}
                      />
                    )}
                    <DescriptionList.Item
                      label="You need"
                      value={brief.needs.join(', ')}
                    />
                    <DescriptionList.Item label="Budget" value={brief.budget} />
                    <DescriptionList.Item label="Start" value={brief.start} />
                    {brief.launch && (
                      <DescriptionList.Item
                        label="Launch"
                        value={brief.launch}
                      />
                    )}
                    <DescriptionList.Item
                      label="About"
                      value={
                        <span style={{ overflowWrap: 'anywhere' }}>
                          {brief.about}
                        </span>
                      }
                    />
                    {brief.files.length > 0 && (
                      <DescriptionList.Item
                        label={brief.files.length === 1 ? 'File' : 'Files'}
                        value={
                          <span style={{ overflowWrap: 'anywhere' }}>
                            {brief.files.join(', ')}
                          </span>
                        }
                      />
                    )}
                  </DescriptionList>
                </Box>
              </Column>
              <Column sizeTablet="half">
                <NextSteps steps={NEXT} />
              </Column>
            </Columns>
            <Buttons isCentered mt="6">
              <Button
                as={RouterLink}
                to="/work"
                color="primary"
                size="medium"
                isRounded
              >
                <span>Look through our work</span>
                <Icon name="arrow-right" />
              </Button>
              <Button as={RouterLink} to="/studio" size="medium" isRounded>
                Meet the studio
              </Button>
            </Buttons>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

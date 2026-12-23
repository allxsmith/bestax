import { useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Column,
  Columns,
  Flex,
  Icon,
  Link as TextLink,
  Title,
} from '@allxsmith/bestax-bulma';
import { ContactForm } from '../blocks/contact-form';
import { Band } from '../blocks/marketing-kit';
import { Mark } from '../composites/Mark';
import { Note } from '../composites/Note';
import { PageHead } from '../composites/PageHead';
import { PersonLine } from '../composites/PersonLine';
import { SCHOOL } from '../content';

const TOPICS = [
  { value: 'visit', title: 'A visit or a tour' },
  { value: 'care', title: 'Before and after care' },
  { value: 'lunch', title: 'Lunch and the cafeteria' },
  { value: 'records', title: 'Records and forms' },
  { value: 'other', title: 'Something else' },
];

// Your server's request goes here. This one sends nothing.
const send = () => new Promise<void>(resolve => setTimeout(resolve, 600));

const LINES = [
  { icon: 'location-dot', text: SCHOOL.address },
  { icon: 'phone', text: SCHOOL.phone, href: SCHOOL.phoneHref },
  {
    icon: 'user-clock',
    text: `Attendance ${SCHOOL.attendance}`,
    href: SCHOOL.attendanceHref,
  },
  { icon: 'envelope', text: SCHOOL.email, href: `mailto:${SCHOOL.email}` },
  { icon: 'clock', text: '7:45 AM to 3:30 PM on school days' },
];

export function Contact() {
  const [params] = useSearchParams();
  const asked = params.get('topic') ?? '';
  const topic = TOPICS.some(({ value }) => value === asked) ? asked : '';
  return (
    <>
      <PageHead
        title="Contact us"
        icon="envelope"
        text="Call, write or stop by the front office. For an absence, the attendance line is fastest."
      />
      <Band aria-label="Write to us">
        <Columns isDesktop gap="5">
          <Column>
            <Block mb="5">
              <Note
                icon="user-clock"
                title="Reporting an absence?"
                tone="warning"
              >
                Call the attendance line, {SCHOOL.attendance}, before 9 AM so
                the teacher knows before the bell.
              </Note>
            </Block>
            <ContactForm
              heading={
                <Title as="h2" textSize="4" mb="0">
                  Send a message
                </Title>
              }
              topic={{ label: 'What’s it about?', options: TOPICS }}
              initial={{ topic }}
              onSend={send}
              sent={{
                title: 'Message sent',
                text: ({ email }) =>
                  `Thanks. The office reads every message, and writes back to ${email} within a school day.`,
                action: { label: 'Write another', icon: 'rotate-left' },
              }}
            />
          </Column>
          <Column sizeDesktop="4">
            <Box>
              <Flex alignItems="center" gap="2" mb="4">
                <Mark size={40} />
                <Title as="h2" textSize="5" mb="0">
                  Front office
                </Title>
              </Flex>
              <Flex flexDirection="column" gap="2">
                {LINES.map(line => (
                  <Flex key={line.icon} gap="2">
                    <Icon
                      name={line.icon}
                      textColor="primary"
                      colorShade="on-scheme"
                    />
                    {line.href ? (
                      <TextLink href={line.href}>{line.text}</TextLink>
                    ) : (
                      <span>{line.text}</span>
                    )}
                  </Flex>
                ))}
              </Flex>
            </Box>
            <Box>
              <Title as="h2" textSize="5" mb="4">
                Who to ask
              </Title>
              <Flex flexDirection="column" gap="2">
                <PersonLine
                  name="Ms. Junie Halvorsen"
                  line="Enrollment and records"
                />
                <PersonLine
                  name="Mr. Ansel Brightwater"
                  line="Health and medicine"
                />
                <PersonLine
                  name="Ms. Lucia Brennan"
                  line="Before and after care"
                />
                <PersonLine name="Mr. Samuel Tran" line="Lunch and allergies" />
              </Flex>
            </Box>
          </Column>
        </Columns>
      </Band>
    </>
  );
}

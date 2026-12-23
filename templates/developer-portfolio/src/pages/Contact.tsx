import { useSearchParams } from 'react-router';
import {
  Column,
  Columns,
  Container,
  CopyButton,
  Flex,
  Paragraph,
  Progress,
  Section,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { ContactForm } from '../blocks/contact-form';
import { IconTile } from '../blocks/marketing-kit';
import { SectionBox } from '../blocks/section-box';
import { PageBand } from '../composites/PageBand';
import { useFormStart } from '../composites/useFormStart';
import { useTitle } from '../composites/useTitle';
import { SITE, SLOTS } from '../content';

const TOPIC = {
  label: 'What’s it about?',
  style: 'cards' as const,
  required: true,
  options: [
    {
      value: 'work',
      icon: 'briefcase',
      title: 'Contract work',
      text: 'Build speed, releases or tooling',
    },
    {
      value: 'talk',
      icon: 'microphone',
      title: 'A talk or workshop',
      text: 'Conferences and team days',
    },
    {
      value: 'project',
      icon: 'code-branch',
      title: 'One of my projects',
      text: 'Questions, bugs or ideas',
    },
    {
      value: 'hello',
      icon: 'hand',
      title: 'Just saying hello',
      text: 'Always welcome',
    },
  ],
};

/** The form, the ways round it, and when there's room for work. */
export function Contact() {
  useTitle('Contact');
  const [params] = useSearchParams();
  const topic = params.get('topic') ?? 'work';
  const form = useFormStart(topic, { topic });
  return (
    <>
      <PageBand
        icon="paper-plane"
        path="~/contact"
        title="Get in touch"
        text="Contract work, a talk, a question about one of my projects, or just hello. I reply within two days."
      />
      <Section>
        <Container>
          <Columns isDesktop gap="6">
            <Column sizeDesktop="7">
              {/* Nothing is sent: hand `values` to your own server here. */}
              <div onInput={form.onInput}>
                <ContactForm
                  key={form.key}
                  topic={TOPIC}
                  initial={form.start}
                  onSend={async () => {
                    await new Promise(done => setTimeout(done, 700));
                    form.onSent();
                  }}
                  heading={
                    <Title as="h2" textSize="4">
                      Send a message
                    </Title>
                  }
                  labels={{ name: 'Name' }}
                  wording={{
                    name: 'Tell me your name.',
                    email: 'I need an address to answer you.',
                    emailShape:
                      'That address is missing something. It should look like you@example.com.',
                    topic: 'Pick the closest one.',
                    message: 'A sentence or two is plenty.',
                  }}
                  optIn="Send me a copy of this message"
                  foot="Only I read these. No lists, no tracking."
                  sent={{
                    title: ({ name }) =>
                      `Thanks, ${name.trim().split(/\s+/)[0]}. It’s on its way.`,
                    text: ({ email, optIn }) =>
                      `I read every message myself and reply within two days. ${
                        optIn
                          ? `A copy goes to ${email}.`
                          : `I’ll write to ${email}.`
                      }`,
                    action: {
                      label: 'Back to the projects',
                      icon: 'arrow-left',
                      to: '/projects',
                    },
                  }}
                />
              </div>
            </Column>
            <Column>
              <SectionBox
                mb="5"
                title="Other ways to reach me"
                icon="address-card"
              >
                <Flex alignItems="center" flexWrap="wrap" gap="3" mb="4">
                  <IconTile name="envelope" />
                  <Paragraph mb="0" mr="auto">
                    Email
                    <Strong display="block">{SITE.email}</Strong>
                  </Paragraph>
                  <CopyButton
                    value={SITE.email}
                    labels={{ copy: 'Copy the address' }}
                  />
                </Flex>
                <Flex alignItems="center" gap="3">
                  <IconTile name="clock" />
                  <Paragraph mb="0">
                    Time zone
                    <Strong display="block">{SITE.hours}</Strong>
                  </Paragraph>
                </Flex>
              </SectionBox>
              <SectionBox
                mb="5"
                title="Availability"
                icon="calendar"
                note="Two contract slots in 2027."
              >
                {SLOTS.map(({ when, open }) => (
                  <div key={when}>
                    <Flex
                      justifyContent="space-between"
                      alignItems="center"
                      mb="2"
                    >
                      <span>{when}</span>
                      <Tag color={open ? 'success' : undefined}>
                        {open ? 'Open' : 'Booked'}
                      </Tag>
                    </Flex>
                    <Progress
                      color="primary"
                      size="small"
                      value={open ? 0 : 100}
                      max={100}
                      mb="4"
                      aria-label={`${when}: ${open ? 'open' : 'booked'}`}
                    />
                  </div>
                ))}
              </SectionBox>
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}

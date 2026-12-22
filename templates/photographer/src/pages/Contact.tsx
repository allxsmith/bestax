import { useSearchParams } from 'react-router';
import {
  Block,
  Column,
  Columns,
  Container,
  CopyButton,
  Flex,
  Paragraph,
  Section,
  Strong,
} from '@allxsmith/bestax-bulma';
import { ContactForm } from '../blocks/contact-form';
import { IconTile } from '../blocks/marketing-kit';
import { PhotoBox } from '../composites/PhotoArt';
import { useFormStart } from '../composites/useFormStart';
import { useTitle } from '../composites/useTitle';
import { PageHead } from '../composites/Words';
import { SITE, photoCalled } from '../content';

const TOPICS = [
  {
    value: 'print',
    icon: 'image',
    title: 'A print',
    text: 'Sizes, framing and proofs',
  },
  {
    value: 'commission',
    icon: 'briefcase',
    title: 'A commission',
    text: 'A place, a brief, a date',
  },
  {
    value: 'workshop',
    icon: 'moon',
    title: 'A workshop',
    text: 'Places and private groups',
  },
  {
    value: 'license',
    icon: 'file-contract',
    title: 'Licensing',
    text: 'Books, editorial and web',
  },
];

/** The form, opened on what a print or a workshop asked about (`?topic=&about=`). */
export function Contact() {
  useTitle('Contact');
  const [params] = useSearchParams();
  const topic = params.get('topic') ?? 'print';
  const about = params.get('about');
  const form = useFormStart(`${topic}-${about}`, {
    topic,
    message: about ? `I’d like to ask about ${about}.` : '',
  });
  return (
    <>
      <PageHead
        over="Contact"
        title="Let’s talk"
        text="Prints, commissions, workshops or licensing. I read every message myself, usually within two days."
      />
      <Section>
        <Container>
          <Columns isDesktop gap="6">
            <Column sizeDesktop="7">
              {/* Nothing is sent: hand the values to your own server in `onSend`. */}
              <div onInput={form.onInput}>
                <ContactForm
                  key={form.key}
                  topic={{
                    label: 'What can I help with?',
                    style: 'cards',
                    required: true,
                    options: TOPICS,
                  }}
                  initial={form.start}
                  fields={[
                    {
                      name: 'date',
                      label: 'When would you like it?',
                      kind: 'date',
                      icon: 'calendar',
                      required: ['commission'],
                      notPast: true,
                    },
                  ]}
                  labels={{ message: 'Your message' }}
                  wording={{
                    name: 'Tell me your name.',
                    email: 'I need somewhere to reply.',
                    date: 'Commissions need a date, even a rough one.',
                    message: 'A sentence or two is plenty.',
                  }}
                  optIn="Add me to Letters from the field, a few emails a year"
                  submit={{ label: 'Send', icon: 'paper-plane' }}
                  onSend={async () => {
                    await new Promise(done => setTimeout(done, 700));
                    form.onSent();
                  }}
                  sent={{
                    title: ({ name }) =>
                      `Thank you, ${name.trim().split(/\s+/)[0]}.`,
                    text: ({ email }) =>
                      `Your note is with me. I’ll write back to ${email} within two days.`,
                    action: {
                      label: 'Back to the work',
                      icon: 'arrow-left',
                      to: '/work',
                    },
                  }}
                />
              </div>
            </Column>
            <Column>
              <PhotoBox
                drawing={photoCalled('Low-tide moon')}
                label="Low-tide moon"
                shape="landscape"
              />
              <Block mt="5">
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
                  <IconTile name="location-dot" />
                  <Paragraph mb="0">
                    Studio
                    <Strong display="block">
                      Skerry Point, by appointment
                    </Strong>
                  </Paragraph>
                </Flex>
              </Block>
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}

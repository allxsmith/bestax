import { useSearchParams } from 'react-router';
import {
  Block,
  Card,
  Column,
  Columns,
  Flex,
  Icon,
  Link,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { ContactForm } from '../blocks/contact-form';
import { Band } from '../blocks/marketing-kit';
import { BusyChart } from '../composites/BusyChart';
import { HoursCard } from '../composites/HoursCard';
import { IconRow } from '../composites/IconRow';
import { PageIntro } from '../composites/PageIntro';
import { AMENITIES, CLUB, COACHES, GETTING_HERE, TOPICS } from '../content';

const firstName = (name: string) => name.trim().split(/\s+/)[0];

/** Getting here, the hours and what's inside, beside a message to the desk. */
export function Visit() {
  const [params] = useSearchParams();
  const about = params.get('about') ?? '';
  const coach = COACHES.find(one => one.id === params.get('coach'));
  return (
    <>
      <PageIntro
        icon="location-dot"
        crumb="Visit"
        title="Visit us"
        text="The old rail shed at 400 Depot Street, two minutes from the Depot Street tram stop. Drop in any time we’re open."
      />
      <Band tone="muted">
        <Columns isDesktop gap="5">
          <Column sizeDesktop="7">
            <Card mb="5">
              <Card.Content>
                <Title as="h2" textSize="5" textWeight="semibold" mb="4">
                  Getting here
                </Title>
                <Columns isMultiline>
                  {GETTING_HERE.map(([icon, title, text]) => (
                    <Column key={title} sizeTablet="half">
                      <IconRow icon={icon} title={title} text={text} />
                    </Column>
                  ))}
                </Columns>
              </Card.Content>
            </Card>
            <HoursCard />
            <Card>
              <Card.Content>
                <Title as="h2" textSize="5" textWeight="semibold" mb="4">
                  In the shed
                </Title>
                <Columns isMultiline>
                  {AMENITIES.map(([icon, text]) => (
                    <Column key={text} sizeTablet="half">
                      <Flex alignItems="center" gap="1.5">
                        <Icon
                          name={icon}
                          textColor="primary"
                          colorShade="on-scheme"
                        />
                        <span>{text}</span>
                      </Flex>
                    </Column>
                  ))}
                </Columns>
              </Card.Content>
            </Card>
          </Column>
          <Column>
            <Block id="message">
              <ContactForm
                // A coach's link opens the form anew with their words in it.
                key={`${about}-${coach?.id}`}
                heading={
                  <>
                    <Title as="h2" textSize="5" textWeight="semibold" mb="2">
                      Ask us anything
                    </Title>
                    <Paragraph mb="4">
                      The desk replies by the next evening.
                    </Paragraph>
                  </>
                }
                topic={{
                  label: 'About',
                  options: TOPICS,
                  style: 'select',
                  placeholder: 'Pick a topic',
                  required: true,
                }}
                initial={{
                  topic: TOPICS.some(({ value }) => value === about)
                    ? about
                    : '',
                  message: coach
                    ? `I’d like a one-to-one with ${coach.name}. `
                    : '',
                }}
                isWide
                // A demo: a real site sends the message to its desk here.
                onSend={() => undefined}
                sent={{
                  title: 'Message sent',
                  text: values =>
                    `Thanks, ${firstName(values.name)}. The desk answers every message by the next evening, usually sooner.`,
                  action: { label: 'Send another', icon: 'rotate-left' },
                  level: 'h2',
                }}
              />
            </Block>
            <Card>
              <Card.Content>
                <Paragraph mb="2">
                  <Icon name="phone" />{' '}
                  <Link
                    href={CLUB.phoneHref}
                    textColor="primary"
                    colorShade="on-scheme"
                  >
                    {CLUB.phone}
                  </Link>
                </Paragraph>
                <Paragraph>
                  <Icon name="envelope" />{' '}
                  <Link
                    href={`mailto:${CLUB.email}`}
                    textColor="primary"
                    colorShade="on-scheme"
                  >
                    {CLUB.email}
                  </Link>
                </Paragraph>
              </Card.Content>
            </Card>
          </Column>
        </Columns>
      </Band>
      <Band>
        <BusyChart />
      </Band>
    </>
  );
}

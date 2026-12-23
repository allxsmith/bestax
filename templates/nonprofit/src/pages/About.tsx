import { useSearchParams } from 'react-router';
import {
  Block,
  Card,
  Column,
  Columns,
  Flex,
  Link,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { ContactForm } from '../blocks/contact-form';
import { FeatureGrid } from '../blocks/feature-grid';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { TeamGrid } from '../blocks/team-grid';
import { GroveArt } from '../composites/GroveArt';
import { IconRow } from '../composites/IconRow';
import { PageIntro } from '../composites/PageIntro';
import { BOARD, ORG, PROMISES, STAFF, TOPICS } from '../content';

const firstName = (name: string) => name.trim().split(/\s+/)[0];

const AVATAR = {
  color: 'success',
  shade: 'soft',
  textColor: 'success',
  textShade: 'bold',
} as const;

/** Where Rootward came from, who runs it, and a message to the office. */
export function About() {
  const [params] = useSearchParams();
  const about = params.get('about') ?? '';
  return (
    <>
      <PageIntro
        icon="circle-info"
        crumb="About"
        title="About Rootward"
        text="Started by twelve neighbors with borrowed spades in 2014. Still run by neighbors, with four staff and a lot of thermoses."
      />
      <Band aria-labelledby="story-title">
        <Columns isVCentered isDesktop gap="6">
          <Column>
            <SectionHead
              id="story-title"
              icon="book-open"
              eyebrow="Our story"
              title="It started with one flooded street"
              align="left"
            />
            <Paragraph mb="4">
              Mill Lane flooded three springs running. The creek had lost its
              trees, and the street had never had any. Hollis Grant knocked on
              doors until twelve neighbors agreed to plant forty saplings on one
              Saturday in April.
            </Paragraph>
            <Paragraph>
              Twelve years on, Rootward has planted more than eighteen thousand
              trees, brought six miles of Linnet Creek’s bank back to willow and
              sedge, and planted a grove at fourteen schools. The kingfishers
              came back this year.
            </Paragraph>
          </Column>
          <Column>
            <GroveArt seed={3} />
          </Column>
        </Columns>
      </Band>
      <Band tone="muted" aria-labelledby="promises-title">
        <SectionHead
          id="promises-title"
          icon="compass"
          eyebrow="What we hold to"
          title="Three promises"
        />
        <FeatureGrid features={PROMISES} />
      </Band>
      <Band id="people" aria-labelledby="people-title">
        <SectionHead
          id="people-title"
          icon="user-group"
          eyebrow="People"
          title="Staff and board"
        />
        <Block mb="6">
          <TeamGrid
            align="center"
            surface="card"
            avatarSize={64}
            columns={{ mobile: 1, tablet: 2, desktop: 4 }}
            people={STAFF.map(person => ({
              ...person,
              roleColor: 'success' as const,
              avatar: AVATAR,
            }))}
          />
        </Block>
        <TeamGrid
          layout="compact"
          columns={{ mobile: 1, tablet: 2, desktop: 4 }}
          heading="Board of directors, all volunteers"
          headingAs="h3"
          nameAs="h4"
          people={BOARD.map(person => ({ ...person, avatar: AVATAR }))}
        />
      </Band>
      <Band tone="muted">
        <Columns isDesktop gap="5">
          <Column sizeDesktop="5">
            <Card>
              <Card.Content>
                <Title as="h2" textSize="5" textWeight="semibold" mb="4">
                  Get in touch
                </Title>
                <Flex flexDirection="column" gap="1.5">
                  <IconRow
                    icon="location-dot"
                    title={ORG.place}
                    text={ORG.address}
                  />
                  <IconRow
                    icon="phone"
                    text={
                      <Link
                        href={ORG.phoneHref}
                        textColor="primary"
                        colorShade="on-scheme"
                      >
                        {ORG.phone}
                      </Link>
                    }
                  />
                  <IconRow
                    icon="envelope"
                    text={
                      <Link
                        href={`mailto:${ORG.email}`}
                        textColor="primary"
                        colorShade="on-scheme"
                      >
                        {ORG.email}
                      </Link>
                    }
                  />
                  <IconRow
                    icon="clock"
                    text="Office open Tuesday to Friday, 10 AM to 4 PM"
                  />
                </Flex>
              </Card.Content>
            </Card>
          </Column>
          <Column id="message">
            <ContactForm
              // A link that names a topic opens the form anew on it.
              key={about}
              heading={
                <>
                  <Title as="h2" textSize="5" textWeight="semibold" mb="2">
                    Write to us
                  </Title>
                  <Paragraph mb="4">
                    Ask for a tree, a grove or a day for your group. Pedro
                    answers within two working days.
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
                topic: TOPICS.some(({ value }) => value === about) ? about : '',
              }}
              isWide
              // A demo: a real site sends the message to its office here.
              onSend={() => undefined}
              sent={{
                title: 'Message sent',
                text: values =>
                  `Thank you, ${firstName(values.name)}. Pedro will write back within two working days.`,
                action: { label: 'Send another', icon: 'rotate-left' },
                level: 'h2',
              }}
            />
          </Column>
        </Columns>
      </Band>
    </>
  );
}

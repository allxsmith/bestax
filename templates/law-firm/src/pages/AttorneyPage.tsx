import type { ReactNode } from 'react';
import { Link as RouterLink, useParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Center,
  Column,
  Columns,
  Container,
  DescriptionList,
  Icon,
  Link,
  Media,
  Paragraph,
  Section,
  Span,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { ConsultButton } from '../composites/ConsultButton';
import { ConsultCta } from '../composites/ConsultCta';
import { TrailBar } from '../composites/PageBand';
import { ArrowLink, Eyebrow, Lead } from '../composites/Type';
import { saveContactCard } from '../contactCard';
import {
  INSIGHTS,
  OFFICES,
  areaOf,
  attorneyOf,
  emailOf,
  type Attorney,
} from '../content';
import { NotFound } from './NotFound';

/** One way to reach them: an icon, what it is, and the line itself. */
function Reach({
  icon,
  label,
  children,
}: {
  icon: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <Media mb="3">
      <Media.Left mr="3">
        <Icon name={icon} textColor="warning" colorShade="bold" />
      </Media.Left>
      {/* An address too long for the box breaks, which no helper sets. */}
      <Media.Content style={{ overflowWrap: 'anywhere' }}>
        <Span display="block" textSize="7" textColor="grey">
          {label}
        </Span>
        {children}
      </Media.Content>
    </Media>
  );
}

/** Beside the words: large initials, how to reach them, and their contact card. */
function Beside({ person }: { person: Attorney }) {
  const office = OFFICES.find(({ name }) => name === person.office)!;
  const initials = person.name
    .split(' ')
    .map(word => word[0])
    .join('');
  return (
    <>
      {/* Half the column's width on a phone, where the square would fill the screen. */}
      <Columns isMobile>
        <Column sizeMobile="5" sizeTablet="full">
          <Box
            hasShadow={false}
            bgColor="primary"
            backgroundColorShade="15"
            radius="large"
            aspectRatio="1by1"
            p="0"
            aria-hidden="true"
          >
            <Center fullHeight>
              <Title as="p" textSize="1" textColor="warning" mb="0">
                {initials}
              </Title>
            </Center>
          </Box>
        </Column>
      </Columns>
      <Box className="is-bordered" hasShadow={false}>
        <Reach icon="phone" label="Direct line">
          <Link href={`tel:+1555014${person.line}`} textColor="inherit">
            (555) 014-{person.line}
          </Link>
        </Reach>
        <Reach icon="envelope" label="Email">
          <Link href={`mailto:${emailOf(person)}`} textColor="inherit">
            {/* A narrow column breaks the address after its @. */}
            {emailOf(person).replace(/@.*/, '@')}
            <wbr />
            {emailOf(person).replace(/.*@/, '')}
          </Link>
        </Reach>
        <Reach icon="location-dot" label={`${office.name} office`}>
          {office.street}, {office.city}
        </Reach>
        <Block mt="5" mb="2">
          <ConsultButton isFullwidth />
        </Block>
        <Button isFullwidth onClick={() => saveContactCard(person)}>
          <Icon name="address-card" />
          <span>Save contact card</span>
        </Button>
      </Box>
    </>
  );
}

/** What they've written, or where to find the rest when they've written nothing. */
function Written({ person }: { person: Attorney }) {
  const first = person.name.split(' ')[0];
  const written = INSIGHTS.filter(insight => insight.author === person.slug);
  return (
    <>
      <Title as="h2" textSize="4">
        Written by {first}
      </Title>
      {written.length === 0 && (
        <Paragraph mb="3">
          Nothing yet. Our other attorneys have been busier.
        </Paragraph>
      )}
      {written.map(insight => (
        <Block key={insight.slug} mb="4">
          <Title as="h3" textSize="5" mb="1">
            <Link
              as={RouterLink}
              to={`/insights/${insight.slug}`}
              textColor="inherit"
            >
              {insight.title}
            </Link>
          </Title>
          <Paragraph textSize="7" textColor="grey">
            {insight.date} · {insight.minutes} min read
          </Paragraph>
        </Block>
      ))}
      <ArrowLink to="/insights">All insights</ArrowLink>
    </>
  );
}

export function AttorneyPage() {
  const { slug = '' } = useParams();
  const person = attorneyOf(slug);
  if (!person) return <NotFound />;
  return (
    <>
      <TrailBar
        crumbs={[
          { label: 'Attorneys', to: '/attorneys' },
          { label: person.name },
        ]}
      />
      <Section>
        <Container>
          <Columns gap="6">
            <Column sizeTablet="4" sizeDesktop="3">
              <Beside person={person} />
            </Column>
            <Column>
              <Eyebrow>{person.title}</Eyebrow>
              <Title as="h1" textSize="1" textSizeMobile="2">
                {person.name}
              </Title>
              <Tags>
                {person.areas.map(area => (
                  <Tag
                    key={area}
                    size="medium"
                    backgroundColor="warning"
                    backgroundColorShade="soft"
                  >
                    <Icon
                      name={areaOf(area).icon}
                      size="small"
                      mr="1"
                      textColor="warning"
                      colorShade="bold"
                    />
                    <Span textColor="warning" colorShade="bold">
                      {areaOf(area).title}
                    </Span>
                  </Tag>
                ))}
                <Tag size="medium">
                  <Icon name="language" size="small" mr="1" />
                  <span>{person.languages.join(', ')}</span>
                </Tag>
              </Tags>
              <Block mt="5" mb="6">
                {person.bio.map(text => (
                  <Lead key={text} mb="4">
                    {text}
                  </Lead>
                ))}
              </Block>
              <Columns isDesktop gap="6">
                <Column sizeDesktop="half">
                  <Title as="h2" textSize="4">
                    Background
                  </Title>
                  <DescriptionList hasDividers>
                    <DescriptionList.Item
                      label="Education"
                      value={person.education}
                    />
                    <DescriptionList.Item
                      label="Admitted"
                      value={person.admitted}
                    />
                    <DescriptionList.Item
                      label="Memberships"
                      value={person.memberships}
                    />
                  </DescriptionList>
                </Column>
                <Column sizeDesktop="half">
                  <Written person={person} />
                </Column>
              </Columns>
            </Column>
          </Columns>
        </Container>
      </Section>
      <ConsultCta />
    </>
  );
}

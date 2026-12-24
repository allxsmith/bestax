import { useState } from 'react';
import {
  Link as RouterLink,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Container,
  EmptyState,
  Flex,
  Icon,
  Paragraph,
  Section,
  Select,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band, Face, Heading, PriceList, bookPath } from '../composites/Parts';
import { Times } from '../composites/Times';
import { daysIn } from '../composites/daysIn';
import { DAYS, longDay, relativeDay, time } from '../data/dates';
import { PEOPLE, SERVICES, type Person } from '../data/salon';
import { slotsOn, useSalon } from '../data/store';

/** One of the team: who they are, what they do, and their next open days. */
export function Stylist() {
  const { personId } = useParams();
  const person = PEOPLE.find(each => each.id === personId);
  if (!person)
    return (
      <Band muted>
        <Box>
          <EmptyState
            icon="user"
            titleAs="h1"
            title="Nobody here by that name"
            description="They may have moved on. Here's who is in."
          >
            <Button as={RouterLink} to="/team" color="primary">
              The team
            </Button>
          </EmptyState>
        </Box>
      </Band>
    );
  // Another person's page starts over, with nothing picked.
  return <Profile key={person.id} person={person} />;
}

function Profile({ person }: { person: Person }) {
  const salon = useSalon();
  const theirs = SERVICES.filter(service => service.by.includes(person.id));
  return (
    <>
      <Section bgColor="primary" backgroundColorShade="soft">
        <Container>
          <Flex gap="5" alignItems="center" flexWrap="wrap">
            <Face person={person} size="128x128" />
            <Block flexGrow="1" mb="0">
              <RouterLink to="/team">The team</RouterLink>
              <Title as="h1" textSize="1" textSizeMobile="2" mb="1">
                {person.name}
              </Title>
              <Paragraph textSize="5">
                {person.role}, {daysIn(salon, person.id)}
              </Paragraph>
            </Block>
            <Button
              as={RouterLink}
              to={bookPath(theirs[0], { with: person.id })}
              color="primary"
              size="medium"
            >
              <Icon name="calendar-check" />
              <span>Book with {person.first}</span>
            </Button>
          </Flex>
        </Container>
      </Section>
      <Band>
        <Columns isDesktop gap="6">
          <Column>
            <Heading>Hello</Heading>
            <Paragraph textSize="5" mb="4">
              {person.hello}
            </Paragraph>
            <Tags mb="6">
              {person.known.map(each => (
                <Tag key={each} isRounded size="medium">
                  {each}
                </Tag>
              ))}
            </Tags>
            <Heading>What I do</Heading>
            <Block mb="6">
              <PriceList services={theirs} person={person} />
            </Block>
            <Heading>What people say</Heading>
            <Columns>
              {person.said.map(({ text, who }) => (
                <Column key={who}>
                  <Box className="salon-fill">
                    <blockquote>
                      <Title as="p" textSize="5" mb="3">
                        "{text}"
                      </Title>
                    </blockquote>
                    <Paragraph textSize="7" textColor="grey">
                      {who}
                    </Paragraph>
                  </Box>
                </Column>
              ))}
            </Columns>
          </Column>
          <Column sizeDesktop="5">
            <OpenTimes person={person} />
          </Column>
        </Columns>
      </Band>
    </>
  );
}

/** Their next days with room, each a grid of times for the service picked. */
function OpenTimes({ person }: { person: Person }) {
  const salon = useSalon();
  const navigate = useNavigate();
  const theirs = SERVICES.filter(service => service.by.includes(person.id));
  // The team page's link names the service whose first time it gives.
  const [params] = useSearchParams();
  const [service, setService] = useState(
    () => theirs.find(each => each.id === params.get('service')) ?? theirs[0]
  );
  const [picked, setPicked] = useState<{ day: string; at: number } | null>(
    null
  );
  const [shown, setShown] = useState(2);
  const days = DAYS.map(day => ({
    day,
    list: slotsOn(salon, person.id, day, service.slots),
  })).filter(({ list }) => list.some(slot => slot.open));
  const still =
    picked &&
    days.some(
      ({ day, list }) =>
        day === picked.day &&
        list.some(slot => slot.at === picked.at && slot.open)
    )
      ? picked
      : null;
  return (
    <Box>
      <Heading small>Open times</Heading>
      <Select
        label="For"
        isFullwidth
        value={service.id}
        onChange={event => {
          setService(theirs.find(s => s.id === event.target.value)!);
          setPicked(null);
        }}
      >
        {theirs.map(each => (
          <option key={each.id} value={each.id}>
            {each.name}
          </option>
        ))}
      </Select>
      {days.slice(0, shown).map(({ day, list }) => (
        <Block key={day} mb="5">
          <Title as="h3" textSize="5" mb="3">
            {longDay(day)}
          </Title>
          <Times
            label={`${person.name}, ${longDay(day)}`}
            day={day}
            list={list}
            slots={service.slots}
            at={still?.day === day ? still.at : null}
            onPick={at => setPicked({ day, at })}
            narrow
          />
        </Block>
      ))}
      {!days.length && (
        <Paragraph mb="4">Nothing is open in the next three weeks.</Paragraph>
      )}
      {still && (
        <Button
          color="primary"
          isFullwidth
          mb="3"
          onClick={() =>
            void navigate(
              `/book/confirm?${new URLSearchParams({
                service: service.id,
                who: person.id,
                day: still.day,
                at: String(still.at),
              })}`
            )
          }
        >
          Book {relativeDay(still.day)}, {time(still.at)}
        </Button>
      )}
      {shown < days.length && (
        <Button isFullwidth onClick={() => setShown(shown + 2)}>
          See more days
        </Button>
      )}
    </Box>
  );
}

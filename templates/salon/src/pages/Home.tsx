import { Link as RouterLink } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Cell,
  Column,
  Columns,
  Flex,
  Grid,
  Icon,
  Paragraph,
  Rate,
  Section,
  Span,
  Strong,
  Table,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import {
  Band,
  Face,
  Heading,
  Line,
  PriceList,
  bookPath,
} from '../composites/Parts';
import { daysIn } from '../composites/daysIn';
import {
  NOW,
  TODAY,
  WEEKDAYS,
  fromIso,
  longDay,
  relativeDay,
  time,
} from '../data/dates';
import { PEOPLE, SALON, SERVICES, type Opening } from '../data/salon';
import { firstOpen, isIn, useSalon } from '../data/store';
import { SpaStones } from '../scenes/spa-stones';

/** The service each person's first open time is looked up for. */
const USUAL: Record<string, string> = {
  maren: 'cut-and-finish',
  bastian: 'cut-and-finish',
  odalys: 'cut-and-finish',
  junia: 'fern-facial',
  cosmo: 'warm-stone-massage',
};

const words = (hours: Opening) =>
  hours.open ? `${time(hours.from)} to ${time(hours.to)}` : 'Closed';

export function Home() {
  const salon = useSalon();
  const today = fromIso(TODAY).getDay();
  const nowOpen =
    salon.hours[today].open &&
    NOW >= salon.hours[today].from &&
    NOW < salon.hours[today].to;
  return (
    <>
      <Section pb="5" textAlign="centered">
        <Columns isCentered>
          <Column sizeDesktop="8" sizeWidescreen="7">
            <Title
              as="h1"
              textSize="1"
              textSizeMobile="2"
              mb="4"
              style={{ textWrap: 'balance' }}
            >
              Good hair, and an hour of quiet.
            </Title>
            <Paragraph textSize="5" mb="5">
              Cuts, color, massage and facials under one roof in {SALON.town}.
              See every open time and take the one you want.
            </Paragraph>
            <Buttons isCentered>
              <Button as={RouterLink} to="/book" color="primary" size="medium">
                <Icon name="calendar-check" />
                <span>Book a visit</span>
              </Button>
              <Button as={RouterLink} to="/#services" size="medium">
                See prices
              </Button>
            </Buttons>
          </Column>
        </Columns>
      </Section>
      <OpenToday />
      <Band id="services" labelledBy="services-title">
        <Heading id="services-title">Services and prices</Heading>
        <Paragraph textSize="5" mb="5">
          What you see is what you pay. Every cut comes with a wash.
        </Paragraph>
        <Columns isDesktop>
          <Column>
            <Box>
              <Title as="h3" textSize="4" mb="3">
                Hair
              </Title>
              <PriceList services={SERVICES.filter(s => s.kind === 'hair')} />
            </Box>
          </Column>
          <Column>
            <Box>
              <Title as="h3" textSize="4" mb="3">
                Spa
              </Title>
              <PriceList services={SERVICES.filter(s => s.kind === 'spa')} />
            </Box>
          </Column>
        </Columns>
      </Band>
      <Band muted labelledBy="team-title">
        <Flex
          justifyContent="space-between"
          alignItems="baseline"
          flexWrap="wrap"
          mb="4"
        >
          <Heading id="team-title">Who you'll see</Heading>
          <RouterLink to="/team">The whole team</RouterLink>
        </Flex>
        <Grid minCol={6} gap="4">
          {PEOPLE.map(person => (
            <Cell key={person.id}>
              <Box textAlign="centered" className="salon-fill" mb="0">
                <Flex justifyContent="center" mb="3">
                  <Face person={person} size="96x96" />
                </Flex>
                <Paragraph textWeight="semibold">
                  <RouterLink to={`/team/${person.id}`}>
                    {person.name}
                  </RouterLink>
                </Paragraph>
                <Paragraph textSize="7">{person.role}</Paragraph>
                <Paragraph textSize="7" textColor="grey">
                  {daysIn(salon, person.id)}
                </Paragraph>
              </Box>
            </Cell>
          ))}
        </Grid>
      </Band>
      <Band>
        <Columns isDesktop>
          <Column>
            <Box className="salon-fill">
              <Heading>Give someone an afternoon</Heading>
              <Paragraph mb="4">
                Any amount from $25, good for anything here and never out of
                date. We email it on the day you pick.
              </Paragraph>
              <Button as={RouterLink} to="/gift-cards" color="primary">
                <Icon name="gift" />
                <span>Choose a gift card</span>
              </Button>
            </Box>
          </Column>
          <Column>
            <Box className="salon-fill">
              <Rate value={5} disabled aria-label="5 out of 5 stars" mb="3" />
              <blockquote>
                <Title as="p" textSize="4" mb="3">
                  "I moved my appointment from the bus, and Odalys had my curls
                  sorted by five."
                </Title>
              </blockquote>
              <Paragraph textSize="7" textColor="grey">
                Beatrix L., a regular
              </Paragraph>
            </Box>
          </Column>
        </Columns>
      </Band>
      <Band muted id="visit-us" labelledBy="visit-title">
        <Columns isDesktop gap="6">
          <Column>
            <Heading id="visit-title">Visit us</Heading>
            <Flex flexDirection="column" gap="3">
              <Line icon="location-dot">
                {SALON.street}, {SALON.town}, over the bookshop. There is an
                elevator.
              </Line>
              <Line icon="phone">
                <a href={`tel:${SALON.tel}`}>{SALON.phone}</a>
              </Line>
              <Line icon="envelope">
                <a href={`mailto:${SALON.email}`}>{SALON.email}</a>
              </Line>
              <Line icon="square-parking">
                Two hours free behind the building.
              </Line>
            </Flex>
          </Column>
          <Column>
            <Table isFullwidth aria-label="Opening hours">
              <tbody>
                {salon.hours.map((hours, day) => (
                  <tr key={WEEKDAYS[day]}>
                    <th scope="row">
                      {WEEKDAYS[day]}
                      {day === today &&
                        (nowOpen ? (
                          <PaleTag color="success" ml="2">
                            Open now
                          </PaleTag>
                        ) : (
                          <Tag ml="2">Today</Tag>
                        ))}
                    </th>
                    <td
                      className="has-text-right"
                      style={{ whiteSpace: 'nowrap' }}
                    >
                      {words(hours)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Column>
        </Columns>
      </Band>
    </>
  );
}

/** The picture, and over its foot the first time each of the team has. */
function OpenToday() {
  const salon = useSalon();
  return (
    <Band labelledBy="open-title">
      <Box
        p="0"
        mb="0"
        shadow="shadowless"
        radius="large"
        className="salon-picture"
      >
        <SpaStones fit="cover" still />
      </Box>
      <Box className="salon-lap" mx="4" mb="0">
        <Flex alignItems="baseline" flexWrap="wrap" gap="2" mb="4">
          <Title as="h2" id="open-title" textSize="4" mb="0">
            First open
          </Title>
          <Span textSize="7" textColor="grey">
            {longDay(TODAY)}. The next time each of us has.
          </Span>
        </Flex>
        <Grid minCol={5} gap="3">
          {PEOPLE.map(person => {
            const service = SERVICES.find(s => s.id === USUAL[person.id])!;
            const first = firstOpen(salon, [person], service.slots);
            return (
              <Cell key={person.id}>
                <Flex alignItems="center" gap="2" mb="2">
                  <Face person={person} size="32x32" />
                  <span>
                    <Strong display="block">{person.first}</Strong>
                    <Span display="block" textSize="7" textColor="grey">
                      {isIn(salon, person.id, TODAY)
                        ? service.name
                        : 'Not in today'}
                    </Span>
                  </span>
                </Flex>
                {first ? (
                  <Button
                    as={RouterLink}
                    to={bookPath(service, {
                      with: person.id,
                      day: first.day,
                      at: String(first.at),
                    })}
                    color="primary"
                    size="small"
                    isFullwidth
                    aria-label={`${relativeDay(first.day)} at ${time(first.at)}, ${service.name} with ${person.first}`}
                  >
                    {first.day === TODAY
                      ? time(first.at)
                      : `${relativeDay(first.day)}, ${time(first.at)}`}
                  </Button>
                ) : (
                  <Paragraph textSize="7">Fully booked</Paragraph>
                )}
              </Cell>
            );
          })}
        </Grid>
      </Box>
    </Band>
  );
}

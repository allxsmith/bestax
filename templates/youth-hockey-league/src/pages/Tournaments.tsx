import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Container,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Section,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { PageHead } from '../composites/PageHead.tsx';
import { TOURNAMENTS, type Tournament } from '../data/content.ts';
import {
  dateTile,
  daySpan,
  fromToday,
  fullMonthDay,
  monthTag,
} from '../data/dates.ts';
import { SEASON } from '../data/league.ts';

/** Where a tournament stands, as its card's Tag. */
function State({ tournament }: { tournament: Tournament }) {
  switch (tournament.state) {
    case 'next':
      return <Tag color="warning">{fromToday(tournament.first)}</Tag>;
    case 'later':
      return (
        <Tag color="primary" isLight>
          Season finale
        </Tag>
      );
    case 'fun':
      return (
        <Tag color="success" isLight>
          Just for fun
        </Tag>
      );
    default:
      return (
        <Tag>
          <Icon name="check" size="small" />
          <span>Played</span>
        </Tag>
      );
  }
}

export function Tournaments() {
  return (
    <Section>
      <Container>
        <PageHead
          eyebrow={SEASON}
          icon="trophy"
          title="Tournaments"
          text="The league's own weekends of hockey, between and after the regular season."
        />
        {TOURNAMENTS.map(tournament => {
          const next = tournament.state === 'next';
          const one = tournament.first.getTime() === tournament.last.getTime();
          return (
            <Box key={tournament.id} role="article">
              <Flex alignItems="center" flexWrap="wrap" gap="5">
                <Box
                  shadow="shadowless"
                  bgColor={next ? 'primary' : 'scheme-main-ter'}
                  textColor={next ? 'white' : undefined}
                  textAlign="centered"
                  px="3"
                  py="3"
                  mb="0"
                  flexShrink="0"
                  style={{ width: '6.5rem' }}
                >
                  <Paragraph textSize="7" textWeight="semibold" aria-hidden>
                    {monthTag(tournament.first)}
                  </Paragraph>
                  <Title
                    as="p"
                    textSize="4"
                    mb="0"
                    textColor={next ? 'white' : undefined}
                    aria-hidden
                  >
                    {dateTile(tournament.first, tournament.last)}
                  </Title>
                </Box>
                <Block mb="0" flexGrow="1" flexShrink="1">
                  <Flex alignItems="center" flexWrap="wrap" gap="2" mb="1">
                    <Title as="h2" textSize="4" mb="0">
                      <Link to={`/tournaments/${tournament.id}`}>
                        {tournament.name}
                      </Link>
                    </Title>
                    <State tournament={tournament} />
                  </Flex>
                  <IconText
                    display="inline-flex"
                    flexWrap="nowrap"
                    textSize="7"
                    textColor="grey"
                    iconProps={{ name: 'location-dot' }}
                  >
                    {one
                      ? fullMonthDay(tournament.first)
                      : daySpan(tournament.first, tournament.last)}{' '}
                    · {tournament.where}
                  </IconText>
                  <Paragraph mt="2" mb="2">
                    {tournament.text}
                  </Paragraph>
                  <Tags mb="0">
                    {tournament.groups.map(group => (
                      <Tag key={group}>{group}</Tag>
                    ))}
                  </Tags>
                </Block>
                <Button
                  as={Link}
                  to={`/tournaments/${tournament.id}`}
                  color={next ? 'primary' : undefined}
                  aria-label={`${tournament.name}: ${tournament.state === 'played' ? 'results' : 'details'}`}
                >
                  <span>
                    {tournament.state === 'played' ? 'Results' : 'Details'}
                  </span>
                  <Icon name="arrow-right" />
                </Button>
              </Flex>
            </Box>
          );
        })}
      </Container>
    </Section>
  );
}

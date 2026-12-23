import {
  Breadcrumb,
  Button,
  Container,
  Link,
  Section,
  Tag,
} from '@allxsmith/bestax-bulma';
import { LeagueProvider, type LeagueTeam } from './blocks/league-kit';
import { TeamHeader } from './blocks/team-header';

// An invented two-player team, and invented youth teams under it.
const BAG_DADS: LeagueTeam = {
  id: 'bag-dads',
  name: 'Bag Dads',
  short: 'BD',
  tone: 'primary',
};
const WOODCHUCKS: LeagueTeam = {
  id: 'woodchucks',
  name: 'Woodchucks',
  short: 'WC',
  tone: 'warning',
};
const HERONS: LeagueTeam = {
  id: 'herons',
  name: 'Kettle Bend Herons',
  short: 'KB',
  tone: 'info',
};
const OWLS: LeagueTeam = {
  id: 'owls',
  name: 'Rimeford Owls',
  short: 'RF',
  tone: 'warning',
};
const COMETS: LeagueTeam = {
  id: 'comets',
  name: 'Saddleford Comets',
  short: 'SC',
  tone: 'danger-soft',
};
const KERNELS: LeagueTeam = {
  id: 'lucky-kernels',
  name: 'The Lucky Kernels',
  short: 'LK',
  tone: 'link-soft',
};

// The block on its own: a box with tags, a few words and the next match; a
// band in a team's color, with a line over a short heading, facts, actions
// and a venue that links; a band on a soft color; and a team with nothing
// but its mark and its name.
export default function App() {
  return (
    <>
      <Section>
        <Container>
          <TeamHeader
            team={BAG_DADS}
            tags={
              <>
                <Tag>Millwheel Division</Tag>
                <Tag color="warning" isLight>
                  Division winner
                </Tag>
                <Tag color="primary" isLight>
                  Seed M1
                </Tag>
              </>
            }
            next={{
              label: 'Next up',
              lead: 'Semifinal vs',
              opponent: WOODCHUCKS,
              when: 'Thursday, 7:00 PM',
              venue: 'Hollis Ferry Taproom, boards 1 & 2',
            }}
          >
            Dana and Marcus have thrown together since the league's first
            spring. Practice nights are in Marcus's garage.
          </TeamHeader>
        </Container>
      </Section>
      <LeagueProvider
        shape="disc"
        renderTeam={(team, name) => <Link href={`#${team.id}`}>{name}</Link>}
      >
        <TeamHeader
          banded
          team={HERONS}
          title="Herons"
          markTone="primary"
          eyebrow="Kettle Bend · U12"
          crumbs={
            <Breadcrumb aria-label="Where this page sits">
              <Link href="#teams" textColor="info" colorShade="invert">
                Teams
              </Link>
              <Link href="#u12" textColor="info" colorShade="invert">
                U12
              </Link>
            </Breadcrumb>
          }
          tags={
            <>
              <Tag color="dark">1st in U12</Tag>
              <Tag color="dark">10–2–2 · 22 pts</Tag>
            </>
          }
          facts={[
            { icon: 'users', text: '15 players' },
            { icon: 'location-dot', text: 'Kettle Bend Community Rink' },
            { icon: 'clipboard-user', text: 'Coach Renata Holm' },
          ]}
          actions={
            <>
              <Button>Follow</Button>
              <Button color="dark">Add games to calendar</Button>
            </>
          }
          next={{
            label: 'Next game',
            lead: 'at',
            opponent: OWLS,
            when: 'Saturday, 10:00 AM',
            venue: 'Silverpine Ice Center, Sheet A',
          }}
          renderVenue={venue => <Link href="#silverpine">{venue}</Link>}
        />
        <TeamHeader
          banded
          team={COMETS}
          eyebrow="Saddleford · U10"
          facts={[{ icon: 'users', text: '12 players' }]}
          aside={<Tag color="danger">Season over</Tag>}
        />
      </LeagueProvider>
      <Section>
        <Container>
          <TeamHeader team={KERNELS} />
        </Container>
      </Section>
    </>
  );
}

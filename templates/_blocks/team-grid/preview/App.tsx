import { useState } from 'react';
import { BrowserRouter } from 'react-router';
import {
  Block,
  Button,
  Buttons,
  Container,
  Icon,
  IconButton,
  IconText,
  Section,
  SegmentedControl,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { TeamGrid, type Person } from './blocks/team-grid';

// The block on its own, for an invented climbing gym, design studio, law
// firm, conference and community garden: each layout, with every optional
// part somewhere.

const COACHES: Person[] = [
  {
    name: 'Noor Abadi',
    role: 'Head setter',
    roleColor: 'primary',
    avatar: { color: 'primary', shade: 'soft' },
    meta: 'Setting here since 2019',
    tags: [{ label: 'Bouldering', color: 'primary', icon: 'mountain' }],
    bio: 'Noor sets every competition problem and still resets the kids’ wall herself each Monday.',
    groups: [
      {
        label: 'Teaches',
        tags: [
          { label: 'First Climb', color: 'primary' },
          { label: 'Footwork', color: 'primary' },
        ],
      },
    ],
    footer: (
      <Buttons mb="0">
        <Button size="small" color="primary" isLight>
          <Icon name="calendar-days" />
          <span>Noor’s classes</span>
        </Button>
        <Button size="small">
          <Icon name="user-clock" />
          <span>Book a 1:1</span>
        </Button>
      </Buttons>
    ),
  },
  {
    name: 'Caspian Wolfe-Marchetti',
    role: 'Rope lead',
    roleColor: 'danger',
    avatar: { color: 'danger', shade: 'soft' },
    meta: 'Coaching here since 2021',
    tags: [
      { label: 'Lead', color: 'danger', icon: 'link' },
      { label: 'Top rope', color: 'info', icon: 'arrows-up-down' },
    ],
    bio: 'A former route auditor.',
    groups: [
      { label: 'Teaches', tags: [{ label: 'Lead Basics', color: 'danger' }] },
    ],
    footer: (
      <Buttons mb="0">
        <Button size="small" color="primary" isLight>
          <Icon name="calendar-days" />
          <span>Caspian’s classes</span>
        </Button>
        <Button size="small">
          <Icon name="user-clock" />
          <span>Book a 1:1</span>
        </Button>
      </Buttons>
    ),
  },
  {
    name: 'Imani Brooks',
    role: 'Youth coach',
    roleColor: 'success',
    avatar: { color: 'success', shade: 'soft' },
    meta: 'Coaching here since 2022',
    end: (
      <IconButton
        icon="envelope"
        aria-label="Email Imani Brooks"
        size="small"
        isRounded
      />
    ),
    tags: [{ label: 'Youth', color: 'success', icon: 'seedling' }],
    bio: 'Imani runs the after-school squads and the Saturday family hour.',
    detail:
      'Next talk: How to fall well, and why the first ten falls matter more than the first ten sends of a season.',
    footer: <Tag>Squads</Tag>,
  },
];

const STUDIO: Person[] = [
  { name: 'Mira Okafor', role: 'Founder and creative director' },
  { name: 'Dev Raman', role: 'Design director', end: <Tag>Away</Tag> },
  { name: 'Hanne Solberg', role: 'Brand lead' },
  { name: 'Julian Achterberg', role: 'Product design lead' },
];

const PARTNERS: Person[] = [
  ['Margaret Arden', 'Managing partner', 'Disputes and litigation', 'Downtown'],
  ['Rosa Delgado-Hart', 'Partner', 'Family law', 'Westvale'],
  ['Kwame Asante', 'Partner', 'Employment', 'Downtown'],
  ['Ingrid Solheim', 'Partner', 'Real estate', 'Northgate'],
].map(([name, role, area, office]) => ({
  name,
  to: `/attorneys/${name.toLowerCase().replace(/\W+/g, '-')}`,
  role,
  roleColor: 'warning',
  roleShade: 'bold',
  avatar: {
    color: 'primary',
    shade: '15',
    textColor: 'warning',
    textShade: 'base',
    shape: 'square',
  },
  bio: area,
  footer: (
    <IconText
      textSize="7"
      textColor="grey"
      display="inline-flex"
      flexWrap="nowrap"
    >
      <Icon name="location-dot" />
      <span>{office} office</span>
    </IconText>
  ),
}));

const GARDENERS: Person[] = [
  {
    name: 'Odalys Ferrer',
    role: 'Plots',
    tags: [{ label: 'Saturdays' }],
    groups: [
      { label: 'Looks after', tags: [{ label: 'Rows A to F' }] },
      {
        label: 'Trained in',
        tags: [{ label: 'Wheelchair-accessible beds', color: 'success' }],
      },
    ],
    detail: 'Next walk: what to sow before the first frost.',
  },
  { name: 'Bram Okonjo', role: 'Compost', tags: [{ label: 'Sundays' }] },
  {
    name: 'Lucinda Hart',
    role: 'Seed library',
    meta: 'seeds.and.cuttings.library@mossgate.example',
    bio: 'Keeps the catalog.',
  },
  { name: 'Teo Vasquez', role: 'Tool shed' },
];

const VOLUNTEERS = GARDENERS.map((person, at): Person => ({
  ...person,
  avatar: { color: 'success', shade: 'soft' },
  end: at === 0 && (
    <IconButton
      icon="envelope"
      aria-label={`Email ${person.name}`}
      size="small"
      isRounded
    />
  ),
}));

const SHIFTS = ['Everyone', 'Compost'];

// Two people of one name, told apart by their ids.
const HELPERS: Person[] = [
  { id: 'ellery-gate', name: 'Sam Ellery', role: 'Gate' },
  { id: 'ellery-tools', name: 'Sam Ellery', role: 'Tools' },
  { name: 'Wren Adeyemi', role: 'Compost' },
];

const BOARD: Person[] = [
  { name: 'Ada Whitlock', role: 'Chair' },
  { name: 'Benedikt Rasmussen-Oyelaran', role: 'Treasurer' },
  { name: 'Chidi Mbeki', role: 'Secretary' },
  { name: 'Dr. Amy Lin', role: 'Member', avatar: { initials: 'AL' } },
  { name: 'Esme Tran', role: 'Member' },
  { name: 'Farid Haddad', role: 'Member' },
];

export default function App() {
  const [shift, setShift] = useState('Everyone');
  return (
    <BrowserRouter>
      <Section>
        <Container>
          <Title as="h1">Team grid</Title>
          <Block id="full" mb="6">
            <TeamGrid
              people={COACHES}
              layout="full"
              heading="Coaches"
              headingAs="h2"
            />
          </Block>
          <Block id="stacked" mb="6">
            <TeamGrid people={STUDIO} heading="The studio" headingAs="h2" />
          </Block>
          <Block id="bordered" mb="6">
            <TeamGrid
              people={PARTNERS}
              surface="bordered"
              avatarSize={64}
              heading="Partners"
              headingAs="h2"
            />
          </Block>
          <Block id="centered" mb="6">
            <TeamGrid
              people={VOLUNTEERS}
              align="center"
              surface="card"
              avatarSize={64}
              heading="Volunteers"
              headingAs="h2"
            />
          </Block>
          <Block id="nested" mb="6">
            <Title as="h2" textSize="4">
              Open days
            </Title>
            <Title as="h3" textSize="5">
              Saturday
            </Title>
            <SegmentedControl
              aria-label="Job"
              mb="5"
              value={shift}
              onChange={setShift}
            >
              {SHIFTS.map(value => (
                <SegmentedControl.Segment key={value} value={value}>
                  {value}
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
            <TeamGrid
              people={HELPERS.filter(
                person => shift === 'Everyone' || person.role === shift
              )}
              layout="full"
              heading="Morning"
              headingAs="h4"
            />
          </Block>
          <Block id="compact" mb="6">
            <TeamGrid
              people={BOARD}
              layout="compact"
              heading="Board of directors, all volunteers"
              headingAs="h2"
            />
          </Block>
        </Container>
      </Section>
    </BrowserRouter>
  );
}

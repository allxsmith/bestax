import { useHref } from 'react-router';
import { useState } from 'react';
import {
  Box,
  Button,
  Column,
  Columns,
  CopyButton,
  Field,
  Flex,
  Icon,
  Input,
  Paragraph,
  Progress,
  SegmentedControl,
  Select,
  Span,
  Strong,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { Band, IconTile, SoftTag } from '../blocks/marketing-kit';
import { useMember } from '../club';
import { PageHead } from '../composites/PageHead';
import { Face, useNameOf } from '../composites/Person';
import {
  CLUB,
  CURRENT,
  MEMBERS,
  TODAY,
  USUAL_CROWD,
  type Member,
} from '../content';

const THIS_YEAR = Number(TODAY.slice(0, 4));
const SORTS = ['Longest members', 'Newest members', 'Most books read', 'Name'];

/** How far a member is through the month's read, the signed-in member's from their own page. */
function useReading() {
  const { state, signedIn } = useMember();
  return (member: Member) =>
    member.you && signedIn
      ? state.finished
        ? 100
        : // Only their own word makes a book finished, so the last page is 99.
          Math.min(99, Math.round((state.page / CURRENT.pages) * 100))
      : (member.reading ?? 0);
}

function Figures() {
  const joined = MEMBERS.filter(member => member.since === THIS_YEAR).length;
  return (
    <Columns isMobile isMultiline mb="5">
      {[
        ['users', String(CLUB.members), 'members'],
        ['book', String(CLUB.booksRead), 'books read together'],
        ['mug-hot', String(USUAL_CROWD), 'at a meeting, on average'],
        ['seedling', String(joined), 'joined this year'],
      ].map(([icon, figure, label]) => (
        <Column key={label} sizeMobile="half" sizeTablet="one-quarter">
          <Box fullHeight mb="0">
            <Flex alignItems="center" gap="3">
              <IconTile name={icon} />
              <div>
                <Title as="p" textSize="4" mb="0">
                  {figure}
                </Title>
                <Paragraph textSize="7" textColor="grey">
                  {label}
                </Paragraph>
              </div>
            </Flex>
          </Box>
        </Column>
      ))}
    </Columns>
  );
}

function Organizers() {
  const nameOf = useNameOf();
  return (
    <Columns mb="5">
      {MEMBERS.filter(member => member.role).map(member => (
        <Column key={member.name}>
          <Box fullHeight mb="0">
            <Flex alignItems="center" gap="4" mb="4">
              <Face name={member.name} size="64x64" />
              <div>
                <Title as="h3" textSize="5" mb="1">
                  {nameOf(member)}
                </Title>
                <SoftTag icon="star">{member.role}</SoftTag>
              </div>
            </Flex>
            <Flex gap="5" mb="3">
              {[
                [member.read, 'read'],
                [member.nominated, 'nominated'],
                [member.picked, 'picked'],
              ].map(([figure, label]) => (
                <div key={label}>
                  <Strong display="block" textSize="5">
                    {figure}
                  </Strong>
                  <Span textSize="7" textColor="grey">
                    {label}
                  </Span>
                </div>
              ))}
            </Flex>
            <Tags mb="3">
              {member.genres.map(genre => (
                <Tag key={genre}>{genre}</Tag>
              ))}
            </Tags>
            <Paragraph textSize="7" textColor="grey" mb="3">
              Member since {member.since}
            </Paragraph>
            <Button
              as="a"
              href={`mailto:${CLUB.email}?subject=${encodeURIComponent(`For ${member.name.split(' ')[0]}`)}`}
              size="small"
            >
              <Icon name="envelope" />
              <span>Message</span>
            </Button>
          </Box>
        </Column>
      ))}
    </Columns>
  );
}

/** When the club's members joined, a bar for each year. */
function Joined() {
  const years = [];
  for (let year = 2019; year <= THIS_YEAR; year++) {
    years.push({
      year: String(year),
      joined: MEMBERS.filter(member => member.since === year).length,
    });
  }
  return (
    <ChartPanel
      icon="seedling"
      title="How the club grew"
      note="Today’s members, by the year they joined"
      mt="5"
      mb="0"
    >
      <BarChart
        label="Today’s members by the year they joined"
        data={years}
        dataKey="year"
        series={[{ name: 'joined', label: 'Members', color: 'primary' }]}
        height={220}
      />
    </ChartPanel>
  );
}

function Everyone() {
  const nameOf = useNameOf();
  const reading = useReading();
  const { signedIn } = useMember();
  const [query, setQuery] = useState('');
  const [show, setShow] = useState('all');
  const [sort, setSort] = useState(SORTS[0]);
  const words = query.trim().toLowerCase();
  const listed = MEMBERS.filter(
    member =>
      !member.role &&
      nameOf(member).toLowerCase().includes(words) &&
      (show === 'all' ||
        (show === 'new' && member.since === THIS_YEAR) ||
        (show === 'reading' && reading(member) < 100))
  ).sort((a, b) =>
    sort === 'Newest members'
      ? b.since - a.since
      : sort === 'Most books read'
        ? b.read - a.read
        : sort === 'Name'
          ? nameOf(a).localeCompare(nameOf(b))
          : a.since - b.since
  );
  return (
    <>
      <Flex
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap="3"
        mb="4"
      >
        <Title as="h2" textSize="4" mb="0">
          Everyone
        </Title>
        <Field grouped="multiline" mb="0">
          <Input
            type="search"
            aria-label="Find a member"
            placeholder="Find a member"
            iconLeftName="magnifying-glass"
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
          <SegmentedControl
            aria-label="Show"
            value={show}
            onChange={setShow}
            hasAddons
          >
            <SegmentedControl.Segment value="all">All</SegmentedControl.Segment>
            <SegmentedControl.Segment value="new">New</SegmentedControl.Segment>
            <SegmentedControl.Segment value="reading">
              Still reading
            </SegmentedControl.Segment>
          </SegmentedControl>
          <Select
            aria-label="Sort by"
            value={sort}
            onChange={event => setSort(event.target.value)}
          >
            {SORTS.map(option => (
              <option key={option}>{option}</option>
            ))}
          </Select>
        </Field>
      </Flex>
      <Paragraph textSize="7" textColor="grey" mb="3" role="status">
        {listed.length} {listed.length === 1 ? 'member' : 'members'}
      </Paragraph>
      <Columns isMultiline>
        {listed.map(member => {
          const done = reading(member);
          return (
            <Column
              key={member.name}
              sizeTablet="half"
              sizeDesktop="one-third"
              sizeWidescreen="one-quarter"
            >
              <Box fullHeight mb="0">
                <Flex alignItems="center" gap="3" mb="3">
                  <Face name={member.name} />
                  <Flex flexDirection="column" flexGrow="1">
                    <Strong>
                      {nameOf(member)}
                      {member.you && signedIn && (
                        <Span textWeight="normal" textColor="grey">
                          {' '}
                          (you)
                        </Span>
                      )}
                    </Strong>
                    <Span textSize="7" textColor="grey">
                      Since {member.since} · {member.read} books
                    </Span>
                  </Flex>
                  {member.since === THIS_YEAR && (
                    <SoftTag color="success" isRounded>
                      New
                    </SoftTag>
                  )}
                </Flex>
                <Flex justifyContent="space-between" textSize="7" mb="1">
                  <Span textColor="grey">December’s read</Span>
                  {done === 100 ? (
                    <Span textColor="success" colorShade="on-scheme">
                      <Icon name="check" size="small" /> Finished
                    </Span>
                  ) : (
                    <Strong>{done}%</Strong>
                  )}
                </Flex>
                <Progress
                  color={done === 100 ? 'success' : 'primary'}
                  size="small"
                  value={done}
                  max={100}
                  aria-label={`${nameOf(member)} is ${done}% through December’s read`}
                  mb="0"
                />
              </Box>
            </Column>
          );
        })}
      </Columns>
    </>
  );
}

export function Members() {
  const joinAddress = new URL(useHref('/join'), window.location.href).href;
  return (
    <>
      <PageHead
        crumb="Members"
        title="Members"
        text="Twenty-four readers and counting. Only members can see this page and each other’s full names."
        actions={
          <Flex alignItems="center" gap="2">
            <Span textSize="7">Invite a friend:</Span>
            <CopyButton
              value={joinAddress}
              labels={{ copy: 'Copy the link to join', copied: 'Link copied' }}
              showLabel
            />
          </Flex>
        }
      />
      <Band>
        <Figures />
        <Title as="h2" textSize="4">
          Organizers
        </Title>
        <Organizers />
        <Everyone />
        <Joined />
      </Band>
    </>
  );
}

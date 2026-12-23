import { useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  EmptyState,
  Flex,
  Icon,
  IconText,
  Input,
  Tabs,
  Tag,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { Timetable, type TimetableItem } from '../blocks/timetable';
import { PageHead } from '../composites/PageHead';
import { SessionCard } from '../composites/SessionCard';
import {
  BREAKS,
  DAYS,
  FILTER_TRACKS,
  ROOMS,
  STREAMS,
  TALKS,
  TRACKS,
  clock,
  type DayId,
  type Talk,
  type TrackId,
} from '../content';
import { useSaved } from '../saved';

/** A cell of the timetable: a talk, or a screen that streams one. */
type Slot = TimetableItem & { talk?: Talk; stream?: string };

const isTrack = (value: string | null): value is TrackId =>
  FILTER_TRACKS.includes(value as TrackId);

export function Schedule() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('track');
  const track = isTrack(asked) ? asked : null;
  const [day, setDay] = useState(1);
  const [query, setQuery] = useState('');
  const [mine, setMine] = useState(false);
  const saved = useSaved();
  const dayId: DayId = DAYS[day].id;

  const words = query.trim().toLowerCase();
  const filtered = Boolean(track || words || mine);
  const talks = TALKS.filter(
    talk =>
      talk.day === dayId &&
      (!track || talk.track === track) &&
      (!mine || saved.includes(talk.id)) &&
      (!words ||
        talk.title.toLowerCase().includes(words) ||
        (talk.who ?? '').toLowerCase().includes(words))
  );
  const items: Slot[] = [
    ...talks.map(talk => ({
      id: talk.id,
      column: talk.room,
      row: talk.time,
      talk,
    })),
    // A filter is about talks, so the screens only show with none on.
    ...(filtered
      ? []
      : STREAMS.filter(stream => stream.day === dayId).map(stream => ({
          id: `stream-${stream.row}-${stream.room}`,
          column: stream.room,
          row: stream.row,
          stream: stream.label,
        }))),
  ];
  const spans = filtered ? [] : BREAKS[dayId];
  const times = [
    ...new Set([...items.map(item => item.row), ...spans.map(s => s.row)]),
  ].sort();

  const setTrack = (next: TrackId | null) =>
    setParams(next ? { track: next } : {}, {
      replace: true,
      preventScrollReset: true,
    });

  return (
    <>
      <PageHead
        crumbs={[['Schedule']]}
        title="Schedule"
        text="Two days of talks on three stages, with workshops the day before. Times are Port Aldine time."
        aside={
          <Buttons>
            <Button as={RouterLink} to="/tickets">
              <Icon name="ticket" />
              <span>Get tickets</span>
            </Button>
            <ToggleButton
              color="primary"
              pressed={mine}
              onPressedChange={setMine}
            >
              <Icon name="bookmark" />
              <span>My schedule</span>
              <Tag isRounded ml="2">
                {saved.length}
              </Tag>
            </ToggleButton>
          </Buttons>
        }
      />
      <Band>
        <Tabs value={day} onChange={setDay} mb="4">
          <Tabs.List>
            {DAYS.map((each, index) => (
              <Tabs.Tab key={each.id} index={index} icon={each.icon}>
                <span className="is-hidden-mobile">{each.label}</span>
                <span className="is-hidden-tablet">{each.short}</span>
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs>
        <Columns isVCentered isDesktop mb="4">
          <Column>
            <Flex role="group" aria-label="Tracks" flexWrap="wrap" gap="2">
              <ToggleButton
                size="small"
                isRounded
                color="primary"
                pressed={!track}
                onPressedChange={() => setTrack(null)}
              >
                All tracks
              </ToggleButton>
              {FILTER_TRACKS.map(id => (
                <ToggleButton
                  key={id}
                  size="small"
                  isRounded
                  color="primary"
                  pressed={track === id}
                  onPressedChange={on => setTrack(on ? id : null)}
                >
                  <Icon name={TRACKS[id].icon} size="small" />
                  <span>{TRACKS[id].label}</span>
                </ToggleButton>
              ))}
            </Flex>
          </Column>
          <Column size="one-third">
            <Input
              type="search"
              aria-label="Search talks or speakers"
              placeholder="Search talks or speakers"
              iconLeftName="magnifying-glass"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
          </Column>
        </Columns>

        <Timetable<Slot>
          label={`${DAYS[day].date}, by room`}
          columns={ROOMS}
          rows={times.map(time => ({ id: time, label: clock(time) }))}
          items={items}
          spans={spans}
          listUpTo="tablet"
          hideColumnInList
          stickyTop="3.25rem"
          renderItem={(item, { fold }) =>
            item.talk ? (
              <SessionCard talk={item.talk} room={fold === 'list'} />
            ) : (
              <Box
                className="glasspier-dashed"
                shadow="shadowless"
                p="3"
                mb="0"
                fullHeight
                display="flex"
                alignItems="center"
              >
                <IconText
                  display="inline-flex"
                  flexWrap="nowrap"
                  textColor="grey"
                  textSize="7"
                  gap="1"
                  iconProps={{ name: 'tv', size: 'small' }}
                >
                  {item.stream}
                </IconText>
              </Box>
            )
          }
          empty={
            <EmptyState
              icon={<Icon name={mine ? 'bookmark' : 'magnifying-glass'} />}
              title={mine ? 'Nothing saved on this day' : 'No talks match'}
              titleAs="h2"
              description={
                mine
                  ? 'Bookmark a talk and it shows up here.'
                  : 'Try another track, a shorter search, or another day.'
              }
            >
              <EmptyState.Actions>
                <Button
                  onClick={() => {
                    setTrack(null);
                    setQuery('');
                    setMine(false);
                  }}
                >
                  Show every talk
                </Button>
              </EmptyState.Actions>
            </EmptyState>
          }
        />
        <Block mt="5" mb="0" textColor="grey" textSize="7">
          Every room has live captions. The Loft is on level 2, by the elevator.
        </Block>
      </Band>
    </>
  );
}

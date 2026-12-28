import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Flex,
  Icon,
  Paragraph,
  SegmentedControl,
  Span,
  StatusRegion,
  Strong,
} from '@allxsmith/bestax-bulma';
import { LiveToggle } from '../blocks/live-data';
import { BookingStep } from '../composites/BookingStep';
import { DayPicker } from '../composites/DayPicker';
import { Face } from '../composites/Parts';
import { Times } from '../composites/Times';
import { useTaking, type Taken } from '../composites/useTaking';
import {
  DAYS,
  lasts,
  longDay,
  relativeDay,
  shortDay,
  slotFrom,
  time,
} from '../data/dates';
import { SERVICES, doers, personOf, serviceOf } from '../data/salon';
import {
  firstOpen,
  hoursOn,
  isFree,
  isIn,
  openOn,
  slotsOn,
  type Slot,
  useSalon,
} from '../data/store';

const say = (taken: Taken) => taken.text;

/** "3 open, first 2:30 PM" */
const firstOf = (open: Slot[]) =>
  `${open.length} open, first ${time(open[0].at)}`;

/**
 * The second step: every open time, person by person, on bestax's TimeGrid.
 * The choice is kept in the address, so a link can open the page on a
 * person, a day or a time, and Back from the next step finds it as it was.
 */
export function BookTime() {
  const salon = useSalon();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const service = serviceOf(params.get('service')) ?? SERVICES[0];
  const can = doers(service);
  const asked = can.find(person => person.id === params.get('with'));
  const people = asked ? [asked] : can;
  const wanted = params.get('day');
  const [first] = useState(
    () => firstOpen(salon, people, service.slots)?.day ?? DAYS[0]
  );
  const linked = wanted !== null && DAYS.includes(wanted);
  const day = linked ? wanted : first;
  // A time belongs to its day, so an old link's is dropped with it.
  const at = linked ? slotFrom(params.get('at')) : null;
  const who =
    people.find(person => person.id === params.get('who'))?.id ??
    (people.length === 1 ? people[0].id : undefined);
  const picked =
    who && at && isFree(salon, who, day, at, service.slots)
      ? { who, at }
      : null;
  // The time in the address went while the page was closed, or in another tab.
  // One this browser has just booked isn't lost, so Back doesn't say it is.
  const mine = salon.visits.find(visit => visit.id === salon.last);
  const gone =
    !who || picked || (mine?.who === who && mine.day === day && mine.at === at)
      ? null
      : at;
  const latest = useTaking(service, people, day, picked);
  const [ask, setAsk] = useState(false);

  const change = (part: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    Object.entries(part).forEach(([key, value]) =>
      value === null ? next.delete(key) : next.set(key, value)
    );
    setAsk(false);
    setParams(next, { replace: true, preventScrollReset: true });
  };
  const person = picked && personOf(picked.who);
  const go = () => {
    if (!picked) {
      setAsk(true);
      return;
    }
    void navigate(
      `/book/confirm?${new URLSearchParams({
        service: service.id,
        who: picked.who,
        day,
        at: String(picked.at),
      })}`
    );
  };

  return (
    <BookingStep
      step={1}
      title="Pick a time"
      lead={`Every open time for a ${service.name.toLowerCase()}, person by person. It takes ${lasts(service.slots)}.`}
      rows={[
        ['Service', service.name],
        ['With', (person ?? asked)?.name ?? 'Anyone'],
        [
          'When',
          picked ? `${shortDay(day)}, ${time(picked.at)}` : 'Pick a time',
        ],
        ['Takes', lasts(service.slots)],
        ['Price', `$${service.price}`],
      ]}
      action={full => (
        <Button isFullwidth={full} color="primary" onClick={go} flexShrink="0">
          Continue
        </Button>
      )}
      note="You pay at the salon. Move or cancel free until two hours before."
      bar={
        <>
          <Strong display="block">
            {person && picked
              ? `${time(picked.at)} with ${person.first}`
              : 'Pick a time'}
          </Strong>
          <Span textSize="7">
            {service.name}, {`$${service.price}`}
          </Span>
        </>
      }
    >
      <Box>
        <DayPicker
          day={day}
          onPick={next => change({ day: next, at: null, who: null })}
          openOn={each =>
            hoursOn(salon, each) && openOn(salon, people, each, service.slots)
          }
        />
      </Box>
      <Flex alignItems="center" flexWrap="wrap" gap="3" mb="4">
        {can.length > 1 && (
          <SegmentedControl
            aria-label="Who with"
            color="primary"
            value={asked?.id ?? 'any'}
            onChange={value =>
              change({
                with: value === 'any' ? null : value,
                ...(picked && (value === 'any' || value === picked.who)
                  ? { who: picked.who }
                  : { at: null, who: null }),
              })
            }
            hasAddons={false}
            mb="0"
          >
            <SegmentedControl.Segment value="any">
              Anyone
            </SegmentedControl.Segment>
            {can.map(each => (
              <SegmentedControl.Segment key={each.id} value={each.id}>
                {each.first}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
        )}
        <Flex alignItems="center" gap="2">
          <LiveToggle />
          <Span textSize="7" textColor="grey">
            Updates as people book
          </Span>
        </Flex>
      </Flex>
      <StatusRegion items={latest ? [latest] : []} describe={say} />
      <Block role="alert" mb="0">
        {(ask || gone !== null) && (
          <Paragraph textColor="danger" colorShade="on-scheme" mb="4">
            {gone !== null && !ask
              ? `${time(gone)} ${relativeDay(day)} has just gone. Pick another time.`
              : 'Pick a time first, then continue.'}
          </Paragraph>
        )}
      </Block>
      {latest && (
        <Flex
          alignItems="center"
          gap="2"
          bgColor="warning"
          backgroundColorShade="soft"
          radius="normal"
          px="4"
          py="3"
          mb="4"
        >
          <Icon name="bolt" textColor="warning" colorShade="on-scheme" />
          <span>{latest.text}</span>
        </Flex>
      )}
      {people.map(each => {
        const list = slotsOn(salon, each.id, day, service.slots);
        const open = list.filter(slot => slot.open);
        return (
          <Box key={each.id} mb="4">
            <Flex alignItems="center" gap="3" mb="4">
              <Face person={each} />
              <Block flexGrow="1" mb="0">
                <Strong display="block">{each.name}</Strong>
                <Span textSize="7">{each.role}</Span>
                {open.length > 0 && (
                  // On a phone the name needs the whole row.
                  <Span display="block" textSize="7" visibilityTablet="hidden">
                    {firstOf(open)}
                  </Span>
                )}
              </Block>
              {open.length > 0 && (
                <Span textSize="7" visibilityMobile="hidden">
                  {firstOf(open)}
                </Span>
              )}
            </Flex>
            {list.length ? (
              <Times
                label={`${each.name}, ${longDay(day)}`}
                day={day}
                list={list}
                slots={service.slots}
                at={picked?.who === each.id ? picked.at : null}
                onPick={next => change({ who: each.id, at: String(next), day })}
              />
            ) : (
              <Paragraph>
                {isIn(salon, each.id, day)
                  ? `There's no room left ${relativeDay(day)}.`
                  : `${each.first} isn't in ${relativeDay(day)}.`}
              </Paragraph>
            )}
          </Box>
        );
      })}
    </BookingStep>
  );
}

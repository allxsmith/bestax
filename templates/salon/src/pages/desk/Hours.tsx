import {
  Block,
  Box,
  Button,
  Checkbox,
  Flex,
  Paragraph,
  Select,
  Strong,
  Switch,
  Title,
} from '@allxsmith/bestax-bulma';
import { Face, Heading } from '../../composites/Parts';
import { useDraft } from '../../composites/useDraft';
import { useSaid } from '../../composites/useSaid';
import { WEEKDAYS, fromIso, time } from '../../data/dates';
import { PEOPLE, type Opening } from '../../data/salon';
import { setHours, useSalon } from '../../data/store';

/** The times a day can open or close at: 7:00 AM to 9:00 PM. */
const TIMES = Array.from({ length: 29 }, (_, k) => 14 + k);

/** The week's hours and who works which day, which every page reads. */
export function Hours() {
  const salon = useSalon();
  const draft = useDraft({ week: salon.hours, works: salon.works });
  const { week, works } = draft.value;
  const { said, say } = useSaid();
  const change = (day: number, part: Partial<Opening>) => {
    draft.set({
      week: week.map((each, k) => (k === day ? { ...each, ...part } : each)),
      works,
    });
  };
  // Visits already booked for a time the new hours leave out.
  const outside = salon.visits.filter(visit => {
    const on = fromIso(visit.day).getDay();
    const hours = week[on];
    return (
      visit.client &&
      visit.status === 'expected' &&
      (!hours.open ||
        visit.at < hours.from ||
        visit.at + visit.slots > hours.to ||
        !(works[visit.who] ?? []).includes(on))
    );
  }).length;
  return (
    <>
      <Title as="h1" textSize="3" textSizeMobile="4" mb="2">
        Hours
      </Title>
      <Paragraph mb="4">
        The site shows these, and clients can only book inside them.
      </Paragraph>
      <form
        aria-label="Hours"
        onSubmit={event => {
          event.preventDefault();
          setHours(week, works);
          draft.clear();
          say('Saved. The site shows the new hours now.');
        }}
      >
        <Box>
          <Heading small>When we're open</Heading>
          <ul className="salon-rows">
            {week.map((hours, day) => (
              <li key={WEEKDAYS[day]}>
                <Flex alignItems="center" flexWrap="wrap" gap="3" py="3">
                  <Block mb="0" style={{ width: '11rem' }}>
                    <Switch
                      color="primary"
                      checked={hours.open}
                      onChange={event =>
                        change(day, { open: event.target.checked })
                      }
                    >
                      {WEEKDAYS[day]}
                    </Switch>
                  </Block>
                  {hours.open ? (
                    <Flex alignItems="center" flexWrap="wrap" gap="2">
                      <Select
                        aria-label={`${WEEKDAYS[day]} opens`}
                        value={hours.from}
                        onChange={event =>
                          change(day, { from: Number(event.target.value) })
                        }
                      >
                        {TIMES.filter(at => at < hours.to).map(at => (
                          <option key={at} value={at}>
                            {time(at)}
                          </option>
                        ))}
                      </Select>
                      <span>to</span>
                      <Select
                        aria-label={`${WEEKDAYS[day]} closes`}
                        value={hours.to}
                        onChange={event =>
                          change(day, { to: Number(event.target.value) })
                        }
                      >
                        {TIMES.filter(at => at > hours.from).map(at => (
                          <option key={at} value={at}>
                            {time(at)}
                          </option>
                        ))}
                      </Select>
                    </Flex>
                  ) : (
                    <span>Closed</span>
                  )}
                </Flex>
              </li>
            ))}
          </ul>
        </Box>
        <Box>
          <Heading small>Who's in</Heading>
          <ul className="salon-rows">
            {PEOPLE.map(person => (
              <li key={person.id}>
                <Flex
                  role="group"
                  aria-label={`${person.name}'s days`}
                  alignItems="center"
                  flexWrap="wrap"
                  gap="3"
                  py="3"
                >
                  <Flex alignItems="center" gap="2" style={{ width: '11rem' }}>
                    <Face person={person} size="32x32" />
                    <Strong>{person.first}</Strong>
                  </Flex>
                  <Flex flexWrap="wrap" gap="3">
                    {' '}
                    {WEEKDAYS.map((name, day) =>
                      week[day].open ? (
                        <Checkbox
                          key={name}
                          color="primary"
                          checked={(works[person.id] ?? []).includes(day)}
                          onChange={event => {
                            const days = works[person.id] ?? [];
                            draft.set({
                              week,
                              works: {
                                ...works,
                                [person.id]: event.target.checked
                                  ? [...days, day].sort((a, b) => a - b)
                                  : days.filter(each => each !== day),
                              },
                            });
                          }}
                        >
                          {name.slice(0, 3)}
                        </Checkbox>
                      ) : null
                    )}
                  </Flex>{' '}
                </Flex>
              </li>
            ))}
          </ul>
        </Box>
        {outside > 0 && (
          <Paragraph mb="4">
            {outside} {outside === 1 ? 'visit is' : 'visits are'} booked outside
            these hours. They stay in the book until you move or cancel them.
          </Paragraph>
        )}
        {draft.changed && (
          <Paragraph role="status" mb="4">
            Someone else changed the hours while you were here. Saving replaces
            theirs with these.
          </Paragraph>
        )}
        <Button type="submit" color="primary">
          Save the hours
        </Button>
      </form>
      {said}
    </>
  );
}

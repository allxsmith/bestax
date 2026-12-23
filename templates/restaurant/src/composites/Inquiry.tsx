import { useId, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Card,
  Checkbox,
  Column,
  Columns,
  DateInput,
  Divider,
  Flex,
  Icon,
  IconText,
  Input,
  Numberinput,
  Paragraph,
  Select,
  StatusRegion,
  SubTitle,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  DAY_FORMAT,
  formatDay,
  isEmail,
  parseDay,
  problemProps,
} from '../blocks/booking-form';
import { SET_MENUS, SPACES } from '../content';

export interface Inquiry {
  name: string;
  email: string;
  date: Date | null;
  guests: number;
  room: string;
  menu: string;
  message: string;
  pack: boolean;
}

type Problems = Partial<Record<'name' | 'email' | 'date', string>>;

const spaceOf = (room: string) =>
  SPACES.find(space => space.title === room) ?? SPACES[0];

/** The most guests a room holds, standing where it takes a standing party. */
const capacityOf = (room: string) => {
  const space = spaceOf(room);
  return space.standing ?? space.seats;
};

/** The first day an event can be: tomorrow, by the guest's own clock. */
function firstDay() {
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() + 1);
  return day;
}

function check(inquiry: Inquiry): Problems {
  const problems: Problems = {};
  if (!inquiry.name.trim()) problems.name = 'Enter your name';
  if (!isEmail(inquiry.email))
    problems.email = 'Enter an email address, such as name@example.com';
  // Checked again here, since the picker keeps a day that passes midnight.
  if (!inquiry.date) problems.date = 'Pick the day of your event';
  else if (inquiry.date < firstDay()) problems.date = 'Pick a day after today';
  return problems;
}

/** What the form says aloud, with a new `id` each time. */
interface Said {
  id: string;
  text: string;
}
const sayText = ({ text }: Said) => text;

/**
 * The private dining inquiry: who is asking, the day, the party, the room
 * and the set menu, and what they're celebrating. `menu` is the set menu
 * picked from the cards above it. A real site would send it to the events
 * inbox; the template hands it back to the page.
 */
export function InquiryForm({
  menu,
  onMenu,
  onSent,
}: {
  menu: string;
  onMenu: (menu: string) => void;
  onSent: (inquiry: Inquiry) => void;
}) {
  const id = useId();
  const [inquiry, setInquiry] = useState<Omit<Inquiry, 'menu'>>({
    name: '',
    email: '',
    date: null,
    guests: 16,
    room: SPACES[0].title,
    message: '',
    pack: true,
  });
  const [problems, setProblems] = useState<Problems>({});
  const space = spaceOf(inquiry.room);
  const set = <K extends keyof typeof inquiry>(
    key: K,
    value: (typeof inquiry)[K]
  ) => {
    setInquiry(current => ({ ...current, [key]: value }));
    setProblems(current => ({ ...current, [key]: undefined }));
  };
  // Why a date was refused, said as its field is left, since the focus has gone
  // by then. A send that takes the focus to the date reads it out,
  // so that clears this.
  const [said, setSaid] = useState<Said[]>([]);
  const linesRef = useRef(0);
  const say = (text: string) =>
    setSaid([{ id: String(++linesRef.current), text }]);
  const setDate = (date: Date | null) => {
    set('date', date);
    setSaid([]);
  };
  // The day as focus leaves its text. The field drops text that isn't a date,
  // so the line under it says what to type.
  const readDate = (typed: string) => {
    const day = parseDay(typed);
    const same = day?.getTime() === inquiry.date?.getTime();
    if (same && (day || !typed.trim())) return;
    setDate(day);
    if (!day && typed.trim()) {
      const date = 'Enter the day as MM/DD/YYYY';
      setProblems(current => ({ ...current, date }));
      say(date);
    }
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const full = { ...inquiry, menu };
    const found = check(full);
    // A date that couldn't be read keeps its reason, since the field is empty now.
    if (found.date) found.date = problems.date ?? found.date;
    setProblems(found);
    const first = Object.keys(found)[0];
    if (first) {
      if (first === 'date') setSaid([]);
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    onSent(full);
  };

  return (
    <Card>
      <Card.Content>
        <Title as="h2" textSize="3" textWeight="semibold" mb="2">
          Tell us about your event
        </Title>
        <Paragraph textColor="grey" mb="5">
          Theo replies within one business day with dates, a menu and a quote.
        </Paragraph>
        <form onSubmit={submit} noValidate aria-label="Private dining inquiry">
          <StatusRegion items={said} describe={sayText} />
          <Columns isMultiline gap="4">
            <Column sizeTablet="half">
              <Input
                label="Your name"
                iconLeftName="user"
                autoComplete="name"
                required
                value={inquiry.name}
                onChange={e => set('name', e.target.value)}
                {...problemProps(`${id}-name`, problems.name)}
              />
            </Column>
            <Column sizeTablet="half">
              <Input
                label="Email"
                type="email"
                iconLeftName="envelope"
                autoComplete="email"
                required
                value={inquiry.email}
                onChange={e => set('email', e.target.value)}
                {...problemProps(`${id}-email`, problems.email)}
              />
            </Column>
            <Column sizeTablet="half">
              {/* The same field and calendar on a phone as on a laptop: the
                  native date input a phone gets otherwise adds the
                  browser's own calendar icon beside this one. An Intl
                  format makes the field plain text, read whole as it's
                  left, so half a date isn't one. The calendar opens from
                  its button, since one that opened with the field would take
                  the focus from anyone typing. */}
              <DateInput
                label="Date"
                format={DAY_FORMAT}
                locale="en-US"
                placeholder="MM/DD/YYYY"
                parse={parseDay}
                iconLeftName="champagne-glasses"
                triggerIconName="calendar-day"
                openOnFocus={false}
                mobileNative={false}
                min={firstDay()}
                required
                value={inquiry.date}
                onChange={setDate}
                onBlur={event => readDate(event.target.value)}
                {...problemProps(`${id}-date`, problems.date)}
                // Always a line here: one that came as the field is left
                // would move the button out from under the click that left it.
                message={problems.date ?? 'As MM/DD/YYYY'}
                messageColor={problems.date ? 'danger' : undefined}
              />
            </Column>
            <Column sizeTablet="half">
              <Numberinput
                label="Guests"
                min={7}
                max={capacityOf(inquiry.room)}
                message={`Seats ${space.seats}${space.standing ? `, or ${space.standing} standing` : ''}`}
                value={inquiry.guests}
                onChange={guests => set('guests', Math.round(guests))}
              />
            </Column>
            <Column sizeTablet="half">
              <Select
                label="Room"
                iconLeftName="door-open"
                isExpanded
                isFullwidth
                value={inquiry.room}
                onChange={e => {
                  const room = e.target.value;
                  set('room', room);
                  set('guests', Math.min(inquiry.guests, capacityOf(room)));
                }}
              >
                {SPACES.map(space => (
                  <option key={space.title}>{space.title}</option>
                ))}
              </Select>
            </Column>
            <Column sizeTablet="half">
              <Select
                label="Set menu"
                iconLeftName="utensils"
                isExpanded
                isFullwidth
                message="A guest, before tax and service"
                value={menu}
                onChange={e => onMenu(e.target.value)}
              >
                {SET_MENUS.map(plan => (
                  <option key={plan.name} value={plan.name}>
                    {`${plan.name}, $${plan.price}`}
                  </option>
                ))}
              </Select>
            </Column>
            <Column size="full">
              <TextArea
                label="What are you celebrating?"
                rows={4}
                placeholder="A birthday, a rehearsal dinner, a team night..."
                value={inquiry.message}
                onChange={e => set('message', e.target.value)}
              />
            </Column>
            <Column size="full">
              <Checkbox
                checked={inquiry.pack}
                onChange={e => set('pack', e.target.checked)}
              >
                {' '}
                Email me the event pack, with floor plans and sample menus
              </Checkbox>
            </Column>
          </Columns>
          <Divider my="4" />
          <Flex
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap="3"
          >
            <Paragraph textColor="grey">
              No deposit until you confirm a date.
            </Paragraph>
            <Button type="submit" color="primary">
              <Icon name="paper-plane" />
              <span>Send the inquiry</span>
            </Button>
          </Flex>
        </form>
      </Card.Content>
    </Card>
  );
}

/** The inquiry, sent: thanks, what it asked for, and where to go next. */
export function InquirySent({ inquiry }: { inquiry: Inquiry }) {
  const first = inquiry.name.trim().split(/\s+/)[0];
  return (
    <Card>
      <Card.Content textAlign="centered" p="6">
        <Icon
          name="envelope-circle-check"
          size="large"
          textSize="3"
          radius="rounded"
          bgColor="success"
          backgroundColorShade="soft"
          textColor="success"
          colorShade="on-scheme"
        />
        <Title as="h2" textSize="3" textWeight="semibold" mt="4">
          Thanks, {first}. Your inquiry is in.
        </Title>
        <SubTitle as="p" textSize="5">
          Theo replies within one business day, usually sooner.
          {inquiry.pack
            ? ` The event pack is on its way to ${inquiry.email}.`
            : ''}
        </SubTitle>
        <Box
          shadow="shadowless"
          bgColor="scheme-main-ter"
          textAlign="left"
          mt="5"
        >
          <Columns isMultiline gap="3">
            {[
              ['calendar-day', inquiry.date ? formatDay(inquiry.date) : ''],
              ['user-group', `${inquiry.guests} guests`],
              ['door-open', inquiry.room],
              ['utensils', inquiry.menu],
            ].map(([icon, text]) => (
              <Column sizeTablet="half" key={icon}>
                <IconText
                  iconProps={{
                    name: icon,
                    textColor: 'primary',
                    colorShade: 'on-scheme',
                  }}
                  display="inline-flex"
                  flexWrap="nowrap"
                  textWeight="semibold"
                >
                  {text}
                </IconText>
              </Column>
            ))}
          </Columns>
        </Box>
        <Buttons isCentered mt="5">
          <Button as={Link} to="/menu" color="primary">
            <Icon name="utensils" />
            <span>See the menu</span>
          </Button>
          <Button as={Link} to="/">
            <Icon name="house" />
            <span>Back to the home page</span>
          </Button>
        </Buttons>
      </Card.Content>
    </Card>
  );
}

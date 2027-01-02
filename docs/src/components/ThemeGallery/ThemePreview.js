import { useState } from 'react';
import { AreaChart, PieChart } from '@allxsmith/bestax-charts';
import {
  Avatar,
  Avatars,
  Badge,
  Box,
  Button,
  Buttons,
  Calendar,
  Checkbox,
  Icon,
  IconButton,
  Input,
  Link,
  Navbar,
  Notification,
  Pagination,
  Paragraph,
  Progress,
  RadioCard,
  Rate,
  SegmentedControl,
  Select,
  Slider,
  Span,
  Stat,
  Steps,
  Strong,
  Switch,
  Tab,
  TabList,
  Table,
  Tabs,
  Tag,
  Tags,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import ThemeFrame from './ThemeFrame';
import './fonts';

/** The preview's own layout: one column of boxes, pairs side by side. */
const LAYOUT = `
  .theme-page { container-type: inline-size; }
  .kiln-nav { align-items: center; display: flex; flex: 1; gap: 0.75rem; justify-content: flex-end; padding-inline: 1rem; }
  .navbar { padding-block: 0.375rem; }
  .navbar-brand { width: 100%; }
  .kiln-body { display: grid; gap: 1rem; grid-template-columns: minmax(0, 1fr); padding: 1.5rem 1rem; }
  .kiln-body > *, .kiln-pair > * { margin-block: 0 !important; }
  .kiln-pair { display: grid; gap: 1rem; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .kiln-row { align-items: center; display: flex; flex-wrap: wrap; gap: 0.75rem 1rem; justify-content: space-between; }
  .kiln-weak { color: var(--bulma-text-weak); display: block; font-size: 0.875rem; }
  @container (max-width: 26rem) { .kiln-pair.is-wide { grid-template-columns: minmax(0, 1fr); } }
`;

const MONTHS = [
  { month: 'Aug', wheel: 34, glaze: 18 },
  { month: 'Sep', wheel: 48, glaze: 26 },
  { month: 'Oct', wheel: 44, glaze: 31 },
  { month: 'Nov', wheel: 63, glaze: 35 },
  { month: 'Dec', wheel: 81, glaze: 52 },
  { month: 'Jan', wheel: 74, glaze: 58 },
];
const SERIES = [
  { name: 'wheel', label: 'Wheel', color: 'primary' },
  { name: 'glaze', label: 'Glaze', color: 'warning' },
];
const KINDS = [
  { name: 'Wheel', value: 84, color: 'primary' },
  { name: 'Glaze', value: 52, color: 'warning' },
  { name: 'Raku', value: 31, color: 'info' },
  { name: 'Hand', value: 17, color: 'success' },
];
const CLASSES = [
  ['Wheel basics', 'Mon 6:30 PM', '3 left', 'success', 'Open'],
  ['Glaze lab', 'Wed 7:00 PM', '1 left', 'warning', 'Filling'],
  ['Raku night', 'Sat 5:00 PM', 'None', 'danger', 'Full'],
];
const KILNS = [
  ['Big Bertha', 'primary', 82],
  ['The little one', 'info', 46],
  ['Raku barrel', 'danger', 95],
];

/** The row of the preview that stands for a site's top bar. */
function TopBar() {
  return (
    <Navbar aria-label="Sample site">
      <Navbar.Brand>
        <Navbar.Item as="div">
          <Icon
            name="fire-flame-curved"
            textColor="primary"
            colorShade="on-scheme"
          />
          <Strong ml="2">Kilnhouse</Strong>
        </Navbar.Item>
        <div className="kiln-nav">
          <Badge content={3} color="danger">
            <IconButton
              icon={<Icon name="bell" />}
              aria-label="3 new messages"
            />
          </Badge>
          <Avatar name="Robin Marsh" color="primary" size="32x32" />
        </div>
      </Navbar.Brand>
    </Navbar>
  );
}

function Opening() {
  return (
    <div>
      <Tag color="primary" isSoft mb="3">
        Winter term
      </Tag>
      <Title as="h3" textSize="2" mb="3">
        Wheel nights are filling up
      </Title>
      <Paragraph mb="4">
        Six weeks, eight people and one very hot kiln. Read{' '}
        <Link href="#preview">what to bring</Link>.
      </Paragraph>
      <Buttons mb="0">
        <Button color="primary">
          <Icon name="calendar-check" />
          <span>Book a seat</span>
        </Button>
        <Button>See times</Button>
      </Buttons>
    </div>
  );
}

function Bookings() {
  return (
    <Box>
      <div className="kiln-row">
        <Title as="h4" textSize="5" mb="0">
          Bookings
        </Title>
        <SegmentedControl
          aria-label="Range"
          size="small"
          color="primary"
          defaultValue="term"
          mb="0"
        >
          <SegmentedControl.Segment value="term">Term</SegmentedControl.Segment>
          <SegmentedControl.Segment value="year">Year</SegmentedControl.Segment>
        </SegmentedControl>
      </div>
      <AreaChart
        label="Bookings by month"
        data={MONTHS}
        dataKey="month"
        series={SERIES}
        height={200}
        hasLegend
        mt="4"
      />
    </Box>
  );
}

function Schedule() {
  const [page, setPage] = useState(1);
  return (
    <Box>
      <Tabs>
        <TabList>
          <Tab index={0}>This week</Tab>
          <Tab index={1}>Next week</Tab>
          <Tab index={2}>Past</Tab>
        </TabList>
      </Tabs>
      <Table isFullwidth isHoverable mb="4">
        <Thead>
          <Tr>
            <Th>Class</Th>
            <Th>Seats</Th>
            <Th>Status</Th>
          </Tr>
        </Thead>
        <Tbody>
          {CLASSES.map(([name, time, seats, color, status]) => (
            <Tr key={name}>
              <Td>
                <Strong>{name}</Strong>
                <Span className="kiln-weak">{time}</Span>
              </Td>
              <Td>{seats}</Td>
              <Td>
                <Tag color={color} isSoft>
                  {status}
                </Tag>
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
      <Pagination
        aria-label="Classes"
        size="small"
        total={3}
        current={page}
        onPageChange={setPage}
        mb="0"
      />
    </Box>
  );
}

function Booking() {
  const [people, setPeople] = useState(3);
  return (
    <Box>
      <Title as="h4" textSize="5">
        Hold a seat
      </Title>
      <Input
        label="Email"
        type="email"
        placeholder="you@studio.example"
        iconLeftName="envelope"
      />
      <Select label="Class" isExpanded defaultValue="Wheel basics">
        <option>Wheel basics</option>
        <option>Glaze lab</option>
      </Select>
      <div className="kiln-pair is-wide">
        <RadioCard
          name="length"
          value="term"
          color="primary"
          title="Whole term"
          description="Six weeks, $240"
          defaultChecked
        />
        <RadioCard
          name="length"
          value="night"
          color="primary"
          title="One night"
          description="Try it, $45"
        />
      </div>
      <Paragraph mt="4" mb="2">
        <Strong>People: {people}</Strong>
      </Paragraph>
      <Slider
        ariaLabel="People"
        min={1}
        max={8}
        value={people}
        onChange={setPeople}
        color="primary"
        mb="4"
      />
      <div className="kiln-row">
        <Switch defaultChecked color="primary">
          Text me a reminder
        </Switch>
        <Switch defaultChecked color="success">
          Bring an apron
        </Switch>
        <Switch color="primary">Left-handed wheel</Switch>
        <Checkbox defaultChecked color="primary">
          Add me to the list
        </Checkbox>
      </div>
      <Button color="primary" isFullwidth mt="5">
        Hold my seat
      </Button>
    </Box>
  );
}

/** The whole sample page: what each theme's own page shows, twice. */
function SamplePage() {
  return (
    <>
      <TopBar />
      <div className="kiln-body">
        <Opening />
        <div className="kiln-pair">
          <Box>
            <Stat label="Seats booked" value="184" change={0.12} />
          </Box>
          <Box>
            <Stat label="Kiln hours" value="61" change={-0.04} />
          </Box>
        </div>
        <Bookings />
        <div className="kiln-pair is-wide">
          <Box>
            <Title as="h4" textSize="5" mb="3">
              Seats by class
            </Title>
            <PieChart
              label="Seats by class"
              data={KINDS}
              isDonut
              centerLabel="184"
              height={190}
            />
          </Box>
          <Box>
            <Title as="h4" textSize="5" mb="3">
              Kilns
            </Title>
            {KILNS.map(([name, color, heat]) => (
              <div key={name}>
                <div className="kiln-row">
                  <span>{name}</span>
                  <Span className="kiln-weak">{heat}%</Span>
                </div>
                <Progress
                  color={color}
                  size="small"
                  value={heat}
                  max={100}
                  aria-label={`${name}, heat`}
                  mt="1"
                  mb="4"
                />
              </div>
            ))}
            <Rate label="How was it?" defaultValue={4} color="warning" mb="0" />
          </Box>
        </div>
        <Schedule />
        <Booking />
        <Box>
          <Title as="h4" textSize="5">
            Pick a night
          </Title>
          <Calendar
            aria-label="Pick a night"
            defaultValue={new Date(2027, 0, 14)}
            color="primary"
            isFullwidth
          />
        </Box>
        <Box>
          <Steps
            aria-label="From clay to shelf"
            color="link"
            value={1}
            items={[{ label: 'Throw' }, { label: 'Glaze' }, { label: 'Fire' }]}
          />
        </Box>
        <Notification color="warning" isSoft>
          Saturday&rsquo;s firing starts an hour early.
        </Notification>
        <div className="kiln-row">
          <Avatars size="32x32" max={4}>
            <Avatar name="Robin Marsh" color="primary" />
            <Avatar name="Noor Haddad" color="info" />
            <Avatar name="Sam Okafor" color="success" />
            <Avatar name="Kit Larsen" color="danger" />
          </Avatars>
          <Tags mb="0">
            <Tag color="primary">New</Tag>
            <Tag color="info">Beginner</Tag>
            <Tag color="success">Kids</Tag>
          </Tags>
        </div>
        <Buttons>
          <Button size="small" color="link">
            Link
          </Button>
          <Button size="small" color="info">
            Info
          </Button>
          <Button size="small" color="success">
            Success
          </Button>
          <Button size="small" color="warning">
            Warning
          </Button>
          <Button size="small" color="danger">
            Danger
          </Button>
        </Buttons>
      </div>
    </>
  );
}

/** The few pieces a theme's card shows. */
function SampleCard() {
  return (
    <div className="kiln-body">
      <div>
        <Title as="p" size="4" mb="2">
          Wheel nights
        </Title>
        <Paragraph mb="0">Six weeks and one very hot kiln.</Paragraph>
      </div>
      <Box p="4">
        <AreaChart
          label="Bookings by month"
          data={MONTHS}
          dataKey="month"
          series={SERIES}
          height={110}
          hasTooltip={false}
          hasYAxis={false}
        />
      </Box>
      <div className="kiln-row">
        <Buttons mb="0">
          <Button color="primary">Book</Button>
          <Button>Times</Button>
        </Buttons>
        <Switch defaultChecked color="primary" aria-label="Remind me" />
      </div>
    </div>
  );
}

/** A theme on sample components, in one scheme: a page of them, or a card's. */
export default function ThemePreview({ css, scheme, isCard = false }) {
  return (
    <ThemeFrame css={css} scheme={scheme} extraStyles={LAYOUT}>
      {isCard ? <SampleCard /> : <SamplePage />}
    </ThemeFrame>
  );
}

import { useState } from 'react';
import {
  createBrowserRouter,
  type RouteObject,
  useLocation,
} from 'react-router';
import { RouterProvider } from 'react-router/dom';
import {
  AppFrame,
  Avatar,
  Button,
  Icon,
  Navbar,
  Paragraph,
  Section,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  ChannelList,
  ChannelNav,
  type ListChannel,
  type ListHelper,
  type ListPerson,
  type ListPlace,
} from './blocks/channel-list';

// The block on its own, in an AppFrame's column: an invented bicycle maker's
// team, a minute into a call. The column folds itself at a tablet's width.
const PLACES: ListPlace[] = [
  { id: 'needs', name: 'Needs you', icon: 'hand', to: '/needs', count: 3 },
  { id: 'agenda', name: 'Agenda', icon: 'calendar', to: '/agenda' },
  { id: 'board', name: 'Noticeboard', icon: 'thumbtack', to: '/board' },
];

const CHANNELS: ListChannel[] = [
  {
    id: 'haywain',
    name: 'Haywain launch',
    icon: 'bicycle',
    to: '/c/haywain',
    live: { title: 'Label proof', time: '1:15' },
  },
  {
    id: 'desk',
    name: 'Front desk',
    icon: 'bell-concierge',
    to: '/c/desk',
    isUnread: true,
  },
  { id: 'frames', name: 'Frames', icon: 'ruler-combined', to: '/c/frames' },
  {
    id: 'paint',
    name: 'Paint and labels',
    icon: 'paint-roller',
    to: '/c/paint',
    isUnread: true,
    mentions: 1,
  },
  {
    id: 'wheels',
    name: 'Wheels and brakes',
    icon: 'dharmachakra',
    to: '/c/wheels',
  },
  {
    id: 'orders',
    name: 'Orders',
    icon: 'clipboard-list',
    to: '/c/orders',
    isUnread: true,
  },
  {
    id: 'dealers',
    name: 'Dealers',
    icon: 'shop',
    to: '/c/dealers',
    isQuiet: true,
  },
  {
    id: 'tea',
    name: 'Tea break',
    icon: 'mug-hot',
    to: '/c/tea',
    isUnread: true,
  },
];

const PEOPLE: ListPerson[] = [
  ['mabry', 'Mabry Lowell', 'here', 'Reading the call', 1],
  ['greer', 'Greer Renwick', 'call', 'Talking in the call'],
  ['perrin', 'Perrin Tollefsen', 'call', 'Talking in the call'],
  ['yusra', 'Yusra Kestner', 'call', 'Talking in the call'],
  ['ludo', 'Ludo Pellham', 'here', 'Listening to the call'],
  ['joss', 'Joss Birdwell', 'quiet', 'Loading vans, slow to reply'],
  ['edda', 'Edda Marchbank', 'away', 'On a train until 3:00 PM'],
].map(([id, name, state, now, unread]) => ({
  id: id as string,
  name: name as string,
  state: state as ListPerson['state'],
  now: now as string,
  unread: unread as number | undefined,
  to: `/p/${id}`,
}));

const HELPERS: ListHelper[] = [
  { id: 'jot', name: 'Jot', about: 'AI, suggests', to: '/h/jot' },
  {
    id: 'stock',
    name: 'Stock count',
    about: 'Automatic',
    icon: 'boxes-stacked',
    to: '/h/stock',
  },
];

const ALL = [...PLACES, ...CHANNELS, ...PEOPLE, ...HELPERS];

function Frame() {
  const { pathname } = useLocation();
  const open = ALL.find(item => item.to === pathname) ?? CHANNELS[0];
  const [found, setFound] = useState(0);
  const [asked, setAsked] = useState('');
  const [isDark, setIsDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches
  );
  return (
    <AppFrame
      breakpoint="tablet"
      defaultNavCollapsed={window.innerWidth < 1024}
    >
      <AppFrame.Header>
        <Navbar aria-label="App">
          <Navbar.Brand>
            <Navbar.Item as="div">
              <Strong>Channel list</Strong>
            </Navbar.Item>
            <AppFrame.Burger aria-label="Channels" ml="0" />
          </Navbar.Brand>
        </Navbar>
      </AppFrame.Header>
      <ChannelNav aria-label="Channels" storageKey="channel-list-preview">
        <ChannelList
          team={{
            name: 'Marrowby Cycles',
            detail: 'A bicycle workshop',
            mark: <Avatar name="Marrowby Cycles" size={32} shape="rounded" />,
          }}
          places={PLACES}
          channels={CHANNELS}
          people={PEOPLE}
          helpers={HELPERS}
          activeId={open.id}
          clocks={[
            { name: 'Corrow', time: '1:17 PM' },
            { name: 'Saltern Bay', time: '10:17 AM' },
          ]}
          onFind={() => setFound(count => count + 1)}
          onAddChannel={() => setAsked('a channel')}
          onAddPerson={() => setAsked('someone to invite')}
        />
      </ChannelNav>
      <AppFrame.Main>
        <Section>
          <Title as="h1" textSize="4">
            {open.name}
          </Title>
          <Paragraph>
            Drag the column’s edge, or focus it and press an arrow key. Enter
            folds it.
          </Paragraph>
          <Paragraph role="status">
            {found > 0 && `Find was pressed, ${found} so far.`}
          </Paragraph>
          <Paragraph role="status">{asked && `Asked for ${asked}.`}</Paragraph>
          <Button
            onClick={() => {
              document.documentElement.dataset.theme = isDark
                ? 'light'
                : 'dark';
              setIsDark(!isDark);
            }}
          >
            <Icon name={isDark ? 'sun' : 'moon'} />
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </Button>
        </Section>
      </AppFrame.Main>
    </AppFrame>
  );
}

const routes: RouteObject[] = [{ path: '*', Component: Frame }];

const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});

export default function App() {
  return <RouterProvider router={router} />;
}

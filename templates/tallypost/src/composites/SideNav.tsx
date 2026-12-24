// What the frame's column holds: the brand, New message, the boxes with their
// counts, the labels, and who's signed in.
import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSubmit } from 'react-router';
import {
  Block,
  Button,
  ColorSwatch,
  Divider,
  Dropdown,
  Flex,
  Icon,
  IconButton,
  Menu,
  Paragraph,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { mailApi } from '../api';
import { SchemeSwitch } from '../blocks/color-scheme';
import { BOXES, inBox, labelBox } from '../boxes';
import { Face } from './Bits';
import { Mark } from './Mark';
import { useApp } from './useApp';
import { useMail } from './useMail';

export function Logo() {
  return (
    <Span display="inline-flex" alignItems="center" gap="1">
      <Icon size="medium" bgColor="primary" textColor="white" radius="normal">
        <Mark />
      </Icon>
      <Strong textSize="5">Tallypost</Strong>
    </Span>
  );
}

function Row({
  to,
  icon,
  name,
  count,
  current,
}: {
  to: string;
  icon: ReactNode;
  name: string;
  count?: number;
  current: boolean;
}) {
  // A message being written stays open from one page to the next.
  const { search } = useLocation();
  const composing = new URLSearchParams(search).get('compose');
  const kept =
    composing && `${to.includes('?') ? '&' : '?'}compose=${composing}`;
  return (
    <Menu.Item
      as={Link}
      to={`${to}${kept ?? ''}`}
      icon={icon}
      active={current}
      aria-current={current ? 'page' : undefined}
    >
      {name}
      {count ? (
        <Span textSize="7" className="count">
          {count}
        </Span>
      ) : null}
    </Menu.Item>
  );
}

export function SideNav({ onShortcuts }: { onShortcuts: () => void }) {
  const mail = useMail();
  const { conversations: all, labels, drafts, searches, me } = mail;
  const { write, send } = useApp();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const submit = useSubmit();
  const status = new URLSearchParams(search).get('status');
  const under = (path: string) =>
    pathname === path || pathname.startsWith(`${path}/`);
  const inbox = under(BOXES.inbox.path);
  return (
    <Flex flexDirection="column" className="side">
      <Flex justifyContent="space-between" alignItems="center" mb="3">
        <Link to="/app/inbox" className="home" aria-label="Tallypost, inbox">
          <Logo />
        </Link>
        <IconButton
          as={Link}
          to="/app/search"
          icon="magnifying-glass"
          color="text"
          aria-label="Search"
        />
      </Flex>
      <Button
        color="primary"
        isFullwidth
        mb="3"
        id="new-message"
        onClick={() => write()}
      >
        <Icon name="pen-to-square" />
        <Span>New message</Span>
      </Button>
      <Menu>
        <Menu.List>
          {Object.values(BOXES).map(box => (
            <Row
              key={box.path}
              to={box.path}
              icon={<Icon name={box.icon} />}
              name={box.name}
              count={inBox(all, box, 'open').length}
              current={under(box.path) && (box !== BOXES.inbox || !status)}
            />
          ))}
          <Row
            to="/app/inbox?status=waiting"
            icon={<Icon name="hourglass-half" />}
            name="Waiting"
            count={inBox(all, BOXES.inbox, 'waiting').length}
            current={inbox && status === 'waiting'}
          />
          <Row
            to="/app/inbox?status=done"
            icon={<Icon name="circle-check" />}
            name="Done"
            current={inbox && status === 'done'}
          />
          <Row
            to="/app/drafts"
            icon={<Icon name="file-lines" />}
            name="Drafts"
            count={drafts.length}
            current={under('/app/drafts')}
          />
        </Menu.List>
        <Menu.Label>Labels</Menu.Label>
        <Menu.List>
          {labels.map(label => (
            <Row
              key={label.id}
              to={labelBox(label).path}
              icon={
                <ColorSwatch
                  color={label.color}
                  isRounded
                  aria-hidden
                  className="dot"
                />
              }
              name={label.name}
              current={under(labelBox(label).path)}
            />
          ))}
        </Menu.List>
        {searches.length > 0 && (
          <>
            <Menu.Label>Saved searches</Menu.Label>
            <Menu.List>
              {searches.map(one => (
                <Row
                  key={one.id}
                  to={`/app/search?${one.query}`}
                  icon={<Icon name="magnifying-glass" />}
                  name={one.name}
                  current={under('/app/search') && search === `?${one.query}`}
                />
              ))}
            </Menu.List>
          </>
        )}
      </Menu>
      <Block mt="auto" mb="0" pt="4">
        <Divider my="2" />
        <Menu>
          <Menu.List>
            <Row
              to="/app/settings/labels"
              icon={<Icon name="gear" />}
              name="Settings"
              current={under('/app/settings')}
            />
          </Menu.List>
        </Menu>
        <Flex alignItems="center" gap="1" pt="2">
          <Face who="me" size={32} />
          <Block mb="0" flexGrow="1" className="shrinks">
            <Strong display="block" className="one-line">
              {me}
            </Strong>
            <Paragraph textSize="7">Loonwater Paddle Co.</Paragraph>
          </Block>
          <Dropdown
            up
            right
            icon="ellipsis"
            label={`${me}’s menu`}
            className="is-quiet"
          >
            <Block px="4" py="2" mb="0">
              <SchemeSwitch />
            </Block>
            <Dropdown.Divider />
            <Dropdown.Item as="button" onClick={onShortcuts}>
              <Icon name="keyboard" mr="2" />
              Keyboard shortcuts
            </Dropdown.Item>
            <Dropdown.Item
              as="button"
              onClick={() => navigate('/app/account/security')}
            >
              <Icon name="shield-halved" mr="2" />
              Security
            </Dropdown.Item>
            <Dropdown.Item
              as="button"
              onClick={() =>
                send(mailApi.reset, 'The demo’s mail is back as it started.')
              }
            >
              <Icon name="rotate-left" mr="2" />
              Reset the demo’s mail
            </Dropdown.Item>
            <Dropdown.Divider />
            <Dropdown.Item
              as="button"
              onClick={() =>
                submit(null, { method: 'post', action: '/sign-out' })
              }
            >
              <Icon name="right-from-bracket" mr="2" />
              Sign out
            </Dropdown.Item>
          </Dropdown>
        </Flex>
      </Block>
    </Flex>
  );
}

// The team's settings: labels, rules, saved replies and who's on the team.
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Container,
  Dropdown,
  Flex,
  Paragraph,
  Section,
  Span,
  Strong,
  Tabs,
  Title,
} from '@allxsmith/bestax-bulma';
import { mailApi, type Lists } from '../api';
import { PEOPLE, TEAM } from '../data/seed';
import { AwayTag, Face } from '../composites/Bits';
import { useNarrow } from '../composites/media';
import { PhoneBar } from '../composites/PhoneBar';
import { YourTimeAway } from '../composites/TimeAway';
import { useApp } from '../composites/useApp';
import { useAway } from '../composites/useAway';
import { useKept } from '../composites/useKept';
import { useMail } from '../composites/useMail';

const PAGES = {
  labels: 'Labels',
  rules: 'Rules',
  replies: 'Saved replies',
  team: 'Team',
};

export function SettingsPage({
  page,
  intro,
  action,
  children,
}: {
  page: keyof typeof PAGES;
  intro: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const isNarrow = useNarrow();
  const kept = useKept();
  return (
    <>
      {isNarrow && <PhoneBar title="Settings" />}
      <Section px={isNarrow ? '4' : '6'} py={isNarrow ? '2' : '5'}>
        <Container className="settings">
          {!isNarrow && (
            <Title as="h1" textSize="4" mb="3">
              Settings
            </Title>
          )}
          <Tabs mb="4">
            <ul>
              {Object.entries(PAGES).map(([id, name]) => (
                <Tabs.Item key={id} active={id === page}>
                  <Link
                    to={kept(`/app/settings/${id}`)}
                    aria-current={id === page ? 'page' : undefined}
                  >
                    {name}
                  </Link>
                </Tabs.Item>
              ))}
            </ul>
          </Tabs>
          <Title as="h2" visibility="sr-only">
            {PAGES[page]}
          </Title>
          <Flex
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap="3"
            mb="4"
          >
            <Paragraph>{intro}</Paragraph>
            {action}
          </Flex>
          {children}
        </Container>
      </Section>
    </>
  );
}

/** Moves one up or down its list, from a menu that works without a drag. */
export function MoveMenu({
  list,
  id,
  name,
}: {
  list: keyof Lists;
  id: string;
  name: string;
}) {
  const mail = useMail();
  const { send } = useApp();
  const ids = (mail[list] as { id: string }[]).map(one => one.id);
  const at = ids.indexOf(id);
  const move = (to: number) => {
    const next = ids.filter(one => one !== id);
    next.splice(to, 0, id);
    void send(
      () => mailApi.order(list, next),
      `${name} is now ${to + 1} of ${ids.length}`
    );
  };
  return (
    <Dropdown
      icon="grip-vertical"
      label={`Move ${name}`}
      className="is-small is-quiet"
      disabled={ids.length < 2}
    >
      <Dropdown.Item as="button" disabled={at === 0} onClick={() => move(0)}>
        To the top
      </Dropdown.Item>
      <Dropdown.Item
        as="button"
        disabled={at === 0}
        onClick={() => move(at - 1)}
      >
        Up one
      </Dropdown.Item>
      <Dropdown.Item
        as="button"
        disabled={at === ids.length - 1}
        onClick={() => move(at + 1)}
      >
        Down one
      </Dropdown.Item>
      <Dropdown.Item
        as="button"
        disabled={at === ids.length - 1}
        onClick={() => move(ids.length - 1)}
      >
        To the bottom
      </Dropdown.Item>
    </Dropdown>
  );
}

export function TeamSettings() {
  const { personName, openFor, rules } = useMail();
  const { awayOf } = useAway();
  return (
    <SettingsPage
      page="team"
      intro="Everyone here answers hello@loonwater.example."
    >
      <YourTimeAway />
      <Box p="0">
        <ul role="list">
          {PEOPLE.map(who => {
            const sent = rules.filter(rule => rule.on && rule.who === who);
            const away = awayOf(who);
            return (
              <li key={who} className="ruled">
                <Flex alignItems="center" gap="2" px="4" py="3">
                  <Face who={who} size={40} />
                  <Block mb="0" flexGrow="1" className="shrinks">
                    <Strong display="block">
                      {personName(who)}
                      {who === 'me' && ' (you)'}
                    </Strong>
                    <Span display="block" textSize="7">
                      {TEAM[who].role}
                      {sent.length > 0 &&
                        `. Gets mail from the ${sent.length > 1 ? 'rules' : 'rule'} ${sent.map(r => r.name).join(', ')}${away?.isNow ? ' when back' : ''}`}
                    </Span>
                    {away?.isNow ? (
                      <AwayTag>{away.words}</AwayTag>
                    ) : (
                      away && (
                        <Span display="block" textSize="7">
                          {away.words}
                        </Span>
                      )
                    )}
                  </Block>
                  <Span textSize="7" flexShrink="0">
                    {openFor(who)} open
                  </Span>
                </Flex>
              </li>
            );
          })}
        </ul>
      </Box>
    </SettingsPage>
  );
}

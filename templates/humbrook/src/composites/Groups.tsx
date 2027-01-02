// The room in groups: splitting it, seeing them at work, and sitting in one.
import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Dialog,
  Flex,
  Icon,
  Input,
  Numberinput,
  Paragraph,
  Span,
  StatusRegion,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { clockTime } from '../blocks/message-feed';
import {
  speakingTime,
  useTeam,
  useTeamTime,
  useTeamView,
} from '../blocks/scripted-team';
import type { TeamCall } from '../blocks/scripted-team';
import {
  breakAt,
  groupsOf,
  splitAt,
  type Group,
  type Split,
} from '../data/bigRoom';
import { DEALERS } from '../data/dealers';
import { ME } from '../data/script';
import { Disc } from './Audience';
import { Face } from './Face';
import { useHumbrook } from './humbrook';
import { useAct } from './useBigRoom';
import { useWidth } from './useWidth';
import { counted } from './words';

/** The groups there'd be, each with who leads it and how many are in it. */
export function GroupList({ count }: { count: number }) {
  const { person } = useHumbrook();
  return (
    <ul className="group-list">
      {groupsOf(count).map(({ id, name, dealers }) => (
        <li key={id}>
          <Face id={id} size={28} />
          <span>{name}</span>
          <Span className="is-quiet" textSize="7">
            {id === ME ? 'You' : person(id)?.first}, {dealers.length} dealers
          </Span>
        </li>
      ))}
    </ul>
  );
}

export function SplitForm({
  isGreerIn,
  onClose,
}: {
  /** A fourth group is Greer's to lead. */
  isGreerIn: boolean;
  onClose: () => void;
}) {
  const act = useAct();
  const [groups, setGroups] = useState(3);
  const [minutes, setMinutes] = useState(5);
  return (
    <Dialog
      isOpen
      portal
      className="knock-form"
      icon={null}
      title="Split into groups"
      aria-describedby="split-about"
      confirmText="Split the room"
      onConfirm={() => {
        act({ does: 'split', groups, minutes });
        onClose();
      }}
      onCancel={onClose}
      message={
        <>
          <Paragraph id="split-about" mb="4">
            {DEALERS.length} dealers, shared out evenly. Each group has someone
            from Marrowby{isGreerIn ? '.' : ', so a fourth waits for Greer.'}
          </Paragraph>
          <Columns isMobile gap="3">
            <Column>
              <Numberinput
                label="Groups"
                value={groups}
                onChange={setGroups}
                min={2}
                max={isGreerIn ? 4 : 3}
                labels={{
                  increase: 'One group more',
                  decrease: 'One group less',
                }}
              />
            </Column>
            <Column>
              <Numberinput
                label="Minutes"
                value={minutes}
                onChange={setMinutes}
                min={1}
                max={15}
                labels={{
                  increase: 'A minute more',
                  decrease: 'A minute less',
                }}
              />
            </Column>
          </Columns>
          <GroupList count={groups} />
        </>
      }
    />
  );
}

/** A line for every group at once. */
function TellForm({ onClose }: { onClose: () => void }) {
  const act = useAct();
  const [text, setText] = useState('');
  const [isEmpty, setIsEmpty] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const send = () => {
    if (!text.trim()) {
      setIsEmpty(true);
      boxRef.current?.querySelector('input')?.focus();
      return;
    }
    act({ does: 'tell', text: text.trim() });
    onClose();
  };
  return (
    <Dialog
      isOpen
      portal
      className="knock-form"
      icon={null}
      title="Tell every group"
      confirmText="Tell them"
      onConfirm={send}
      onCancel={onClose}
      message={
        <div ref={boxRef}>
          <form
            onSubmit={event => {
              event.preventDefault();
              send();
            }}
          >
            <Input
              label="What everyone should know"
              value={text}
              maxLength={200}
              autoComplete="off"
              placeholder="Two minutes left"
              onChange={event => setText(event.target.value)}
              color={isEmpty && !text.trim() ? 'danger' : undefined}
              message={
                isEmpty && !text.trim()
                  ? 'Write what to tell them'
                  : 'It shows in each group, from you.'
              }
            />
          </form>
        </div>
      }
    />
  );
}

function GroupCard({ group, onGo }: { group: Group; onGo: () => void }) {
  const { people, person } = useHumbrook();
  const { id, name, dealers, table } = group;
  const isMine = id === ME;
  return (
    <li className={isMine ? 'is-mine' : undefined}>
      <Box className="group-card" mb="0">
        <Flex alignItems="center" gap="3">
          <Face id={id} size={38} />
          <div>
            <Title as="h3" textSize="6" mb="0">
              {name}
            </Title>
            <Paragraph className="is-quiet" textSize="7" mb="0">
              {isMine ? 'You lead this one' : `${person(id)?.first} leads`},{' '}
              {dealers.length} dealers
            </Paragraph>
          </div>
        </Flex>
        <ul className="group-people">
          {dealers.map(who => (
            <li key={who}>
              <Disc id={who} size={42} />
              {people.find(one => one.id === who)?.first}
            </li>
          ))}
        </ul>
        <Paragraph className="group-table" textSize="7" mb="0">
          {isMine ? (
            'Waiting for you to start.'
          ) : (
            <>
              <Span className="is-quiet">On the table:</Span> {table}
            </>
          )}
        </Paragraph>
        <div>
          <Button
            size="small"
            color={isMine ? 'primary' : undefined}
            onClick={onGo}
          >
            <Icon name="door-open" size="small" />
            <Span>
              {isMine ? 'Go to your group' : 'Look in'}
              {!isMine && <Span visibility="sr-only"> on {name}</Span>}
            </Span>
          </Button>
        </div>
      </Box>
    </li>
  );
}

/** A group from inside, for as long as the host is in it. */
function InGroup({ split, left }: { split: Split; left: string }) {
  const act = useAct();
  const { people, person } = useHumbrook();
  const { heard, inside } = split;
  const group = split.groups.find(({ id }) => id === inside)!;
  const isMine = inside === ME;
  const [text, setText] = useState('');
  const headRef = useRef<HTMLDivElement>(null);
  useEffect(() => focusIfLost(headRef.current?.querySelector('h2')), []);
  const endRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [heard.length]);
  return (
    <div className="in-group">
      <Flex alignItems="center" gap="3" flexWrap="wrap">
        <Face id={group.id} size={44} />
        <div className="in-group-name" ref={headRef}>
          <Title as="h2" textSize="5" mb="0" tabIndex={-1}>
            {group.name}
          </Title>
          <Paragraph className="is-quiet" textSize="7" mb="0">
            {isMine ? 'You lead this one' : `${person(group.id)?.first} leads`}.
            Back together in {left}.
          </Paragraph>
        </div>
        <Button size="small" onClick={() => act({ does: 'look' })}>
          <Icon name="door-closed" size="small" />
          <Span>Leave the group</Span>
        </Button>
      </Flex>
      <Paragraph className="live-call-note is-boxed" mb="0">
        <Icon name="user-shield" size="small" />
        <span>
          {isMine
            ? 'What’s said here stays in the group, except what you bring back to the stage.'
            : 'They can all see that you came in. You hear what’s said while you’re here, and nothing from before.'}
        </span>
      </Paragraph>
      <ol
        className="in-group-words"
        role="log"
        aria-label={`What’s said in ${group.name}`}
      >
        {heard.map(({ id, who, text: words, isNote }) => (
          <li key={id} className={isNote ? 'is-note' : undefined}>
            {who && <Disc id={who} size={30} />}
            <span>
              {who && (
                <Strong>
                  {who === ME
                    ? 'You'
                    : people.find(one => one.id === who)?.first}
                </Strong>
              )}
              <span>{words}</span>
            </span>
          </li>
        ))}
        <li ref={endRef} aria-hidden="true" className="in-group-end" />
      </ol>
      {isMine && (
        <form
          className="say-box"
          onSubmit={event => {
            event.preventDefault();
            if (!text.trim()) return;
            act({ does: 'say', text: text.trim() });
            setText('');
          }}
        >
          <Input
            aria-label="Type what you’d say to your group"
            placeholder="Type what you’d say"
            value={text}
            maxLength={500}
            autoComplete="off"
            onChange={event => setText(event.target.value)}
          />
          <Button type="submit" color="primary">
            <Icon name="comment" size="small" />
            <Span>Say it</Span>
          </Button>
        </form>
      )}
    </div>
  );
}

/** The room while it's in groups, for whoever runs it. */
export function GroupsAtWork({ call }: { call: TeamCall }) {
  const act = useAct();
  const now = useTeamTime();
  const { kept } = useTeamView();
  const { script, me } = useTeam();
  const first = script.people.find(({ id }) => id === me)?.first ?? '';
  const isPhone = useWidth() === 'phone';
  const [isTelling, setIsTelling] = useState(false);
  const headRef = useRef<HTMLDivElement>(null);
  const split = splitAt(call, kept, now, { first, speakingTime });
  const isInside = Boolean(split?.inside);
  useEffect(() => {
    if (!isInside) focusIfLost(headRef.current?.querySelector('h2'));
  }, [isInside]);
  const pause = breakAt(call, call.seconds);
  if (!split || !pause) return null;
  const left = clockTime(Math.max(0, pause.to - call.seconds));
  const { told } = split;
  // Theirs comes first on a phone, where only one shows at a time.
  const groups = isPhone
    ? split.groups.toSorted((a, b) => Number(b.id === ME) - Number(a.id === ME))
    : split.groups;
  const does = (
    <Buttons className="groups-does" mb="0">
      <Button
        size={isPhone ? undefined : 'small'}
        onClick={() => setIsTelling(true)}
      >
        <Icon name="bullhorn" size="small" />
        <Span>{isPhone ? 'Tell them' : 'Tell every group'}</Span>
      </Button>
      <Button
        size={isPhone ? undefined : 'small'}
        color="primary"
        onClick={() => act({ does: 'back' })}
      >
        <Icon name="people-group" size="small" />
        <Span>{isPhone ? 'Bring all back' : 'Bring everyone back'}</Span>
      </Button>
    </Buttons>
  );
  return (
    <div className="groups">
      {split.inside ? (
        <InGroup split={split} left={left} />
      ) : (
        <>
          <Flex alignItems="center" flexWrap="wrap" gap="3">
            <div className="groups-name" ref={headRef}>
              <Title as="h2" textSize="5" mb="0" tabIndex={-1}>
                {counted(groups.length)} groups, back together in {left}
              </Title>
              <Paragraph className="is-quiet" mb="0">
                Everyone is in a group. Nobody’s words leave it, except what its
                lead brings back.
              </Paragraph>
            </div>
            {!isPhone && does}
          </Flex>
          {told.length > 0 && (
            <Paragraph textSize="7" mb="0">
              <Icon name="bullhorn" size="small" mr="2" />
              You told every group: <Strong>{told.at(-1)!.text}</Strong>
            </Paragraph>
          )}
          <ul className="group-cards">
            {groups.map(group => (
              <GroupCard
                key={group.id}
                group={group}
                onGo={() => act({ does: 'look', group: group.id })}
              />
            ))}
          </ul>
          <div className="live-call-note is-boxed groups-foot">
            <Icon name="clock" size="small" />
            <span>
              At zero, everyone comes back to the stage by themselves. You can
              give them two more minutes.
            </span>
            <Button size="small" onClick={() => act({ does: 'more' })}>
              Two more minutes
            </Button>
          </div>
          {isPhone && does}
        </>
      )}
      {isTelling && <TellForm onClose={() => setIsTelling(false)} />}
      <StatusRegion
        items={told.map(({ id, text }) => ({ id, text }))}
        describe={({ text }) => `You told every group: ${text}`}
      />
    </div>
  );
}

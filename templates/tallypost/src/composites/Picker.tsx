// The question a key, a menu or a button asks of one conversation or several:
// who takes it, which labels it has, or when it should be back.
import { useState } from 'react';
import {
  Buttons,
  Button,
  Checkbox,
  ColorSwatch,
  Flex,
  Icon,
  Menu,
  Modal,
  Span,
} from '@allxsmith/bestax-bulma';
import type { Change } from '../api';
import { PEOPLE, TODAY, type Label } from '../data/seed';
import { addMinutes, back, clock } from '../dates';
import { Face, howMany } from './Bits';
import { useApp, type Question } from './useApp';
import { useAway } from './useAway';
import { useMail } from './useMail';

const LATER: [string, string][] = [
  ['This afternoon', `${TODAY}T13:00`],
  ['Tomorrow morning', addMinutes(`${TODAY}T08:00`, 24 * 60)],
  ['Next week', addMinutes(`${TODAY}T08:00`, 7 * 24 * 60)],
];

const TITLE: Record<Question, string> = {
  assign: 'Who takes this?',
  label: 'Labels',
  snooze: 'Bring it back when?',
};

function LabelRow({ label, ids }: { label: Label; ids: string[] }) {
  const { find } = useMail();
  const { act } = useApp();
  const having = ids.filter(id => find(id)?.labels.includes(label.id)).length;
  const all = having === ids.length;
  return (
    <Checkbox
      display="block"
      py="2"
      checked={all}
      indeterminate={having > 0 && !all}
      onChange={() =>
        act(
          ids,
          all ? { dropLabel: label.id } : { addLabel: label.id },
          `${label.name} ${all ? 'taken off' : 'added'}`
        )
      }
    >
      <ColorSwatch
        color={label.color}
        isRounded
        aria-hidden
        className="dot"
        mx="2"
      />
      {label.name}
    </Checkbox>
  );
}

export function Picker({
  asked,
  onClose,
}: {
  asked: { question: Question; ids: string[] } | null;
  onClose: () => void;
}) {
  const { labels, openFor, personName, find, started } = useMail();
  const { act } = useApp();
  const { awayOf, given } = useAway();
  // Still there while the dialog closes.
  const [shown, setShown] = useState(asked);
  if (asked && asked !== shown) setShown(asked);
  const { question = 'assign', ids = [] } = shown ?? {};
  const one = ids.length === 1 ? find(ids[0]) : undefined;
  const pick = (change: Change, words: string) => {
    onClose();
    void act(ids, change, words);
  };
  return (
    <Modal
      active={asked !== null}
      onClose={onClose}
      modalCardTitle={TITLE[question]}
      className="picker"
      modalCardFoot={
        question === 'label' && (
          <Buttons>
            <Button color="primary" onClick={onClose}>
              That’s all
            </Button>
          </Buttons>
        )
      }
    >
      <Span display="block" mb="3">
        {one ? one.subject : howMany(ids.length)}
      </Span>
      {question === 'assign' && (
        <Menu>
          <Menu.List>
            {PEOPLE.map(who => (
              <Menu.Item
                key={who}
                as="button"
                icon={<Face who={who} />}
                active={one?.who === who}
                aria-current={one?.who === who ? 'true' : undefined}
                onClick={() => pick({ who }, given(who))}
              >
                {personName(who)}
                {who === 'me' && ' (you)'}
                {awayOf(who)?.isNow && (
                  <Span textSize="7"> · {awayOf(who)?.words}</Span>
                )}
                <Span textSize="7" className="count">
                  {openFor(who)} open
                </Span>
              </Menu.Item>
            ))}
            <Menu.Item
              as="button"
              icon={<Icon name="user-xmark" />}
              onClick={() => pick({ who: null }, 'Given back to the team')}
            >
              Nobody
            </Menu.Item>
          </Menu.List>
        </Menu>
      )}
      {question === 'label' && (
        <Flex flexDirection="column" role="group" aria-label="Labels">
          {labels.map(label => (
            <LabelRow key={label.id} label={label} ids={ids} />
          ))}
          {!labels.length && 'There are no labels yet. Settings makes them.'}
        </Flex>
      )}
      {question === 'snooze' && (
        <Menu>
          <Menu.List>
            {LATER.filter(([, until]) => until > clock(started)).map(
              ([name, until]) => (
                <Menu.Item
                  key={name}
                  as="button"
                  icon="clock"
                  onClick={() =>
                    pick(
                      { status: 'waiting', until },
                      `Snoozed until ${back(until).replace(/^at /, '')}`
                    )
                  }
                >
                  {name}
                  <Span textSize="7" className="count">
                    {back(until)}
                  </Span>
                </Menu.Item>
              )
            )}
          </Menu.List>
        </Menu>
      )}
    </Modal>
  );
}

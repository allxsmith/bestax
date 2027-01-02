import { useState, type ReactNode } from 'react';
import {
  Button,
  Icon,
  Paragraph,
  RadioCard,
  Radios,
  Title,
} from '@allxsmith/bestax-bulma';
import type { Call, CallPerson, Part } from './types';
import { WAYS, countOf, listed } from './words';

const DOING: Record<Part, string> = {
  talking: 'talking',
  listening: 'listening',
  reading: 'reading along',
};

/** Who is in it, as a sentence. */
function whoText(call: Call, nameOf: (id: string) => string) {
  const groups = (['talking', 'listening', 'reading'] as const)
    .map(part => ({
      part,
      names: call.people
        .filter(person => person.part === part)
        .map(({ who }) => nameOf(who)),
    }))
    .filter(({ names }) => names.length > 0)
    .map(
      ({ part, names }) =>
        `${listed(names)} ${names.length > 1 ? 'are' : 'is'} ${DOING[part]}`
    );
  return groups.length ? `${listed(groups)}.` : 'Nobody is in it yet.';
}

export interface CallLobbyProps {
  call: Call;
  people: CallPerson[];
  /** The id of the person looking, who isn't counted as in it yet. */
  you: string;
  /** Your own tile, as the others will see it. */
  tile: ReactNode;
  /** What stands under it, such as the backdrops. */
  children?: ReactNode;
  /** Who can read what is said, in full. */
  readers: ReactNode;
  onJoin: (part: Part) => void;
  /** Left out, nothing offers to go back. */
  onLeave?: () => void;
  /** What else stands beside who is in it, such as a link for a guest. */
  aside?: ReactNode;
}

/**
 * The room before a call: how you'll look, who is in it, who can read it, and
 * three ways in. It never asks the browser for a camera or a microphone.
 */
export function CallLobby({
  call,
  people,
  you,
  tile,
  children,
  readers,
  onJoin,
  onLeave,
  aside,
}: CallLobbyProps) {
  const [part, setPart] = useState<Part>('talking');
  const way = WAYS.find(one => one.part === part)!;
  const others = {
    ...call,
    people: call.people.filter(({ who }) => who !== you),
  };
  const nameOf = (id: string) =>
    people.find(person => person.id === id)?.first ?? id;
  return (
    <div className="live-call-lobby">
      <div className="live-call-lobby-room">
        <div className="live-call-lobby-side">
          <div className="live-call-tile">
            <div className="live-call-person" aria-hidden="true">
              {tile}
            </div>
            <span className="live-call-tag">{nameOf(you)} (you)</span>
          </div>
          {children}
          <Paragraph textSize="7" mb="0" className="live-call-note">
            <Icon name="shield-halved" size="small" />
            <span>
              A drawing stands in for you. Nothing here asks for your camera or
              your microphone.
            </span>
          </Paragraph>
        </div>
        <div className="live-call-lobby-side">
          <div>
            <Title as="h2" id="live-call-ways" textSize="4" mb="1">
              How do you want to be in it?
            </Title>
            <Paragraph mb="0">You can change this at any time.</Paragraph>
          </div>
          <Radios
            aria-labelledby="live-call-ways"
            className="live-call-cards"
            value={part}
            onChange={next => setPart(next as Part)}
          >
            {WAYS.map(one => (
              <RadioCard
                key={one.part}
                value={one.part}
                title={
                  <>
                    <Icon name={one.icon} size="small" />
                    {one.part === 'reading' ? 'Read along' : one.name}
                  </>
                }
                description={one.about}
              >
                <span className="live-call-door-count">
                  {countOf(others, one.part)} {one.part}
                </span>
              </RadioCard>
            ))}
          </Radios>
          <div>
            <Title as="h2" textSize="6" mb="2">
              Who’s in it
            </Title>
            <ul className="live-call-chips" aria-hidden="true">
              {others.people.map(({ who }) => (
                <li key={who} className="live-call-chip">
                  <span className="live-call-chip-picture">
                    {people.find(({ id }) => id === who)?.picture}
                  </span>
                  {nameOf(who)}
                </li>
              ))}
            </ul>
            <Paragraph textSize="7" mb="0">
              {whoText(others, nameOf)}
            </Paragraph>
          </div>
          {aside}
          <Paragraph className="live-call-note is-boxed" mb="0">
            <Icon name={call.isPrivate ? 'lock' : 'eye'} size="small" />
            <span>{readers}</span>
          </Paragraph>
        </div>
      </div>
      <div className="live-call-lobby-foot">
        <Button color="primary" onClick={() => onJoin(part)}>
          <Icon name={way.icon} size="small" />
          <span>{way.join}</span>
        </Button>
        {onLeave && (
          <Button color="ghost" onClick={onLeave}>
            Not now
          </Button>
        )}
      </div>
    </div>
  );
}

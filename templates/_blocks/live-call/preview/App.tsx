import { useState } from 'react';
import { Avatar, Button, Flex, Icon } from '@allxsmith/bestax-bulma';
import {
  BackdropPicker,
  CallControls,
  CallHead,
  CallLobby,
  CallStage,
  KnockCard,
  KnockSlip,
  ReadOut,
  type Call,
  type Doing,
  type Part,
} from './blocks/live-call';
import './index.css';

const TEAM = [
  { id: 'greer', first: 'Greer', color: '#7b9a8f' },
  { id: 'perrin', first: 'Perrin', color: '#c49a4a' },
  { id: 'yusra', first: 'Yusra', color: '#6d6d96' },
  { id: 'edda', first: 'Edda', color: '#a8687a' },
  { id: 'ludo', first: 'Ludo', color: '#5f84a0' },
  { id: 'casey', first: 'Casey', color: '#2f8f88' },
];
const PEOPLE = TEAM.map(({ id, first }) => ({
  id,
  first,
  picture: <Avatar name={first} size={24} />,
}));

/** A stand-in for someone: a plain figure, who leans in to speak. */
function Figure({
  id,
  doing,
  backdrop,
}: {
  id: string;
  doing: Doing;
  backdrop?: string;
}) {
  const color = backdrop ?? TEAM.find(person => person.id === id)?.color;
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
      <rect width="320" height="200" fill={color} />
      <g fill="#fff" opacity={doing === 'speak' ? 0.95 : 0.75}>
        <circle cx="160" cy="88" r="36" />
        <path d="M84 200c4-50 36-66 76-66s72 16 76 66z" />
        {doing === 'hand' && <path d="M232 60h20v140h-20z" />}
      </g>
    </svg>
  );
}

const LINES = [
  { id: 'a', who: 'perrin', text: 'Shall we go with the larger type?' },
  { id: 'b', who: 'greer', text: 'I can read it from here, so yes.' },
  { id: 'c', who: 'yusra', text: 'Then that’s settled. Thank you both.' },
];

// The block's parts on their own, with a call that moves on a press: who it's
// between, what is said and what is shared are made up here. `#stage` opens
// past the lobby.
export default function App() {
  const [hasJoined, setHasJoined] = useState(location.hash === '#stage');
  const [part, setPart] = useState<Part>('talking');
  const [said, setSaid] = useState(1);
  const [isShared, setIsShared] = useState(false);
  const [isHandUp, setIsHandUp] = useState(false);
  const [hasCaptions, setHasCaptions] = useState(true);
  const [backdrop, setBackdrop] = useState<string>();
  const [hasKnock, setHasKnock] = useState(false);
  const [answer, setAnswer] = useState('');
  const isPhone = window.matchMedia('(max-width: 768px)').matches;

  const line = LINES[said - 1];
  const call: Call = {
    title: 'Label proof',
    minutes: 5,
    seconds: 40 + said * 20,
    people: [
      { who: 'greer', part: 'talking' },
      { who: 'perrin', part: 'talking' },
      { who: 'yusra', part: 'talking', isSoundOnly: said === 3 },
      { who: 'edda', part: 'talking' },
      { who: 'ludo', part: 'listening', handAt: 50 },
      ...(hasJoined
        ? [{ who: 'casey', part, handAt: isHandUp ? 60 : undefined }]
        : []),
    ],
    speaking: { who: line.who, level: 0.7 },
    caption: line,
    sharing: isShared ? { who: 'perrin', what: 'The two labels' } : undefined,
  };
  const draw = (id: string, doing: Doing) => (
    <Figure
      id={id}
      doing={doing}
      backdrop={id === 'casey' ? backdrop : undefined}
    />
  );

  return (
    <main className="live-call">
      <CallHead
        call={call}
        place="Haywain launch"
        readers="Everyone in Haywain launch can read it"
      />
      {hasJoined ? (
        <>
          <Flex className="preview-moves" gap="2" flexWrap="wrap">
            <Button
              size="small"
              onClick={() => setSaid(now => (now % LINES.length) + 1)}
            >
              Say the next line
            </Button>
            <Button size="small" onClick={() => setIsShared(!isShared)}>
              {isShared ? 'Stop sharing' : 'Share a screen'}
            </Button>
            <Button size="small" onClick={() => setHasKnock(true)}>
              Have someone knock
            </Button>
          </Flex>
          {answer && (
            <KnockSlip
              reason="Can you check the teal with me?"
              icon="clock"
              text={`Your answer: ${answer}.`}
            />
          )}
          <CallStage
            call={call}
            people={PEOPLE}
            you="casey"
            renderPerson={draw}
            renderShare={() => <div className="preview-share">The labels</div>}
            hasCaptions={hasCaptions}
            isCompact={isPhone}
          />
          <ReadOut people={PEOPLE} said={LINES.slice(0, said)} />
          <CallControls
            call={call}
            part={part}
            onPartChange={setPart}
            isHandUp={isHandUp}
            onHandChange={part === 'talking' ? undefined : setIsHandUp}
            hasCaptions={hasCaptions}
            onCaptionsChange={setHasCaptions}
            onLeave={() => setHasJoined(false)}
          />
        </>
      ) : (
        <CallLobby
          call={call}
          people={PEOPLE}
          you="casey"
          tile={draw('casey', 'rest')}
          readers="All 8 people in Haywain launch can read what is said."
          onJoin={next => {
            setPart(next);
            setHasJoined(true);
          }}
        >
          <BackdropPicker
            value={backdrop}
            onChange={setBackdrop}
            room={<Figure id="casey" doing="rest" />}
          />
        </CallLobby>
      )}
      <div className="live-call-knocks">
        {hasKnock && (
          <KnockCard
            from={{
              id: 'mabry',
              first: 'Mabry',
              picture: <Icon name="user" />,
            }}
            reason="Can you check the teal with me?"
            minutes={3}
            readers="only the two of you"
            onAnswer={how => {
              setHasKnock(false);
              setAnswer(
                { now: 'now', soon: 'in ten minutes', writing: 'in writing' }[
                  how
                ]
              );
            }}
          />
        )}
      </div>
    </main>
  );
}

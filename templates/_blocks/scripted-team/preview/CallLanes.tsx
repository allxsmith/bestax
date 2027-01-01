import {
  Avatar,
  Box,
  Collapse,
  Columns,
  Column,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { useCall, useTeam, type CallScript } from './blocks/scripted-team';

const mmss = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** One lane: a bar for each stretch, and a rule at the moment the call is at. */
function Lane({
  call,
  now,
  bars,
}: {
  call: CallScript;
  now: number;
  bars: { from: number; to: number; loud?: number; isGap?: boolean }[];
}) {
  return (
    <svg
      viewBox={`0 0 ${call.ends} 24`}
      preserveAspectRatio="none"
      style={{ display: 'block', width: '100%', height: 24 }}
      aria-hidden="true"
    >
      {bars.map(({ from, to, loud = 1, isGap }) => (
        <rect
          key={`${from}-${to}`}
          x={from}
          width={to - from}
          y={12 - 9 * loud}
          height={18 * loud}
          fill={isGap ? 'none' : 'currentColor'}
          stroke={isGap ? 'currentColor' : undefined}
          strokeDasharray={isGap ? '4 3' : undefined}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <path
        d={`M${now} 0V24`}
        stroke="var(--bulma-text-strong)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** The whole call as it was written, with where it has got to. */
export function CallLanes() {
  const { script } = useTeam();
  const { seconds, isLive } = useCall();
  const { call } = script;
  const firstOf = (id: string) =>
    script.people.find(person => person.id === id)?.first ?? id;
  const speakers = [...new Set(call.lines.map(({ who }) => who))];
  const rows = [
    ...speakers.map(who => ({
      key: who,
      name: firstOf(who),
      icon: undefined,
      bars: [
        ...call.lines.filter(line => line.who === who),
        ...call.soundOnly
          .filter(gap => gap.who === who)
          .map(({ from, to }) => ({ from, to, isGap: true })),
      ],
    })),
    { key: 'hand', name: 'Hand up', icon: 'hand', bars: call.hands },
    { key: 'share', name: 'Screen', icon: 'display', bars: call.shares },
  ];
  return (
    <Box>
      <Title as="h2" size="5" mb="1">
        {call.title}, start to finish
      </Title>
      <Paragraph mb="4">
        {isLive
          ? `The call is ${mmss(seconds)} in, of ${mmss(call.ends)}.`
          : `The call is over, after ${mmss(call.ends)}.`}{' '}
        A thinner bar is a quieter voice, and a dashed box is a connection down
        to sound only.
      </Paragraph>
      {rows.map(({ key, name, icon, bars }) => (
        <Flex key={key} alignItems="center" gap="3" mb="2">
          <Flex
            alignItems="center"
            gap="2"
            flexShrink="0"
            style={{ width: '6.5rem' }}
          >
            {icon ? (
              <Icon name={icon} />
            ) : (
              <Avatar name={name} size="24x24" aria-hidden />
            )}
            <Span textSize="7">{name}</Span>
          </Flex>
          <Span
            textColor="primary"
            flexGrow="1"
            style={{ lineHeight: 0, flexBasis: 0, minWidth: 0 }}
          >
            <Lane call={call} now={seconds} bars={bars} />
          </Span>
        </Flex>
      ))}
      <Collapse
        trigger={
          <IconText iconProps={{ name: 'chevron-down' }}>
            Every line of it
          </IconText>
        }
        mt="4"
      >
        <Columns isMultiline mt="2">
          {call.lines.map(line => (
            <Column key={line.id} sizeTablet="half" py="1">
              <Paragraph textSize="7">
                {mmss(line.from)} <Strong>{firstOf(line.who)}</Strong> “
                {line.text}”
              </Paragraph>
            </Column>
          ))}
        </Columns>
      </Collapse>
    </Box>
  );
}

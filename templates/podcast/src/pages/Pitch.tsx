import { useRef, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Column,
  Columns,
  Container,
  Content,
  EmptyState,
  Icon,
  Input,
  Paragraph,
  Radio,
  Radios,
  Section,
  Span,
  Stack,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleNotice } from '../blocks/pale-tones';
import { toggle, usePlayer } from '../blocks/audio-player';
import { focusOnArrival } from '../composites/focusOnArrival';
import { trackOf } from '../composites/track';
import { latest } from '../content';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FIELDS = ['name', 'email', 'song', 'artist', 'link', 'why'] as const;
type Field = (typeof FIELDS)[number];
type Answers = Record<Field, string> & { mine: string };
type Problems = Partial<Record<Field, string>>;

function check(pitch: Answers): Problems {
  const problems: Problems = {};
  if (!pitch.name.trim()) problems.name = 'Enter your name.';
  if (!EMAIL.test(pitch.email.trim()))
    problems.email = 'Enter an email we can reply to.';
  if (!pitch.song.trim()) problems.song = 'Tell us the song’s name.';
  if (!pitch.artist.trim()) problems.artist = 'Tell us who made the song.';
  return problems;
}

const LOOK_FOR = [
  ['folder-open', 'Files that survived: memos, demos, stems.'],
  ['route', 'A song that changed a lot on the way.'],
  ['clock-rotate-left', 'Any year. Old songs welcome.'],
];

/**
 * The pitch form. It checks itself when it's sent, lists what to fix over
 * the fields and under each one, and then gives way to a thank-you. Nothing
 * leaves the page: send `pitch` to your inbox or your API in `submit`.
 */
export function Pitch() {
  const [pitch, setPitch] = useState<Answers>({
    name: '',
    email: '',
    song: '',
    artist: '',
    link: '',
    why: '',
    mine: 'yes',
  });
  const [problems, setProblems] = useState<Problems>({});
  const [sent, setSent] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const set = (field: Field | 'mine', value: string) =>
    setPitch(before => ({ ...before, [field]: value }));
  const count = Object.keys(problems).length;
  const player = usePlayer();
  const track = trackOf(latest());
  const playing = player.playing && player.track?.id === track.id;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = check(pitch);
    setProblems(found);
    if (Object.keys(found).length) {
      // The list of what to fix takes the focus, so it is read out.
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setSent(true);
  };

  const field = (name: Field) => ({
    id: `pitch-${name}`,
    value: pitch[name],
    message: problems[name],
    messageColor: 'danger' as const,
    color: problems[name] ? ('danger' as const) : undefined,
    'aria-invalid': problems[name] ? (true as const) : undefined,
  });

  if (sent)
    return (
      <Section size="medium">
        <Container>
          <Columns isCentered>
            <Column sizeTablet="8" sizeDesktop="6">
              <Box>
                <div ref={focusOnArrival} tabIndex={-1}>
                  <EmptyState
                    color="success"
                    icon={<Icon name="check" />}
                    title="Thanks, we’ve got your pitch"
                    titleAs="h1"
                    description={`We read every one. If “${pitch.song.trim()}” fits a future episode, we’ll write to ${pitch.email.trim()} within a month.`}
                  >
                    <EmptyState.Actions>
                      <Button color="primary" onClick={() => toggle(track)}>
                        <Icon name={playing ? 'pause' : 'play'} />
                        <span>
                          {playing
                            ? 'Pause the latest episode'
                            : 'Listen while you wait'}
                        </span>
                      </Button>
                    </EmptyState.Actions>
                  </EmptyState>
                </div>
                <Box bgColor="scheme-main-bis" shadow="shadowless" mb="0">
                  <Content size="small">
                    <p>
                      <strong>What happens next</strong>
                    </p>
                    <ol>
                      <li>Ines and Theo listen to the song together.</li>
                      <li>If it’s a fit, we ask what files you still have.</li>
                      <li>We book two hours in the studio, or a call.</li>
                    </ol>
                  </Content>
                </Box>
              </Box>
            </Column>
          </Columns>
        </Container>
      </Section>
    );

  return (
    <Section>
      <Container>
        <Columns isDesktop gap="6">
          <Column size="8">
            <Title as="h1" textSize="2">
              Pitch us a song
            </Title>
            <Paragraph textSize="5" mb="5">
              Yours or someone else’s. Tell us what it is and why it deserves an
              hour.
            </Paragraph>
            {count > 0 && (
              <div ref={summaryRef} role="alert" tabIndex={-1}>
                <PaleNotice color="danger" mb="5">
                  <Paragraph textWeight="semibold" mb="2">
                    {count === 1
                      ? 'One thing to fix before we can send this'
                      : `${count} things to fix before we can send this`}
                  </Paragraph>
                  <Stack as="ul" gap="1">
                    {FIELDS.filter(name => problems[name]).map(name => (
                      <li key={name}>
                        <a href={`#pitch-${name}`}>{problems[name]}</a>
                      </li>
                    ))}
                  </Stack>
                </PaleNotice>
              </div>
            )}
            <form noValidate onSubmit={submit} aria-label="Pitch a song">
              <Columns isMultiline>
                <Column sizeTablet="half">
                  <Input
                    label="Your name"
                    autoComplete="name"
                    required
                    {...field('name')}
                    onChange={event => set('name', event.target.value)}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Input
                    label="Email"
                    type="email"
                    autoComplete="email"
                    required
                    {...field('email')}
                    onChange={event => set('email', event.target.value)}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Input
                    label="The song"
                    iconLeftName="music"
                    required
                    {...field('song')}
                    onChange={event => set('song', event.target.value)}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Input
                    label="Who made it"
                    placeholder="Artist or band"
                    required
                    {...field('artist')}
                    onChange={event => set('artist', event.target.value)}
                  />
                </Column>
                <Column size="full">
                  <Radios
                    label="Is it yours?"
                    value={pitch.mine}
                    onChange={value => set('mine', String(value))}
                  >
                    <Radio name="mine" value="yes">
                      Yes, I made it
                    </Radio>
                    <Radio name="mine" value="no">
                      No, I’m a fan
                    </Radio>
                  </Radios>
                </Column>
                <Column size="full">
                  <Input
                    label="A link to it"
                    type="url"
                    iconLeftName="link"
                    {...field('link')}
                    message="Any link we can play. Private links are fine."
                    messageColor={undefined}
                    onChange={event => set('link', event.target.value)}
                  />
                </Column>
                <Column size="full">
                  <TextArea
                    label="Why this song?"
                    rows={4}
                    {...field('why')}
                    onChange={event => set('why', event.target.value)}
                  />
                </Column>
              </Columns>
              <Button type="submit" color="primary">
                <Icon name="paper-plane" />
                <span>Send the pitch</span>
              </Button>
            </form>
          </Column>
          <Column>
            <Box bgColor="scheme-main-bis" shadow="shadowless">
              <Title as="h2" textSize="6">
                What we look for
              </Title>
              <Stack as="ul" gap="3">
                {LOOK_FOR.map(([icon, text]) => (
                  <li key={icon}>
                    <Icon
                      name={icon}
                      textColor="primary"
                      colorShade="on-scheme"
                    />{' '}
                    <Span>{text}</Span>
                  </li>
                ))}
              </Stack>
            </Box>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

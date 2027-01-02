import { useState } from 'react';
import { Link, useSubmit } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Buttons,
  Flex,
  Icon,
  Media,
  Paragraph,
  Span,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import { SchemeSwitch } from '../blocks/color-scheme';
import { useSession } from '../blocks/auth-kit';
import { PauseTeam, PausedNotice, useTeam } from '../blocks/scripted-team';
import { useHumbrook } from '../composites/humbrook';
import { useAbout } from '../composites/useConversations';

/** The visitor's own page: who they are here, the colors, and the demo's day. */
export function You() {
  const submit = useSubmit();
  const { me } = useTeam();
  const { person, picture, startAgain } = useHumbrook();
  const about = useAbout();
  const email = useSession()?.user.email;
  const [starts, setStarts] = useState(0);

  return (
    <Block className="you" mb="0">
      <Title as="h1" textSize="3" tabIndex={-1}>
        You
      </Title>
      <Media mb="6">
        <Media.Left>
          <span className="you-face" aria-hidden="true">
            {picture(me) ?? <Avatar name={person(me)?.name} size={64} />}
          </span>
        </Media.Left>
        <Media.Content>
          <Paragraph textSize="5" textWeight="semibold" mb="0">
            {person(me)?.name}
          </Paragraph>
          <Paragraph className="is-quiet" mb="0">
            {about(me)}
          </Paragraph>
          <Paragraph className="is-quiet" textSize="7" mb="0">
            {email}
          </Paragraph>
        </Media.Content>
      </Media>

      <Box>
        <Title as="h2" textSize="5" mb="3">
          Colors
        </Title>
        <SchemeSwitch />
      </Box>

      <Box>
        <Title as="h2" textSize="5" mb="2">
          The team in this demo
        </Title>
        <Paragraph mb="4">
          Everyone but you is scripted, and nobody else can read what you write.
          Your messages, your changes to them, your reactions and the channels
          you make stay in this browser, and the day goes on from where you left
          it.
        </Paragraph>
        <PausedNotice mb="3" />
        <Buttons mb="0">
          <PauseTeam size="normal" />
          <Button
            onClick={() => {
              startAgain();
              setStarts(count => count + 1);
            }}
          >
            <Icon name="rotate-left" />
            <Span>Start the day again</Span>
          </Button>
        </Buttons>
        <Paragraph textSize="7" className="is-quiet" mt="2" mb="0">
          {starts > 0
            ? 'It’s 1:17 PM in Corrow again, and what you wrote is gone.'
            : 'Starting again takes away everything you wrote.'}
        </Paragraph>
        <StatusRegion
          items={starts ? [{ id: String(starts) }] : []}
          describe={() => 'The day has started again.'}
        />
      </Box>

      <Box>
        <Title as="h2" textSize="5" mb="3">
          Your account
        </Title>
        <Flex gap="3" flexWrap="wrap">
          <Button as={Link} to="/app/account/security">
            <Icon name="shield-halved" />
            <Span>Password and passkeys</Span>
          </Button>
          <Button
            onClick={() =>
              void submit(null, { method: 'post', action: '/sign-out' })
            }
          >
            <Icon name="right-from-bracket" />
            <Span>Sign out</Span>
          </Button>
        </Flex>
      </Box>
    </Block>
  );
}

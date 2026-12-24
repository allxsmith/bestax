import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Flex,
  Icon,
  Span,
  Strong,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { ErrorPage } from '../blocks/error-page';
import { ErrorNav } from '../composites/ErrorNav';
import { Probe } from '../composites/Probe';

export function Forbidden() {
  const [note, setNote] = useState('');
  const [asked, setAsked] = useState(false);
  return (
    <ErrorPage
      header={<ErrorNav />}
      scene={<Probe palette="night" seed={31} />}
      code="Error 403"
      icon="lock"
      color="warning"
      title="This workspace is private"
      text={
        <>
          You’re signed in as <Strong>sam@pinecove.example</Strong>, who isn’t a
          member of Orders Production. Ask an owner to let you in, or switch
          accounts.
        </>
      }
      actions={
        <>
          <Button
            color="primary"
            size="medium"
            // Not `disabled`, which would drop the keyboard's place on the page.
            aria-disabled={asked || undefined}
            onClick={() => setAsked(true)}
          >
            <Icon name={asked ? 'check' : 'paper-plane'} />
            <span>{asked ? 'Request sent' : 'Request access'}</span>
          </Button>
          <Button as={RouterLink} to="/" size="medium">
            <Icon name="right-left" />
            <span>Switch account</span>
          </Button>
        </>
      }
    >
      <Box>
        <Flex alignItems="center" gap="1.5" mb="4">
          <Span display="inline-flex">
            <Avatar name="Nadia Rahman" size={32} />
            <Avatar name="Theo Lambert" size={32} color="info" />
          </Span>
          <span>
            <Strong>Nadia</Strong> and <Strong>Theo</Strong> own this workspace
          </span>
        </Flex>
        {/* Here before its words are, so they are announced. */}
        <Block role="status" mb="0">
          {asked && (
            <Box
              shadow="shadowless"
              bgColor="success"
              backgroundColorShade="soft"
              textColor="success"
              colorShade="bold"
              p="4"
              mb="0"
            >
              Nadia and Theo have your request
              {note.trim() && ', with your note'}. We’ll email you when one of
              them answers.
            </Box>
          )}
        </Block>
        {!asked && (
          <TextArea
            label="Add a note (optional)"
            rows={2}
            placeholder="Say why you need access"
            value={note}
            onChange={event => setNote(event.target.value)}
          />
        )}
      </Box>
    </ErrorPage>
  );
}

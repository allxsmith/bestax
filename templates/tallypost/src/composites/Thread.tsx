// A conversation's messages in order. The older ones are folded to a line,
// and the team's notes sit among them where there's no panel for them.
import { useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Icon,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  TEAM_ADDRESS,
  type Attachment,
  type Conversation,
  type Message,
} from '../data/seed';
import { when, whenInFull } from '../dates';
import { Face, LabelTag, Sender } from './Bits';
import { TeamNote } from './Notes';
import { useMail } from './useMail';

export const FileCard = ({ file }: { file: Attachment }) => (
  <Flex
    display="inline-flex"
    alignItems="center"
    gap="1"
    p="2"
    pr="4"
    className="file-card"
  >
    <Icon
      name="file-lines"
      size="medium"
      textColor="primary"
      colorShade="on-scheme"
    />
    <span>
      <Strong display="block">{file.name}</Strong>
      <Span textSize="7" className="quiet">
        {file.size} KB
      </Span>
    </span>
  </Flex>
);

function MessageCard({
  message: m,
  person,
  startsOpen,
}: {
  message: Message;
  person: Conversation['person'];
  startsOpen: boolean;
}) {
  const { personName } = useMail();
  const [isOpen, setOpen] = useState(startsOpen);
  const mine = m.from !== 'them';
  const name = m.from === 'them' ? person.name : personName(m.from);
  const to = [...m.to, ...(m.cc ?? [])]
    .map(one => (one === person.email ? person.name : one))
    .join(', ');
  const head = (
    <>
      {m.from === 'them' ? (
        <Sender name={name} />
      ) : (
        <Face who={m.from} size={40} />
      )}
      <span className="shrinks message-who">
        <Strong display="block">{name}</Strong>
        <Span display="block" className="quiet one-line mail-line">
          {isOpen ? `to ${mine ? to : to || TEAM_ADDRESS}` : m.text.join(' ')}
        </Span>
      </span>
      <Span textSize="7" flexShrink="0" className="quiet">
        {isOpen ? whenInFull(m.at) : when(m.at)}
      </Span>
    </>
  );
  return (
    <article className="ruled" aria-label={`${name}, ${whenInFull(m.at)}`}>
      {startsOpen ? (
        <Flex alignItems="center" gap="2" py="3">
          {head}
        </Flex>
      ) : (
        <Button
          color="ghost"
          isFullwidth
          className="message-head"
          aria-expanded={isOpen}
          onClick={() => setOpen(!isOpen)}
        >
          {head}
        </Button>
      )}
      {isOpen && (
        <div className="message-body">
          {m.text.map((line, k) => (
            <Paragraph key={k} mb="3" className="message-line">
              {line}
            </Paragraph>
          ))}
          {m.files && (
            <Flex flexWrap="wrap" gap="1" mb="3">
              {m.files.map(file => (
                <FileCard key={file.name} file={file} />
              ))}
            </Flex>
          )}
        </div>
      )}
    </article>
  );
}

export function Subject({
  mail: one,
  as,
}: {
  mail: Conversation;
  as: 'h1' | 'h2';
}) {
  const { label } = useMail();
  return (
    <Flex flexWrap="wrap" alignItems="center" gap="1" pt="4" pb="1">
      <Title as={as} textSize="4" mb="0" mr="2" className="shrinks">
        {one.subject}
      </Title>
      {one.labels.map(id => {
        const found = label(id);
        return found && <LabelTag key={id} label={found} />;
      })}
    </Flex>
  );
}

export function Thread({
  mail: one,
  withNotes,
}: {
  mail: Conversation;
  withNotes: boolean;
}) {
  const { messages } = one;
  const { personName } = useMail();
  // The newest from each side opens, which is the question and what we last
  // said about it.
  const lastOf = (mine: boolean) =>
    messages.findLast(m => (m.from !== 'them') === mine);
  const items = [
    ...messages.map(m => ({
      at: m.at,
      node: (
        <MessageCard
          key={m.id}
          message={m}
          person={one.person}
          startsOpen={m === lastOf(true) || m === lastOf(false)}
        />
      ),
    })),
    ...(withNotes
      ? one.notes.map(note => ({
          at: note.at,
          node: (
            <Box key={note.id} hasShadow={false} p="0" my="3">
              <TeamNote note={note} />
            </Box>
          ),
        }))
      : []),
  ].sort((a, b) => a.at.localeCompare(b.at));
  return (
    <>
      {items.map(item => item.node)}
      {one.reading && (
        <Paragraph textSize="7" mt="3" className="quiet reading">
          <Face who={one.reading} /> {personName(one.reading)} is reading this
          too
        </Paragraph>
      )}
    </>
  );
}

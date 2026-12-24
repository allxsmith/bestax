// Messages started and not sent: the list, and the one picked to go on with.
// A reply opens under the conversation it answers.
import { Link, useNavigate, useParams } from 'react-router';
import {
  Block,
  EmptyState,
  Flex,
  ScrollArea,
  Span,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import type { Draft } from '../data/seed';
import { when } from '../dates';
import { howMany } from '../composites/Bits';
import { Composer } from '../composites/Composer';
import { useNarrow } from '../composites/media';
import { useKept } from '../composites/useKept';
import { PhoneBar, WriteButton } from '../composites/PhoneBar';
import { useListPlace } from '../composites/useListPlace';
import { useContacts } from '../composites/useContacts';
import { useMail } from '../composites/useMail';
import { Panes } from './Mailbox';

function DraftRow({ draft: d, isOpen }: { draft: Draft; isOpen: boolean }) {
  const { find } = useMail();
  const contacts = useContacts();
  const kept = useKept();
  const one = find(d.conversation);
  const to = d.to.map(address => contacts.get(address) ?? address).join(', ');
  return (
    <li>
      <Block
        px="4"
        py="3"
        mb="0"
        className={isOpen ? 'mail-row is-open' : 'mail-row'}
        bgColor={isOpen ? 'primary' : undefined}
        backgroundColorShade={isOpen ? 'soft' : undefined}
      >
        <Flex justifyContent="space-between" alignItems="baseline" gap="2">
          <Strong className="one-line" textWeight="medium">
            {to ? `To ${to}` : 'To nobody yet'}
          </Strong>
          <Span textSize="7" flexShrink="0">
            {when(d.savedAt)}
          </Span>
        </Flex>
        <Link
          to={kept(
            one ? `/app/inbox/${one.id}?view=full` : `/app/drafts/${d.id}`,
            d.id
          )}
          className="mail-link one-line"
          preventScrollReset
          aria-current={isOpen ? 'page' : undefined}
        >
          {d.subject || 'No subject'}
        </Link>
        <Span display="block" className="one-line quiet mail-line">
          {d.text || 'Nothing written yet'}
        </Span>
        {(d.failed || one) && (
          <Flex gap="1" mt="2">
            {d.failed && <PaleTag color="danger">Not sent</PaleTag>}
            {one && <Tag>Reply</Tag>}
          </Flex>
        )}
      </Block>
    </li>
  );
}

export function Drafts() {
  const { drafts } = useMail();
  const { id } = useParams();
  const navigate = useNavigate();
  const isNarrow = useNarrow();
  const kept = useKept();
  const list = [...drafts].sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  const placeRef = useListPlace(isNarrow && id ? 'drafts away' : 'drafts');
  const open = drafts.find(d => d.id === id);
  const count = list.length ? howMany(list.length, 'draft') : '';
  // One emptied isn't kept, and its box stays for what's written next.
  const composer = id && (
    <Composer
      key={id}
      id={id}
      titleAs={isNarrow ? 'h1' : 'h2'}
      onClose={() => navigate(kept('/app/drafts'))}
      onSent={() => navigate(kept('/app/drafts'), { replace: true })}
    />
  );
  if (isNarrow && composer) return <div className="screen">{composer}</div>;
  const theList = (
    <Flex flexDirection="column" className="pane">
      {!isNarrow && (
        <Flex
          px="4"
          py="3"
          justifyContent="space-between"
          alignItems="baseline"
          className="list-head"
        >
          <Title as="h1" textSize="5" mb="0">
            Drafts
          </Title>
          <Span textSize="7">{count}</Span>
        </Flex>
      )}
      <ScrollArea
        ref={placeRef}
        height="100%"
        orientation="vertical"
        aria-label="Drafts"
        className="fills"
      >
        {list.length ? (
          <ul role="list" className="mail-list">
            {list.map(d => (
              <DraftRow key={d.id} draft={d} isOpen={d === open} />
            ))}
          </ul>
        ) : (
          <Block p="5">
            <EmptyState
              icon="file-lines"
              title="No drafts"
              description="A message you start and don’t send waits here."
            />
          </Block>
        )}
      </ScrollArea>
    </Flex>
  );
  if (isNarrow)
    return (
      <div className="screen">
        <PhoneBar title="Drafts" note={count} />
        {theList}
        <WriteButton />
      </div>
    );
  return (
    <div className="screen">
      <Panes
        list={theList}
        reader={
          composer ?? (
            <Flex
              alignItems="center"
              justifyContent="center"
              p="5"
              className="pane"
            >
              <EmptyState
                icon="pen-to-square"
                title="Pick a draft to go on with"
                description="It’s saved as you write."
              />
            </Flex>
          )
        }
      />
    </div>
  );
}

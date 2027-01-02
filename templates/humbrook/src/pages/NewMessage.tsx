import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Command,
  Flex,
  Icon,
  IconButton,
  Title,
  type CommandAction,
} from '@allxsmith/bestax-bulma';
import { useTeamView } from '../blocks/scripted-team';
import { addressOf, useHumbrook } from '../composites/humbrook';
import { useAbout } from '../composites/useConversations';
import { directId, directWith } from '../data/direct';
import { TEAMMATES } from '../data/script';

/** Picks who a new message is for, and goes there with the box ready. */
export function NewMessage() {
  const navigate = useNavigate();
  const { channels } = useTeamView();
  const { picture } = useHumbrook();
  const about = useAbout();
  const [query, setQuery] = useState('');
  const pageRef = useRef<HTMLDivElement>(null);
  useEffect(() => pageRef.current?.querySelector('input')?.focus(), []);

  const actions: CommandAction[] = [
    ...TEAMMATES.map(({ id, name }) => ({
      id: addressOf(directId(id)),
      label: name,
      description: about(id),
      group: 'People',
      icon: <span className="command-face">{picture(id)}</span>,
    })),
    ...channels
      .filter(({ id }) => !directWith(id))
      .map(({ id, name, icon, about }) => ({
        id: addressOf(id),
        label: name,
        description: about,
        group: 'Channels',
        icon: <Icon name={icon} size="small" />,
      })),
  ];

  return (
    <div className="new-message" ref={pageRef}>
      <Flex alignItems="center" gap="2" px="3" py="2">
        <IconButton
          as={Link}
          to="/app"
          color="ghost"
          icon={<Icon name="xmark" />}
          aria-label="Close"
        />
        <Title as="h1" textSize="5" mb="0" tabIndex={-1}>
          New message
        </Title>
      </Flex>
      <Command
        label="Who is it for?"
        placeholder="To a person or a channel"
        query={query}
        onQueryChange={setQuery}
        actions={actions}
        empty="Nobody and nothing by that name."
        onSelect={to => void navigate(to, { state: { isWriting: true } })}
      />
    </div>
  );
}

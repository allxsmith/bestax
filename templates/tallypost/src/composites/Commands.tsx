// Every page, conversation and command by its name, on Ctrl or Cmd with K.
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Command, Icon, type CommandAction } from '@allxsmith/bestax-bulma';
import { useColorMode } from '../blocks/color-scheme';
import { BOXES, labelBox } from '../boxes';
import { PEOPLE } from '../data/seed';
import { useApp } from './useApp';
import { useAway } from './useAway';
import { useKept } from './useKept';
import { useMail } from './useMail';

export function Commands({ onShortcuts }: { onShortcuts: () => void }) {
  const { conversations, labels, find, personName } = useMail();
  const { act, ask, write } = useApp();
  const { awayOf, given } = useAway();
  const navigate = useNavigate();
  const kept = useKept();
  const { pathname } = useLocation();
  const { scheme, setMode } = useColorMode();
  const [isOpen, setOpen] = useState(false);

  // The conversation on show, which the commands offer to work on.
  const open = find(/^\/app\/(?:labels\/)?[^/]+\/([^/]+)$/.exec(pathname)?.[1]);
  const go = (to: string, label: string, icon: string, hint?: string) => ({
    id: to,
    label,
    icon: <Icon name={icon} />,
    hint,
    group: 'Go to',
    onSelect: () => void navigate(kept(to)),
  });
  const actions: CommandAction[] = [
    ...(open
      ? [
          {
            id: 'done',
            label: open.status === 'done' ? 'Open again' : 'Mark done',
            icon: <Icon name="circle-check" />,
            onSelect: () =>
              void act(
                [open.id],
                { status: open.status === 'done' ? 'open' : 'done' },
                open.status === 'done' ? 'Opened again' : 'Marked done'
              ),
          },
          ...PEOPLE.map(who => ({
            id: `assign-${who}`,
            label: `Assign to ${personName(who)}`,
            icon: <Icon name="user-plus" />,
            hint: awayOf(who)?.isNow ? awayOf(who)?.words : undefined,
            onSelect: () => void act([open.id], { who }, given(who)),
          })),
          {
            id: 'label',
            label: 'Change its labels',
            icon: <Icon name="tag" />,
            onSelect: () => ask('label', [open.id]),
          },
          {
            id: 'snooze',
            label: 'Snooze it',
            icon: <Icon name="clock" />,
            onSelect: () => ask('snooze', [open.id]),
          },
        ].map(one => ({ ...one, group: 'This conversation' }))
      : []),
    ...Object.values(BOXES).map(box => go(box.path, box.name, box.icon)),
    go('/app/inbox?status=waiting', 'Waiting', 'hourglass-half'),
    go('/app/inbox?status=done', 'Done', 'circle-check'),
    go('/app/drafts', 'Drafts', 'file-lines'),
    go('/app/search', 'Search', 'magnifying-glass'),
    ...labels.map(label => go(labelBox(label).path, label.name, 'tag')),
    go('/app/settings/rules', 'Rules', 'gear'),
    {
      id: 'write',
      label: 'Write a new message',
      group: 'Do',
      icon: <Icon name="pen-to-square" />,
      onSelect: () => write(),
    },
    {
      id: 'scheme',
      label: scheme === 'dark' ? 'Switch to light' : 'Switch to dark',
      group: 'Do',
      icon: <Icon name={scheme === 'dark' ? 'sun' : 'moon'} />,
      onSelect: () => setMode(scheme === 'dark' ? 'light' : 'dark'),
    },
    {
      id: 'keys',
      label: 'Show the keyboard shortcuts',
      group: 'Do',
      icon: <Icon name="keyboard" />,
      onSelect: () => onShortcuts(),
    },
    ...conversations.map(one => ({
      id: `open-${one.id}`,
      label: one.subject,
      group: 'Conversations',
      icon: <Icon name="envelope" />,
      hint: one.person.name,
      keywords: [one.person.name],
      onSelect: () => void navigate(kept(`/app/inbox/${one.id}?view=full`)),
    })),
  ];

  return (
    <Command.Dialog
      portal
      shortcut="mod+k"
      label="Commands"
      placeholder="Type a command or a name"
      actions={actions}
      open={isOpen}
      onOpenChange={setOpen}
    />
  );
}

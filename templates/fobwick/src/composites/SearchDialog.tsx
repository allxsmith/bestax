import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { Command, Icon, type CommandAction } from '@allxsmith/bestax-bulma';
import { useFobwick } from '../fobwick.tsx';
import { pageOf } from '../keys.ts';

/** Goes to a key, by its name or by what uses it, from the button or Ctrl or Cmd with K. */
export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const { keys } = useFobwick();

  // The dialog hands the focus back as it closes, which scrolls to whatever
  // gets it, so the page only changes after that.
  const pickedRef = useRef<string>(undefined);
  useEffect(() => {
    if (open || !pickedRef.current) return;
    void navigate(pickedRef.current);
    pickedRef.current = undefined;
  }, [open, navigate]);

  const actions: CommandAction[] = [
    ...keys.map(key => ({
      id: pageOf(key.id, keys),
      label: key.name,
      keywords: [key.word, key.finding, key.owner],
      group: 'Keys',
      icon: <Icon name="key" size="small" />,
      hint: key.finding,
    })),
    ...keys.flatMap(key =>
      key.uses.map(use => ({
        id: `${pageOf(key.id, keys)}#${use.id}`,
        label: use.name,
        keywords: use.effects.map(({ name }) => name),
        group: 'What uses them',
        hint: key.name,
      }))
    ),
    ...keys.map(key => ({
      id: `/replace/${key.id}`,
      label: `Replace the ${key.name.toLowerCase()}`,
      group: 'Replace one',
    })),
  ];
  return (
    <Command.Dialog
      label="Search Fobwick"
      placeholder="A key, or something that uses one"
      empty="Nothing by that name."
      open={open}
      onOpenChange={onOpenChange}
      shortcut="mod+k"
      actions={actions}
      onSelect={to => {
        pickedRef.current = to;
      }}
    />
  );
}

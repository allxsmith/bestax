import { useNavigate } from 'react-router';
import { Command, Icon, type CommandAction } from '@allxsmith/bestax-bulma';
import { useGapmarsh } from '../gapmarsh.tsx';
import { PAGES } from './pages.ts';

/** Goes to a page, a place or a gate, from the button or Ctrl or Cmd with K. */
export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const { places, points } = useGapmarsh();
  const actions: CommandAction[] = [
    ...PAGES.map(({ to, name, icon }) => ({
      id: to,
      label: name,
      group: 'Pages',
      icon: <Icon name={icon} size="small" />,
    })),
    ...places
      .filter(({ kind }) => kind !== 'outside')
      .map(({ id, name, host }) => ({
        id: `/places/${id}`,
        label: name,
        keywords: host ? [host] : [],
        group: 'Places',
      })),
    ...points.map(({ id, place, name, title, finding }) => ({
      id: `/places/${place}#${id}`,
      label: name,
      keywords: [title],
      group: 'Gates',
      hint: finding?.id,
    })),
  ];
  return (
    <Command.Dialog
      label="Search Gapmarsh"
      placeholder="A page, a place or a gate"
      empty="Nothing by that name."
      open={open}
      onOpenChange={onOpenChange}
      shortcut="mod+k"
      actions={actions}
      onSelect={to => void navigate(to)}
    />
  );
}

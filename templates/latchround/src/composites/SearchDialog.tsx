import { useNavigate } from 'react-router';
import { Command, Icon, type CommandAction } from '@allxsmith/bestax-bulma';
import { useLatchround } from '../latchround.tsx';
import { PAGES } from './pages.ts';

/** Goes to a page, a room or a finding, from the button or Ctrl or Cmd with K. */
export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const { rooms, findings } = useLatchround();
  const actions: CommandAction[] = [
    ...PAGES.map(({ to, name, icon }) => ({
      id: to,
      label: name,
      group: 'Pages',
      icon: <Icon name={icon} size="small" />,
    })),
    ...findings.map(({ id, title }) => ({
      id: `/findings/${id}`,
      label: title,
      keywords: [id],
      group: 'Findings',
      hint: id,
    })),
    ...rooms.map(({ id, name, pages }) => ({
      id,
      label: name,
      keywords: pages.map(({ address }) => address),
      group: 'Rooms on the plan',
    })),
  ];
  return (
    <Command.Dialog
      label="Search Latchround"
      placeholder="A page, a room or a finding"
      empty="Nothing by that name."
      open={open}
      onOpenChange={onOpenChange}
      shortcut="mod+k"
      actions={actions}
      onSelect={to =>
        void (to.startsWith('/')
          ? navigate(to)
          : navigate('/', { state: { room: to } }))
      }
    />
  );
}

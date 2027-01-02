import { useNavigate } from 'react-router';
import { Command, Icon, type CommandAction } from '@allxsmith/bestax-bulma';
import { finding } from '../blocks/skelderby-world';
import { useSiftmere } from '../siftmere.tsx';
import { PAGES } from './pages.ts';

/** Goes to a page, a finding or a package, from the button or Ctrl or Cmd with K. */
export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const { alerts, packages } = useSiftmere();
  const actions: CommandAction[] = [
    ...PAGES.map(({ to, name, icon }) => ({
      id: to,
      label: name,
      group: 'Pages',
      icon: <Icon name={icon} size="small" />,
    })),
    ...alerts.flatMap(alert =>
      alert.finding
        ? [
            {
              id: `/alerts/${alert.finding}`,
              label: finding(alert.finding).title,
              keywords: [alert.finding, alert.pkg],
              group: 'Needs a fix',
              hint: alert.finding,
            },
          ]
        : []
    ),
    ...packages.map(({ name, has }) => ({
      id: `/packages?find=${encodeURIComponent(name)}`,
      label: name,
      group: 'Packages',
      hint: has,
    })),
  ];
  return (
    <Command.Dialog
      label="Search Siftmere"
      placeholder="A page, a fault or a package"
      empty="Nothing by that name."
      open={open}
      onOpenChange={onOpenChange}
      shortcut="mod+k"
      actions={actions}
      onSelect={to => void navigate(to)}
    />
  );
}

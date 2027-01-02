import { useNavigate } from 'react-router';
import { Command, Icon, type CommandAction } from '@allxsmith/bestax-bulma';
import { customerOf, dueWords, personOf, sorted } from '../reading';
import { useWork } from '../work';
import { capital, money } from '../write';
import { MORE, PAGES } from './places';

/** Everything with a page of its own, found by name or number. */
export function Find({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  const { office } = useWork();
  const navigate = useNavigate();
  const actions: CommandAction[] = [
    ...[...PAGES, ...MORE].map(({ to, name }) => ({
      id: to,
      label: name,
      group: 'Pages',
      icon: <Icon name="arrow-right" size="small" />,
    })),
    ...office.stock.map(({ id, name, on, unit, at }) => ({
      id: `/stock/${id}`,
      label: name,
      description: `${on.toLocaleString()}${unit ? ` ${unit}` : ''} at ${at}`,
      group: 'Stock',
      icon: <Icon name="box" size="small" />,
    })),
    ...sorted(office).map(invoice => ({
      id: `/invoices/${invoice.n}`,
      label: `${invoice.n}, ${customerOf(office, invoice.customer).name}`,
      description: capital(dueWords(office, invoice)),
      group: 'Invoices',
      icon: <Icon name="file-lines" size="small" />,
    })),
    ...office.claims
      .filter(({ state }) => state === 'waiting')
      .map(({ n, what, who, amount }) => ({
        id: `/expenses?claim=${n}`,
        label: what,
        description: `${personOf(office, who).name}, ${money(amount, 2)}`,
        group: 'Claims',
        icon: <Icon name="receipt" size="small" />,
      })),
  ];
  return (
    <Command.Dialog
      className="find"
      label="Find"
      placeholder="A brush, a customer, a number"
      shortcut="mod+k"
      portal
      open={isOpen}
      onOpenChange={onOpenChange}
      actions={actions}
      onSelect={to => {
        onOpenChange(false);
        void navigate(to);
      }}
    />
  );
}

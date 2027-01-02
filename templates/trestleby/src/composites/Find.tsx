import { useNavigate } from 'react-router';
import { Command, type CommandAction } from '@allxsmith/bestax-bulma';
import { jobOf, TEAMS, useOffice } from '../bakehouse';
import { Face } from './Face';

/** Finds anybody at the table, or on the way to it, by name or by job. */
export function Find({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  const navigate = useNavigate();
  const office = useOffice();
  const actions: CommandAction[] = [
    ...office.people.map(each => ({
      id: `/people/${each.id}`,
      label: each.name,
      description: each.job,
      keywords: [TEAMS[each.team].name],
      group: 'At the table',
      icon: <Face name={each.name} size="small" />,
    })),
    ...office.applicants
      .filter(({ ended }) => !ended)
      .map(each => ({
        id: `/hiring/${each.job}/${each.id}`,
        label: each.name,
        description: `Asking about ${jobOf(office, each.job)?.title.toLowerCase()}`,
        group: 'On the way to it',
        icon: <Face name={each.name} look="soft" size="small" />,
      })),
  ].map(each => ({
    ...each,
    onSelect: () => {
      onOpenChange(false);
      void navigate(each.id);
    },
  }));
  return (
    <Command.Dialog
      label="Find someone"
      placeholder="A name or a job"
      actions={actions}
      open={isOpen}
      onOpenChange={onOpenChange}
    />
  );
}

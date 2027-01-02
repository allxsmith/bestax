import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { Command, Icon, type CommandAction } from '@allxsmith/bestax-bulma';
import { useIncidents, useLatest } from '../bucketrow.ts';
import { clockOf, dayOf, KINDS, pageOf, rowOf, typed } from '../telling.ts';

/** Goes to an incident, or to a moment in the latest, from the button or Ctrl or Cmd with K. */
export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const incidents = useIncidents();
  const latest = useLatest();

  // The dialog hands the focus back as it closes, which scrolls to whatever
  // gets it, so the page only changes after that.
  const pickedRef = useRef<string>(undefined);
  useEffect(() => {
    if (open || !pickedRef.current) return;
    void navigate(pickedRef.current);
    pickedRef.current = undefined;
  }, [open, navigate]);

  const actions: CommandAction[] = [
    ...incidents.map(incident => ({
      id: pageOf(incident, incidents),
      label: incident.title,
      keywords: [incident.id, typed(incident.title)],
      group: 'Incidents',
      icon: <Icon name="fire-extinguisher" size="small" />,
      hint: dayOf(incident),
    })),
    ...(latest?.moments ?? []).map(moment => ({
      id: `/?for=responders&moment=${moment.key}#${rowOf(moment)}`,
      label: moment.responders,
      keywords: [
        typed(clockOf(moment)),
        KINDS[moment.kind],
        typed(moment.responders),
      ],
      group: 'Moments in the latest',
      hint: clockOf(moment),
    })),
  ];
  return (
    <Command.Dialog
      label="Search Bucketrow"
      placeholder="An incident, or a moment in the latest"
      empty="Nothing like that."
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

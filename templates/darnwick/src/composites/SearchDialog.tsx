import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Command,
  Icon,
  IconButton,
  type CommandAction,
} from '@allxsmith/bestax-bulma';
import { SEVERITIES, TEAMS, service, team } from '../blocks/skelderby-world';
import { teamOf } from '../data/plan';
import { PAGES } from './pages';
import { Swatch } from './Stitches';
import { useDesk } from './desk';

/** Every page, team and finding by its name, from the button or Ctrl or Cmd with K. */
export function SearchDialog() {
  const { fixes } = useDesk();
  const navigate = useNavigate();
  const [isOpen, setOpen] = useState(false);
  const go = (to: string) => () => void navigate(to);
  const actions: CommandAction[] = [
    ...PAGES.map(({ to, name }) => ({
      id: to,
      label: name,
      group: 'Pages',
      onSelect: go(to),
    })),
    ...TEAMS.map(({ id, name, about }) => ({
      id: `team ${id}`,
      label: name,
      description: about,
      group: 'Teams',
      onSelect: go(`/teams/${id}`),
    })),
    ...[...fixes]
      .sort(
        (a, b) =>
          SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity)
      )
      .map(fix => ({
        id: fix.id,
        label: fix.title,
        description: `${fix.id}, ${service(fix.service).name}`,
        keywords: [fix.severity, team(teamOf(fix)).name, fix.pkg ?? ''],
        icon: <Swatch severity={fix.severity} />,
        group: 'Findings',
        onSelect: go(`/findings/${fix.id}`),
      })),
  ];
  return (
    <>
      <IconButton
        aria-label="Search"
        aria-haspopup="dialog"
        icon={<Icon name="magnifying-glass" />}
        className="site-tool"
        onClick={event => {
          // Safari gives a clicked button no focus, and closing the dialog
          // returns it to where it was.
          event.currentTarget.focus();
          setOpen(true);
        }}
      />
      <Command.Dialog
        label="Search Darnwick"
        placeholder="A finding, a team or a page"
        actions={actions}
        open={isOpen}
        onOpenChange={setOpen}
        shortcut="mod+k"
      />
    </>
  );
}

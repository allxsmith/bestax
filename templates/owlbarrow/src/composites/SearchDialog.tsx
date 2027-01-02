import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Command,
  Icon,
  IconButton,
  type CommandAction,
} from '@allxsmith/bestax-bulma';
import { PAGES } from './pages';
import { useWatching } from './watching';

/** Every page, source and alert by its name, from the button or Ctrl or Cmd with K. */
export function SearchDialog() {
  const { days, alerts } = useWatching();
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
    ...days.map(({ id, name, about, silence }) => ({
      id: `source ${id}`,
      label: name,
      description: silence ? 'Silent now' : about,
      group: 'Sources',
      onSelect: go(`/sources/${id}`),
    })),
    ...alerts.map(({ id, title, severity, source }) => ({
      id,
      label: title,
      description: id,
      keywords: [severity, source],
      group: 'Alerts',
      onSelect: go(`/alerts/${id}`),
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
        label="Search Owlbarrow"
        placeholder="An alert, a source or a page"
        actions={actions}
        open={isOpen}
        onOpenChange={setOpen}
        shortcut="mod+k"
      />
    </>
  );
}

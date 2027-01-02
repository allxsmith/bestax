import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Command,
  Icon,
  IconButton,
  type CommandAction,
} from '@allxsmith/bestax-bulma';
import { PAGES } from './pages';
import { useReleasing } from './releasing';
import { nameOf, noteOf } from '../data/passport';

/** Every page and release by its name, from the button or Ctrl or Cmd with K. */
export function SearchDialog() {
  const { checks, releases, next } = useReleasing();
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
    ...releases.map(release => ({
      id: release.id,
      label: nameOf(release),
      description: `${release.id}. ${noteOf(checks, release)}`,
      keywords: release.carries.flatMap(({ text, finding }) =>
        finding ? [text, finding] : [text]
      ),
      group: 'Releases',
      onSelect: go(release === next ? '/' : `/evidence/${release.id}`),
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
        label="Search Tollstamp"
        placeholder="A release, what it carries or a page"
        actions={actions}
        open={isOpen}
        onOpenChange={setOpen}
        shortcut="mod+k"
      />
    </>
  );
}

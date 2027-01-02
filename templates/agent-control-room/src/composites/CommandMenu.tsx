import { useNavigate } from 'react-router';
import { Command, Icon, type CommandAction } from '@allxsmith/bestax-bulma';
import { setMode, useColorMode } from '../blocks/color-scheme';
import { useDay } from '../day';
import { aheadOf, needsYou } from '../reading';
import { PAGES, placeOf } from './places';
import { Plate } from './art';

/** Finds an agent, a question or a page, from the search or Ctrl or Cmd with K. */
export function CommandMenu({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  const navigate = useNavigate();
  const { day, send } = useDay();
  const { scheme } = useColorMode();
  const next = scheme === 'dark' ? 'light' : 'dark';
  const actions: CommandAction[] = [
    ...[...needsYou(day), ...aheadOf(day)].map(agent => ({
      id: placeOf(agent),
      label: agent.question!.ask,
      description: agent.setup.name,
      group: 'Questions',
      icon: <Icon name="circle-question" size="small" />,
    })),
    ...day.agents.map(agent => ({
      id: `/agents/${agent.id}`,
      label: agent.setup.name,
      description: agent.setup.job,
      group: 'Agents',
      icon: <Plate agent={agent} size={24} />,
    })),
    ...PAGES.map(({ to, name, icon }) => ({
      id: to,
      label: name,
      group: 'Pages',
      icon: <Icon name={icon} size="small" />,
    })),
    {
      id: 'hold',
      label: day.isHeld ? 'Let every agent go on' : 'Hold every agent',
      keywords: ['stop', 'pause'],
      group: 'Do',
      icon: <Icon name={day.isHeld ? 'play' : 'hand'} size="small" />,
      onSelect: () =>
        void send(
          to => to.hold(!day.isHeld),
          day.isHeld ? 'Every agent goes on.' : 'Every agent is held.'
        ),
    },
    {
      id: 'scheme',
      label: `Switch to ${next} mode`,
      keywords: ['theme', 'color'],
      group: 'Do',
      icon: <Icon name={next === 'dark' ? 'moon' : 'sun'} size="small" />,
      onSelect: () => setMode(next),
    },
  ];
  return (
    <Command.Dialog
      label="Find an agent, a question or a page"
      placeholder="Find an agent, a question or a page"
      shortcut="mod+k"
      portal
      open={isOpen}
      onOpenChange={onOpenChange}
      actions={actions}
      empty="Nothing by that name."
      onSelect={id => {
        if (id.startsWith('/')) void navigate(id);
      }}
    />
  );
}

import { Title } from '@allxsmith/bestax-bulma';
import { defineWidget } from '../blocks/widget-board';
import { HoldToUnlock } from '../composites/HoldToUnlock';
import { clock, isLocked, isOpen, useHome } from '../home';
import type { Happening } from '../hub';

/** Who was last through the door, or at its lock. */
function last(today: readonly Happening[]) {
  const one = today.find(
    happening =>
      happening.title &&
      happening.changes.some(
        ({ deviceId }) => deviceId === 'front-lock' || deviceId === 'front-door'
      )
  );
  if (!one?.title) return 'Nobody today';
  const who =
    one.kind === 'person'
      ? one.title.split(' ')[0]
      : (/^(Casey|Juniper)/.exec(one.because ?? '')?.[0] ?? 'Somebody');
  return `${who}, ${clock(one.at)}`;
}

export const lock = defineWidget({
  id: 'lock',
  name: 'Front door',
  about: 'Locked or not, and who was last through it.',
  icon: 'lock',
  sizes: ['small'],
  component: function Lock() {
    const { home, today } = useHome();
    return (
      <>
        <Title as="p" size="4" mb="0">
          {isOpen(home, 'door')
            ? 'Open'
            : isLocked(home)
              ? 'Locked'
              : 'Unlocked'}
        </Title>
        <p className="quiet mb-2">{last(today)}</p>
        <HoldToUnlock />
      </>
    );
  },
});

/** What's shut and off before bed, and what isn't. */
import type { Home } from '../hub';
import { deviceOf, isLocked, isOn, isOpen, litRooms, ofType } from './read';
import { count } from './read';

export interface Check {
  name: string;
  state: string;
  isGood: boolean;
}

export function checksOf(home: Home): Check[] {
  const windows = ofType(home, 'window');
  const open = windows.filter(window => window.open).length;
  const lit = litRooms(home).length;
  const oven = deviceOf(home, 'oven');
  const setting = oven && 'setting' in oven ? oven.setting : undefined;
  const isOvenOn = isOn(home, 'oven');
  return [
    {
      name: 'Garage door',
      state: isOpen(home, 'garage') ? 'Open' : 'Shut',
      isGood: !isOpen(home, 'garage'),
    },
    {
      name: 'Front door',
      state: isOpen(home, 'door')
        ? 'Open'
        : isLocked(home)
          ? 'Locked'
          : 'Unlocked',
      isGood: !isOpen(home, 'door') && isLocked(home),
    },
    {
      name: 'Windows',
      state: open ? count(open, 'open', 'open') : `All ${windows.length} shut`,
      isGood: !open,
    },
    {
      name: 'Oven',
      state: isOvenOn ? `On${setting ? `, ${setting}` : ''}` : 'Off',
      isGood: !isOvenOn,
    },
    {
      name: 'Lamps',
      state: lit ? count(lit, 'room') : 'All off',
      isGood: !lit,
    },
  ];
}

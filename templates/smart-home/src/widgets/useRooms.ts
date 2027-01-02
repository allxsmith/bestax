import { useHome } from '../home';

/** The house's rooms, for a widget's setting. */
export const useRooms = () =>
  useHome().home.rooms.map(({ id, name }) => ({ value: id, label: name }));

/** The rooms with heat of their own. */
export function useHeatedRooms() {
  const { home } = useHome();
  return home.rooms
    .filter(({ id }) =>
      home.devices.some(
        device =>
          device.type === 'climate' &&
          device.roomId === id &&
          device.target !== undefined
      )
    )
    .map(({ id, name }) => ({ value: id, label: name }));
}

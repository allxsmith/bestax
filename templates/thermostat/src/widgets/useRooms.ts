import { useHouse } from '../data/house';

/** The house's rooms, for a widget's setting. */
export const useRoomOptions = () =>
  useHouse().house.rooms.map(({ id, name }) => ({ value: id, label: name }));

/** One of them by its id, or the thermostat's own when that one has gone. */
export function useRoomBy(id: string) {
  const { rooms } = useHouse().house;
  return rooms.find(room => room.id === id) ?? rooms[0];
}

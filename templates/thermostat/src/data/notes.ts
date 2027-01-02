/** What people wrote on the roll, each at its moment. */
import { z } from 'zod';
import { keep, useKept } from './kept';

const note = z.object({
  id: z.string(),
  at: z.coerce.date(),
  text: z.string(),
});
export type Note = z.output<typeof note>;

const notes = keep<Note[]>('notes', z.array(note), [
  { id: 'door', at: new Date(2027, 0, 8, 17, 30), text: 'Back door open' },
  { id: 'snow', at: new Date(2027, 0, 18, 10), text: 'Snow, four inches' },
]);

export function useNotes() {
  const [value, set] = useKept(notes);
  return {
    notes: value,
    write: (next: Omit<Note, 'id'>) =>
      // A home's own network has no HTTPS, and so no crypto.randomUUID.
      set(was => [
        ...was,
        { ...next, id: `${Date.now()}-${Math.random().toString(36).slice(2)}` },
      ]),
    remove: (id: string) => set(was => was.filter(one => one.id !== id)),
  };
}

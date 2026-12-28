import { PEOPLE, TEAM } from '../data/seed';
import { useMail } from './useMail';

/** Names by address: whoever has written, and the team. */
export function useContacts() {
  const { conversations, personName } = useMail();
  const names = new Map<string, string>();
  for (const { person } of conversations) names.set(person.email, person.name);
  for (const who of PEOPLE) names.set(TEAM[who].email, personName(who));
  return names;
}

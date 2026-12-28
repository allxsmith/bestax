// The mail the layout loaded, and what every page works out from it the same
// way: who a person is, what a box holds and how it's counted.
import { useMemo } from 'react';
import {
  useRevalidator,
  useRouteLoaderData,
  type ShouldRevalidateFunctionArgs,
} from 'react-router';
import type { LoadedMail } from '../api';
import { useSession } from '../blocks/auth-kit';
import { TEAM, type Conversation, type PersonId } from '../data/seed';

export const MAIL_ROUTE = 'mail';

/** How many reloads a change to the mail has asked for that aren't done. */
let reloads = 0;

/**
 * Whether a new page loads the mail again. It's all here already, so opening
 * a conversation waits for nothing. Only a change, which asks for a reload,
 * gets one, and one that a new page cut short still does.
 */
export const mailReloads = ({
  formMethod,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) =>
  formMethod || reloads ? defaultShouldRevalidate : false;

export const newestAt = (one: Conversation) => one.messages.at(-1)!.at;

/** The mail, without what was deleted, and the ways into it. */
export function useMail() {
  const mail = useRouteLoaderData<LoadedMail>(MAIL_ROUTE);
  const { revalidate } = useRevalidator();
  const me = useSession()?.user.name ?? 'You';
  if (!mail) throw new Error('useMail belongs under the app’s layout.');
  return useMemo(() => {
    const conversations = mail.conversations.filter(one => !one.deleted);
    return {
      ...mail,
      conversations,
      me,
      refresh: async () => {
        reloads += 1;
        try {
          await revalidate();
        } finally {
          reloads -= 1;
        }
      },
      find: (id?: string) => conversations.find(one => one.id === id),
      personName: (id: PersonId) => (id === 'me' ? me : TEAM[id].name),
      label: (id?: string) => mail.labels.find(label => label.id === id),
      replyDraft: (id: string) => mail.drafts.find(d => d.conversation === id),
      openFor: (who?: PersonId) =>
        conversations.filter(one => one.status === 'open' && one.who === who)
          .length,
    };
  }, [mail, me, revalidate]);
}

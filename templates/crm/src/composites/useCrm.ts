// The book of business the layout loaded, and what every page works out from
// it the same way: who a person is, a deal's next step, and who's gone quiet.
import { useMemo } from 'react';
import {
  useRevalidator,
  useRouteLoaderData,
  type ShouldRevalidateFunctionArgs,
} from 'react-router';
import { useSession } from '../blocks/auth-kit';
import {
  STAGE,
  TEAM,
  TODAY,
  type Contact,
  type Crm,
  type Deal,
  type PersonId,
} from '../data/seed';
import { daysBetween } from '../dates';

export const CRM_ROUTE = 'crm';

/** How many reloads a change to the book has asked for that aren't done. */
let reloads = 0;

/**
 * Whether an address that changes loads the book again. What a list shows, its
 * search or its view, is in the query, and the book is the same for all of it.
 * One already being loaded still is, since the new address cuts it short.
 */
export const bookReloads = ({
  currentUrl,
  nextUrl,
  formMethod,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) =>
  !formMethod &&
  !reloads &&
  currentUrl.pathname === nextUrl.pathname &&
  currentUrl.search !== nextUrl.search
    ? false
    : defaultShouldRevalidate;

/** Two weeks without a word, and a contact has gone quiet. */
const QUIET_DAYS = 14;

export const quietFor = (contact: Contact) => {
  // Nobody has spoken to someone new yet, which isn't going quiet.
  if (!contact.last) return 0;
  const days = daysBetween(contact.last, TODAY);
  return days >= QUIET_DAYS ? days : 0;
};

export const total = (deals: Deal[]) =>
  deals.reduce((sum, deal) => sum + deal.value, 0);

/** What deals are worth at each stage's odds. */
export const weighted = (deals: Deal[]) =>
  deals.reduce((sum, deal) => sum + deal.value * STAGE[deal.stage].odds, 0);

export const isOpen = (deal: Deal) => !deal.lost && deal.stage !== 'Signed';

export function useCrm() {
  const crm = useRouteLoaderData<Crm>(CRM_ROUTE);
  const { revalidate } = useRevalidator();
  const me = useSession()?.user.name ?? 'You';
  if (!crm) throw new Error('useCrm belongs under the app’s layout.');
  return useMemo(() => {
    const companies = new Map(crm.companies.map(c => [c.id, c]));
    const contacts = new Map(crm.contacts.map(c => [c.id, c]));
    const byDue = [...crm.tasks].sort((a, b) => a.due.localeCompare(b.due));
    return {
      ...crm,
      tasks: byDue,
      refresh: async () => {
        reloads += 1;
        try {
          await revalidate();
        } finally {
          reloads -= 1;
        }
      },
      me,
      person: (id: PersonId) => (id === 'me' ? me : TEAM[id].name),
      companyName: (id: string) => companies.get(id)?.name ?? '',
      contact: (id?: string) => (id ? contacts.get(id) : undefined),
      /** The first thing left to do on a deal. */
      nextStep: (deal: Deal) => byDue.find(t => t.deal === deal.id && !t.done),
      /** Days since anyone spoke to the deal's company, once that's too long. */
      quietDeal: (deal: Deal) => {
        const days = crm.contacts
          .filter(c => c.company === deal.company)
          .flatMap(c => (c.last ? daysBetween(c.last, TODAY) : []));
        const least = Math.min(...days);
        return Number.isFinite(least) && least >= QUIET_DAYS ? least : 0;
      },
    };
  }, [crm, me, revalidate]);
}

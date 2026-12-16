// The admin's API, as the pages call it: plain fetches through the auth
// kit's client, which the mock answers in the browser (src/mocks/) until a
// real backend does.
import { get, post } from './blocks/auth-kit';
import type { Contact, Customer, Invoice, Plan } from './data/seed';
import type { Member, Settings, TeamRole } from './mocks/store';

export type { Contact, Customer, Invoice, Member, Plan, Settings, TeamRole };
export type { Status } from './data/seed';

export type Tone =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

export interface Overview {
  kpis: {
    mrr: number;
    mrrChange: number;
    workspaces: number;
    newThisMonth: number;
    churn: number;
    churnChange: number;
    online: number;
    onlineWorkspaces: number;
  };
  revenue: { month: string; starter: number; team: number; business: number }[];
  signups: { week: string; joined: number; left: number }[];
  planMix: { plan: Plan; count: number }[];
  newest: Customer[];
  activity: {
    id: string;
    icon: string;
    color: Tone;
    who: string;
    what: string;
    minutes: number;
  }[];
  notices: {
    id: string;
    icon: string;
    color: Tone;
    text: string;
    minutes: number;
    unread?: boolean;
  }[];
}

export interface CustomerDetail {
  customer: Customer;
  invoices: Invoice[];
  contacts: Contact[];
  usage: { day: string; active: number }[];
  note: string;
}

export const adminApi = {
  overview: () => get<Overview>('/api/overview'),
  customers: () => get<{ customers: Customer[] }>('/api/customers'),
  customer: (id: string) =>
    get<CustomerDetail>(`/api/customers/${encodeURIComponent(id)}`),
  addCustomer: (customer: {
    name: string;
    owner: string;
    email: string;
    plan: Plan;
  }) => post<{ customer: Customer }>('/api/customers', customer),
  deleteCustomers: (ids: string[]) =>
    post<{ deleted: number }>('/api/customers/delete', { ids }),
  changePlan: (ids: string[], plan: Plan) =>
    post<{ changed: number }>('/api/customers/plan', { ids, plan }),
  saveNote: (id: string, note: string) =>
    post<{ ok: true }>(`/api/customers/${encodeURIComponent(id)}/note`, {
      note,
    }),
  settings: () => get<{ settings: Settings }>('/api/settings'),
  saveSettings: (settings: Partial<Settings>) =>
    post<{ settings: Settings }>('/api/settings', settings),
  team: () => get<{ team: Member[] }>('/api/team'),
  invite: (email: string, role: TeamRole) =>
    post<{ member: Member }>('/api/team/invite', { email, role }),
  setRole: (email: string, role: TeamRole) =>
    post<{ ok: true }>('/api/team/role', { email, role }),
  removeMember: (email: string) =>
    post<{ ok: true }>('/api/team/remove', { email }),
  resetData: () => post<{ ok: true }>('/api/demo-data/reset'),
};

/** Minutes ago, as a person says it. */
export function ago(minutes: number) {
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`;
  if (minutes < 60 * 48) return 'Yesterday';
  if (minutes < 60 * 24 * 14)
    return `${Math.round(minutes / 60 / 24)} days ago`;
  return `${Math.round(minutes / 60 / 24 / 7)} weeks ago`;
}

export const money = (amount: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);

/** A YYYY-MM-DD date as "Dec 1, 2026". */
export const day = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

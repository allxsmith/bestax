import type { Role, User } from './auth.ts';
import { get, post } from './client.ts';

// The team: every account, with its role. Owners and admins see it and
// invite people to it, and owners set everyone else's role or remove them.

// An invitation nobody has answered yet. Its link goes only to its address.
export interface Invitation {
  id: string;
  email: string;
  role: Role;
  // The name of whoever sent it.
  invitedBy: string;
  sentAt: number;
  expiresAt: number;
  // The address has an account by now, so the link makes nothing: all
  // that's left to do with the invitation is revoke it.
  hasAccount: boolean;
}

export interface TeamState {
  // The team's name, or null for one that has none.
  team: { name: string | null };
  members: User[];
  canChangeRoles: boolean;
  // The roles the account may invite someone as: every role for an owner,
  // member and admin for an admin.
  inviteRoles: Role[];
  invitations: Invitation[];
}

export const teamApi = {
  members: () => get<TeamState>('/api/team'),

  setRole: (id: string, role: Role) =>
    post<{ member: User }>('/api/team/role', { id, role }),

  // Takes someone off the team: their account goes, their sessions end and
  // the invitations they sent stop working. Only an owner may, and never
  // themselves.
  removeMember: (id: string) =>
    post<{ member: User }>('/api/team/remove', { id }),

  // Invites an address that has no account yet. The link it's sent works
  // once, for 7 days. A note goes in the email, ahead of the link.
  invite: (email: string, role: Role, note?: string) =>
    post<{ invitation: Invitation }>('/api/team/invitations', {
      email,
      role,
      note,
    }),

  // A new link, for another 7 days; the old one stops working.
  resendInvitation: (id: string) =>
    post<{ invitation: Invitation }>('/api/team/invitations/resend', { id }),

  // Withdraws it: its link stops working at once.
  revokeInvitation: (id: string) =>
    post<{ email: string }>('/api/team/invitations/revoke', { id }),
};

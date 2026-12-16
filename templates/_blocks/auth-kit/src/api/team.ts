import type { Role, User } from './auth.ts';
import { get, post } from './client.ts';

// The team: every account, with its role. Owners and admins see it, and
// owners set everyone else's role.

export interface TeamState {
  members: User[];
  canChangeRoles: boolean;
}

export const teamApi = {
  members: () => get<TeamState>('/api/team'),

  setRole: (id: string, role: Role) =>
    post<{ member: User }>('/api/team/role', { id, role }),
};

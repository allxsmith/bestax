import type { Role } from './api/auth.ts';

// The team's roles, most able first, and how the pages show each: a name,
// an icon, the role in a sentence, and what it may do.
export const ROLES: Role[] = ['owner', 'admin', 'member'];

export const ROLE_NAMES: Record<Role, string> = {
  owner: 'Owner',
  admin: 'Admin',
  member: 'Member',
};

export const ROLE_ICONS: Record<Role, string> = {
  owner: 'crown',
  admin: 'user-gear',
  member: 'user',
};

export const A_ROLE: Record<Role, string> = {
  owner: 'an owner',
  admin: 'an admin',
  member: 'a member',
};

export const ROLE_MAY: Record<Role, string> = {
  owner: "Also sets everyone's role.",
  admin: 'Also sees the team, and invites people.',
  member: 'Works in the app, with no say over the team.',
};

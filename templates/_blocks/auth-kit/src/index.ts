// The auth kit: React Router in data mode, a fetch API answered by an MSW
// mock in the browser, and every account page. README.md beside this file
// says how the pieces fit and how to swap the mock for a real backend.

export { configureAuth, authConfig, type AuthConfig } from './config.ts';
export { startApp, type StartOptions } from './start.tsx';
export {
  accountRoutes,
  authRoot,
  authRoutes,
  errorRoutes,
  page,
  PageTitle,
  type PageGroup,
  type PageHandle,
} from './routes.tsx';
export {
  requireRole,
  requireSignedIn,
  requireSignedOut,
  safeNext,
  sessionContext,
  useSession,
} from './session.ts';
export { request, get, post, del, ApiError } from './api/client.ts';
export { authApi, type Role, type SessionInfo, type User } from './api/auth.ts';
export { accountApi, type TwoFactorState } from './api/account.ts';
export { teamApi, type Invitation, type TeamState } from './api/team.ts';
export { demoApi, type DemoAccount, type OutboxMessage } from './api/demo.ts';
export {
  AuthLayout,
  Brand,
  BrandMark,
  BackLink,
  Callout,
  AccountRow,
  FormError,
  IconTile,
  FormNotice,
  NightSky,
  OrDivider,
  type Tone,
  breakable,
} from './components/AuthLayout.tsx';
export { NotFound } from './pages/ErrorPages.tsx';
export { DemoInbox } from './components/DemoInbox.tsx';
export { CardTitle, PageHeading } from './components/PageHeading.tsx';
export { PageResult } from './components/PageResult.tsx';
export { StepUpDialog } from './components/StepUpDialog.tsx';
export {
  askToStepUp,
  cancelStepUp,
  confirmItsYou,
  needsStepUp,
  withStepUp,
  type StepUpFields,
  type StepUpMethods,
  type StepUpOutcome,
  type StepUpRequest,
} from './stepUp.ts';
export {
  InviteButton,
  InviteDialog,
  inviteAction,
  PendingInvitations,
  type InviteResult,
} from './components/TeamInvitations.tsx';
export {
  RemoveButton,
  RemoveDialog,
  removeAction,
  type RemoveResult,
} from './components/RemoveMember.tsx';
export { A_ROLE, ROLE_ICONS, ROLE_NAMES, ROLES } from './roles.ts';
export { errorMessage } from './errors.ts';

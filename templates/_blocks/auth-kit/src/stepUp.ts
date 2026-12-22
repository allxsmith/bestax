import { redirect } from 'react-router';
import {
  startAuthentication,
  WebAuthnAbortService,
} from '@simplewebauthn/browser';
import { accountApi } from './api/account.ts';
import { ApiError } from './api/client.ts';
import { errorMessage } from './errors.ts';

// The fresh check (step-up), for any route: the API answers a sensitive
// change with `step_up` until the session has confirmed it's the owner in
// the last five minutes, and the page asks for the check with StepUpDialog,
// then makes the change. The security center uses these, and so can an
// app's own routes, with withStepUp.

export type StepUpFields = Record<string, string>;

// The ways the account has to confirm it's them, as the API lists them.
export interface StepUpMethods {
  passkey: boolean;
  code: boolean;
  password: boolean;
}

// What StepUpDialog needs to ask for the check: the ways on offer, and the
// change to make once it passes.
export interface StepUpRequest {
  methods: StepUpMethods;
  retry: StepUpFields;
}

// The `intent` StepUpDialog's forms send.
export const STEP_UP_INTENT = 'step-up';

// Cancel during a passkey check stops the change it was for, whenever it
// comes: it ends the browser's prompt, and the check is marked, so one with
// no prompt open (its options, or the API's answer, still on the way) stops
// when that arrives. Checks are numbered, and Cancel marks every one started
// so far, so a later submission can't unmark one still running.
let checksStarted = 0;
let checksCancelled = 0;
// The passkey checks running now. Once the check has passed, the change is
// on its way and Cancel can't stop it, so the dialog offers Cancel only
// while this is above zero.
let checksRunning = 0;
const watchers = new Set<() => void>();
function running(by: 1 | -1) {
  checksRunning += by;
  for (const watcher of watchers) watcher();
}
export const watchChecks = (watcher: () => void) => {
  watchers.add(watcher);
  return () => void watchers.delete(watcher);
};
export const canCancelCheck = () => checksRunning > 0;
export function cancelStepUp() {
  checksCancelled = checksStarted;
  WebAuthnAbortService.cancelCeremony();
}

// The fresh check, by the way the visitor picked in StepUpDialog: its
// form's `method`, with the `code` or `password` typed. `signal` is the
// action's request's, which aborts when the visitor leaves the page. That
// counts as Cancel, whichever way they picked, and closes the prompt.
export async function confirmItsYou(
  fields: StepUpFields,
  signal?: AbortSignal
) {
  if (fields.method === 'passkey') {
    const check = (checksStarted += 1);
    const stopIfCancelled = () => {
      if (signal?.aborted || check <= checksCancelled)
        throw new Error('The passkey request was cancelled.');
    };
    const closePrompt = () => WebAuthnAbortService.cancelCeremony();
    signal?.addEventListener('abort', closePrompt);
    running(1);
    try {
      const { options } = await accountApi.stepUpOptions();
      stopIfCancelled();
      const response = await startAuthentication({ optionsJSON: options });
      stopIfCancelled();
      const passed = await accountApi.stepUp({ method: 'passkey', response });
      stopIfCancelled();
      return passed;
    } finally {
      signal?.removeEventListener('abort', closePrompt);
      running(-1);
    }
  }
  const passed = await accountApi.stepUp(
    fields.method === 'code'
      ? { method: 'code', code: fields.code }
      : { method: 'password', password: fields.password }
  );
  if (signal?.aborted) throw new Error('The check was cancelled.');
  return passed;
}

// Whether the API refused a change for want of a fresh check.
export const needsStepUp = (error: unknown) =>
  error instanceof ApiError && error.code === 'step_up';

// A session that ended meanwhile (another device changed the password, say)
// goes to sign in, and comes back to the page after.
export function signInAgainIf(error: unknown, request: Request) {
  if (error instanceof ApiError && error.status === 401) {
    const { pathname } = new URL(request.url);
    throw redirect(`/sign-in?next=${encodeURIComponent(pathname)}`);
  }
}

// What the step-up dialog offers, for the change it holds. The change goes
// into the page as data, so a field named `password` never rides along:
// a change that takes one asks for it after the check.
export async function askToStepUp(
  fields: StepUpFields,
  request: Request
): Promise<StepUpRequest> {
  try {
    const { methods } = await accountApi.stepUpOptions();
    const { password: _secret, ...retry } = fields;
    return { methods, retry };
  } catch (error) {
    signInAgainIf(error, request);
    throw error;
  }
}

// The check as an action's answer, with why the last try failed, if one did.
// When the API can't say which ways the account has, there's no dialog to
// show, so the answer is the error alone.
export async function offerStepUp(
  fields: StepUpFields,
  request: Request,
  error?: string
): Promise<{ stepUp: StepUpRequest; error?: string } | { error: string }> {
  try {
    const stepUp = await askToStepUp(fields, request);
    return error ? { stepUp, error } : { stepUp };
  } catch (cause) {
    // A redirect to sign in.
    if (cause instanceof Response) throw cause;
    return { error: error ?? errorMessage(cause) };
  }
}

// How a change behind a fresh check went: done, with what it answered; the
// check still to take (or to take again, with why the last try failed); or
// refused for another reason.
export type StepUpOutcome<T> =
  { done: T } | { stepUp: StepUpRequest; error?: string } | { error: string };

// For a route action whose change needs a fresh check. It reads the form,
// calls `change` with its fields, and, when the API answers `step_up`,
// answers with what StepUpDialog needs. The dialog posts back here: the
// check runs, then `change` with the fields the first try had.
//
//   export const cardAction = ({ request }: ActionFunctionArgs) =>
//     withStepUp(request, fields => cardApi.reveal(fields.id));
export async function withStepUp<T>(
  request: Request,
  change: (fields: StepUpFields) => Promise<T>
): Promise<StepUpOutcome<T>> {
  const form = Object.fromEntries(await request.formData()) as StepUpFields;
  let fields = form;
  if (form.intent === STEP_UP_INTENT) {
    try {
      fields = JSON.parse(form.retry) as StepUpFields;
    } catch {
      return { error: 'Start the change again.' };
    }
    try {
      await confirmItsYou(form, request.signal);
    } catch (error) {
      signInAgainIf(error, request);
      return offerStepUp(fields, request, errorMessage(error));
    }
  }
  try {
    return { done: await change(fields) };
  } catch (error) {
    signInAgainIf(error, request);
    if (needsStepUp(error)) return offerStepUp(fields, request);
    return { error: errorMessage(error) };
  }
}

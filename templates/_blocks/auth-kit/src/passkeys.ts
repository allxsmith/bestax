import { useEffect, useState } from 'react';
import { useSubmit } from 'react-router';
import {
  browserSupportsWebAuthnAutofill,
  sendSignal,
  startAuthentication,
  startRegistration,
  WebAuthnAbortService,
  type AuthenticationResponseJSON,
  type PublicKeyCredentialCreationOptionsJSON,
} from '@simplewebauthn/browser';
import { isInFolder } from './address.ts';
import { ApiError } from './api/client.ts';
import { authApi, type PasskeyState } from './api/auth.ts';

// The browser's side of passkeys. Each ceremony is the same three steps: the
// API issues options with a challenge, the browser makes or uses the
// passkey, the API checks the result. They run inside a route action, which
// starts straight after the click, so the browser still counts the click as
// the gesture a passkey prompt needs.

// WebAuthn signals tell the browser what the API knows, so the passkey list
// it shows stays true: a passkey the API no longer accepts drops out, and a
// changed name shows up. Browsers that lack them skip them, and nothing
// waits on them.
function signal(send: () => Promise<unknown>) {
  send().catch(() => {});
}

export function syncPasskeys(state: PasskeyState | undefined) {
  if (!state) return;
  signal(() =>
    sendSignal({
      signalName: 'allAcceptedCredentials',
      rpID: state.rpID,
      userID: state.userID,
      allAcceptedCredentialIDs: state.credentialIDs,
    })
  );
  signal(() =>
    sendSignal({
      signalName: 'currentUserDetails',
      rpID: state.rpID,
      userID: state.userID,
      userName: state.name,
      userDisplayName: state.displayName,
    })
  );
}

function forgetPasskey(rpID: string, credentialID: string) {
  signal(() =>
    sendSignal({ signalName: 'unknownCredential', rpID, credentialID })
  );
}

// Opens a passkey prompt, and closes it when the visitor leaves the page or
// submits something else, which abort the action's request and so its
// `signal`. It listens only while the prompt is open: closing ends whichever
// passkey request the page has, and before that it may be autofill's, which
// waits in the background on purpose.
async function promptUnlessLeft<T>(
  signal: AbortSignal | undefined,
  prompt: () => Promise<T>,
  // Told of an answer that comes after they left: a password manager may
  // draw a prompt of its own, which stays open.
  tooLate?: (response: T) => void
) {
  const stopIfLeft = () => {
    if (signal?.aborted) throw new Error('The passkey request was canceled.');
  };
  stopIfLeft();
  const closePrompt = () => WebAuthnAbortService.cancelCeremony();
  signal?.addEventListener('abort', closePrompt);
  try {
    const response = await prompt();
    if (signal?.aborted) tooLate?.(response);
    stopIfLeft();
    return response;
  } finally {
    signal?.removeEventListener('abort', closePrompt);
  }
}

// Asks the browser to make a passkey, for the API to add. `signal` is the
// action's request's, here and below, so leaving the page counts as Cancel.
// One made too late never reaches the API, so the browser is told to stop
// offering it.
export function makePasskey(
  options: PublicKeyCredentialCreationOptionsJSON,
  signal?: AbortSignal
) {
  return promptUnlessLeft(
    signal,
    () => startRegistration({ optionsJSON: options }),
    ({ id }) => forgetPasskey(options.rp.id ?? location.hostname, id)
  );
}

export async function signUpWithPasskey(signal?: AbortSignal) {
  const { options } = await authApi.signUpPasskeyOptions();
  const response = await makePasskey(options, signal);
  const result = await authApi.finishSignUpWithPasskey(response);
  syncPasskeys(result.passkeys);
  return result;
}

// Checks a passkey the browser handed over, from the button or from
// autofill. One the API doesn't know is reported to the browser, which can
// then stop offering it. An app in a folder doesn't report it: passkeys
// belong to the host, so it may be that of another app there, and a browser
// told so may delete it.
export async function finishPasskeySignIn(
  response: AuthenticationResponseJSON,
  rpID: string,
  autofill: boolean
) {
  try {
    const result = await authApi.verifyPasskeySignIn(response, autofill);
    syncPasskeys(result.passkeys);
    return result;
  } catch (error) {
    if (
      !isInFolder &&
      error instanceof ApiError &&
      error.code === 'unknown_credential'
    ) {
      forgetPasskey(rpID, response.id);
    }
    throw error;
  }
}

export async function signInWithPasskey(signal?: AbortSignal) {
  const { options } = await authApi.passkeySignInOptions();
  const response = await promptUnlessLeft(signal, () =>
    startAuthentication({ optionsJSON: options })
  );
  return finishPasskeySignIn(
    response,
    options.rpId ?? location.hostname,
    false
  );
}

export type AutofillStatus = 'off' | 'waiting' | 'chosen' | 'stopped';

// Passkey autofill: a conditional request waits on the field whose
// autocomplete ends in "webauthn", and the browser lists this site's passkeys
// among its suggestions. Choosing one submits it to the page's action with
// intent "autofill". The request starts again whenever `restartKey` changes,
// so a failed attempt (the action's answer) leaves autofill working.
export function usePasskeyAutofill(restartKey: unknown) {
  const submit = useSubmit();
  const [status, setStatus] = useState<AutofillStatus>('off');

  useEffect(() => {
    let active = true;
    (async () => {
      if (!(await browserSupportsWebAuthnAutofill())) return;
      try {
        const { options } = await authApi.passkeySignInOptions();
        if (!active) return;
        setStatus('waiting');
        const response = await startAuthentication({
          optionsJSON: options,
          useBrowserAutofill: true,
        });
        if (!active) return;
        setStatus('chosen');
        await submit(
          {
            intent: 'autofill',
            response: JSON.stringify(response),
            rpID: options.rpId ?? location.hostname,
          },
          { method: 'post' }
        );
      } catch {
        // The passkey button's own request cancels this one, and so does
        // leaving the page.
        if (active) setStatus('stopped');
      }
    })();
    return () => {
      active = false;
      WebAuthnAbortService.cancelCeremony();
    };
  }, [restartKey, submit]);

  return status;
}

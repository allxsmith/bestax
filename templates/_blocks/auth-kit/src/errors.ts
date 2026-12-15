import { WebAuthnError } from '@simplewebauthn/browser';
import { ApiError } from './api/client.ts';

// A plain sentence for an action that failed: the API's own message, or what
// went wrong with a passkey in the browser.
export function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof WebAuthnError) {
    if (error.code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED')
      return 'This device already has a passkey for this account.';
    if (error.code === 'ERROR_CEREMONY_ABORTED')
      return 'The passkey request was cancelled.';
  }
  if (error instanceof Error && error.name === 'NotAllowedError')
    return 'The passkey request was cancelled or timed out. Try again, or use another way in.';
  if (error instanceof Error) return error.message;
  return String(error);
}

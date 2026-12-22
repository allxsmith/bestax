import { useId, useSyncExternalStore } from 'react';
import { Form, useNavigation } from 'react-router';
import { Button, Icon, PasswordInput, PinInput } from '@allxsmith/bestax-bulma';
import {
  canCancelCheck,
  cancelStepUp,
  STEP_UP_INTENT,
  type StepUpFields,
  type StepUpMethods,
  watchChecks,
} from '../stepUp.ts';
import { AccountDialog, DialogActions } from './AccountDialog.tsx';
import { FormError, OrDivider } from './AuthLayout.tsx';

// Confirm it's you: a passkey first, then an app code or the password,
// whichever the account has. Its forms post the way picked, with the change
// it was opened for, to the page's own action (or `action`), which runs the
// check and then the change: withStepUp does both. Its forms leave the page
// behind scrolled where it was, in an app with React Router's
// ScrollRestoration.
export function StepUpDialog({
  methods,
  retry,
  what = 'This change',
  error,
  checking,
  action,
  onClose,
}: {
  methods: StepUpMethods;
  // The change to make once the check passes, as the action reads it back.
  retry: StepUpFields;
  // What the check is for, to start the dialog's first line: "Showing the
  // card number", say.
  what?: string;
  error?: string;
  // The way being checked, while the check (and the change after it) runs.
  // Left out, the dialog reads it from the navigation its own forms start.
  checking?: string;
  // Where the forms post, when that isn't the page's own route.
  action?: string;
  onClose: () => void;
}) {
  const id = useId();
  const navigation = useNavigation();
  // Only while the action runs, not while the page reads itself again after.
  const sent = navigation.state === 'submitting' ? navigation.formData : null;
  const way =
    checking ??
    (sent?.get('intent') === STEP_UP_INTENT
      ? String(sent.get('method'))
      : undefined);
  const busy = Boolean(way);
  // While a check runs, the dialog stays: putting it away wouldn't stop
  // the change. Cancel then ends a passkey check, until the check passes and
  // the change is on its way.
  const cancellable = useSyncExternalStore(watchChecks, canCancelCheck);
  const close = busy ? undefined : onClose;
  const cancel = busy
    ? way === 'passkey' && cancellable
      ? cancelStepUp
      : undefined
    : onClose;
  const carry = (
    <input type="hidden" name="retry" value={JSON.stringify(retry)} />
  );
  const typed = methods.code || methods.password;
  const ways = [
    methods.passkey && 'your passkey',
    methods.code
      ? 'a code from your authenticator app'
      : methods.password && 'your password',
  ].filter(Boolean);
  // An account single sign-on made has its organization's sign-in as the
  // check, which only signing in again renews.
  if (!ways.length)
    return (
      <AccountDialog
        icon="shield-halved"
        title="Confirm it's you"
        intro="Your organization's sign-in is how this account confirms it's you. Sign in again, then make the change within five minutes."
        onClose={close}
        footer={
          <DialogActions onCancel={close}>
            <Form method="post" action="/sign-out">
              <Button type="submit" color="primary">
                <Icon name="right-from-bracket" />
                <span>Sign out to sign in again</span>
              </Button>
            </Form>
          </DialogActions>
        }
      />
    );
  return (
    <AccountDialog
      icon="shield-halved"
      title="Confirm it's you"
      intro={`${what} needs a fresh check. Use ${ways.join(', or ')}.`}
      onClose={close}
      footer={
        <DialogActions onCancel={cancel}>
          {typed && (
            <Button
              type="submit"
              form={id}
              name="intent"
              value={STEP_UP_INTENT}
              isLoading={busy}
            >
              {methods.code
                ? 'Confirm with the code'
                : 'Confirm with your password'}
            </Button>
          )}
        </DialogActions>
      }
    >
      <FormError error={error} />
      {methods.passkey && (
        <Form method="post" action={action} preventScrollReset>
          {carry}
          <input type="hidden" name="method" value="passkey" />
          <Button
            type="submit"
            name="intent"
            value={STEP_UP_INTENT}
            color="primary"
            isFullwidth
            isLoading={busy}
          >
            <Icon name="fingerprint" />
            <span>Use your passkey</span>
          </Button>
        </Form>
      )}
      {methods.passkey && typed && <OrDivider>Or</OrDivider>}
      {typed && (
        <Form method="post" id={id} action={action} preventScrollReset>
          {carry}
          <input
            type="hidden"
            name="method"
            value={methods.code ? 'code' : 'password'}
          />
          {methods.code ? (
            <PinInput
              label="Authenticator code"
              name="code"
              length={6}
              required
            />
          ) : (
            <PasswordInput
              label="Your password"
              name="password"
              autoComplete="current-password"
              required
            />
          )}
        </Form>
      )}
    </AccountDialog>
  );
}

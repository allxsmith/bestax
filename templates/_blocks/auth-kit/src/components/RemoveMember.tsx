import { useEffect, useId, useState, type RefObject } from 'react';
import { Form, useNavigation } from 'react-router';
import { Button, Icon, IconButton, Strong } from '@allxsmith/bestax-bulma';
import type { User } from '../api/auth.ts';
import { teamApi } from '../api/team.ts';
import { errorMessage } from '../errors.ts';
import { focusIfLost } from '../../lost-focus';
import { AccountDialog, DialogActions } from './AccountDialog.tsx';
import { FormError } from './AuthLayout.tsx';

// Taking someone off the team, for the app's team page: the button beside a
// member, the dialog that asks first, and the part of the page's action that
// does it. Only an owner may, and never themselves, so the page shows the
// button where the team's `canChangeRoles` and the row allow it.

export type RemoveResult = { removed: User } | { removeError: string };

// The removal's part of a team page's action, by the form's `intent`. It
// answers undefined for any other form, which the page's own action handles.
export async function removeAction(
  form: FormData
): Promise<RemoveResult | undefined> {
  if (form.get('intent') !== 'remove-member') return undefined;
  try {
    const { member } = await teamApi.removeMember(String(form.get('id') ?? ''));
    return { removed: member };
  } catch (error) {
    return { removeError: errorMessage(error) };
  }
}

// The button that opens the dialog, for a member's row.
export function RemoveButton({
  member,
  onClick,
}: {
  member: User;
  onClick: () => void;
}) {
  return (
    <IconButton
      type="button"
      icon="user-xmark"
      aria-label={`Remove ${member.name}`}
      size="small"
      color="text"
      data-remove-member={member.id}
      onClick={onClick}
    />
  );
}

// Asks before anyone goes. It posts to the page's own action, which hands
// the form to removeAction. The page shows it for a member of its list, so
// it closes as they leave the list, and one who couldn't be removed is still
// there, with the reason. `result` is the page's action data.
export function RemoveDialog({
  member,
  result,
  focusAfter,
  onClose,
}: {
  member: User;
  result: unknown;
  // Where focus goes once the member's row, and the button in it that opened
  // the dialog, are gone.
  focusAfter: RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const formId = useId();
  // An answer from before the dialog opened isn't this removal's.
  const [stale] = useState(result);
  const error =
    result !== stale &&
    typeof result === 'object' &&
    result !== null &&
    'removeError' in result
      ? String(result.removeError)
      : undefined;
  // The dialog hands focus back to what opened it as it closes, so this
  // looks after that. Safari doesn't focus a button that's clicked, so the
  // row's own gets it here while it's still there, as after Cancel.
  useEffect(
    () => () =>
      queueMicrotask(() => {
        focusIfLost(
          document.querySelector<HTMLElement>(
            `[data-remove-member="${CSS.escape(member.id)}"]`
          ) ?? focusAfter.current
        );
      }),
    [focusAfter, member.id]
  );
  const busy = useNavigation().formData?.get('intent') === 'remove-member';
  return (
    <AccountDialog
      icon="user-xmark"
      tone="danger"
      role="alertdialog"
      title={`Remove ${member.name}?`}
      intro={
        <>
          <Strong>{member.email}</Strong> is signed out everywhere at once, and
          their account and any invitations they sent are deleted. To bring them
          back, invite them again.
        </>
      }
      onClose={busy ? undefined : onClose}
      footer={
        <DialogActions onCancel={busy ? undefined : onClose}>
          <Button
            type="submit"
            form={formId}
            name="intent"
            value="remove-member"
            color="danger"
            isLoading={busy}
          >
            <Icon name="user-xmark" />
            <span>Remove from the team</span>
          </Button>
        </DialogActions>
      }
    >
      <FormError error={error} />
      <Form method="post" id={formId}>
        <input type="hidden" name="id" value={member.id} />
      </Form>
    </AccountDialog>
  );
}

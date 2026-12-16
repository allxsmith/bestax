import { useNavigation, useSubmit } from 'react-router';

/** What the landing page's buttons ask its action to do. */
export type DemoIntent = 'sign-in-as' | 'sign-out' | 'reset';

/**
 * Posts a demo change to the landing page's action (homeAction), which
 * makes it and comes back to the page. A navigation rather than a fetch, so
 * the page viewer, which reads the demo again after each one, shows the
 * same accounts and session as the page. The scroll stays where it is.
 */
export function useDemoAction() {
  const submit = useSubmit();
  const navigation = useNavigation();
  const form = navigation.state === 'idle' ? undefined : navigation.formData;
  const intent = form?.get('intent') ?? undefined;
  const email = form?.get('email') ?? undefined;

  return {
    run(next: DemoIntent, account?: string) {
      // One change at a time: the buttons wait while one runs.
      if (form) return;
      void submit(
        account ? { intent: next, email: account } : { intent: next },
        {
          method: 'post',
          preventScrollReset: true,
        }
      );
    },
    /** Whether this change is the one running. */
    isRunning: (which: DemoIntent, account?: string) =>
      intent === which && (account === undefined || email === account),
    /** Whether any change is running, so the other buttons wait. */
    busy: form !== undefined,
  };
}

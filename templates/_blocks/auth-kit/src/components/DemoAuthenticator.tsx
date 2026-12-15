import { useEffect, useState } from 'react';
import { CopyButton, Group, Message, Strong } from '@allxsmith/bestax-bulma';
import { demoApi, type DemoAuthenticatorCode } from '../api/demo.ts';

// The demo's stand-in for an authenticator app: the current six-digit code
// for the account signing in or setting up, or `email`, read from the mock
// again as each code runs out. With no mock (a real backend), it shows
// nothing.
export function DemoAuthenticator({ email }: { email?: string }) {
  const [current, setCurrent] = useState<DemoAuthenticatorCode | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    const load = async () => {
      const next = await demoApi.authenticator(email).catch(() => null);
      if (!active) return;
      setCurrent(next);
      if (next) timer = setTimeout(load, next.secondsLeft * 1000 + 250);
    };
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [email]);

  if (!current) return null;
  return (
    <Message
      color="info"
      size="small"
      mt="5"
      title="Demo authenticator app"
      data-testid="demo-authenticator"
    >
      <Group gap="2">
        <Strong textSize="4" data-testid="demo-totp">
          {current.code}
        </Strong>
        <CopyButton value={current.code} size="small" />
      </Group>
    </Message>
  );
}

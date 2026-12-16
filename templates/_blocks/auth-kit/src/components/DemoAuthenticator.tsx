import { useEffect, useState } from 'react';
import {
  Box,
  CopyButton,
  Flex,
  Group,
  Icon,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import { demoApi, type DemoAuthenticatorCode } from '../api/demo.ts';

// The demo's stand-in for an authenticator app: the current six-digit code
// for the account signing in or setting up, or `email`, read from the mock
// again as each code runs out. With no mock (a real backend), it shows
// nothing.
export function DemoAuthenticator({ email }: { email?: string }) {
  const [current, setCurrent] = useState<DemoAuthenticatorCode | null>(null);
  // Seconds until the code changes, counted down between loads.
  const [left, setLeft] = useState(0);

  useEffect(() => {
    const tick = setInterval(() => setLeft(n => Math.max(n - 1, 0)), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    const load = async () => {
      const next = await demoApi.authenticator(email).catch(() => null);
      if (!active) return;
      setCurrent(next);
      if (next) setLeft(next.secondsLeft);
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
    <Box
      hasShadow={false}
      bgColor="info"
      backgroundColorShade="soft"
      p="4"
      mt="5"
      data-testid="demo-authenticator"
    >
      <Group gap="2" alignItems="center" mb="2">
        <Icon name="mobile-screen" textColor="info" colorShade="bold" />
        <Strong textColor="info" colorShade="bold">
          Demo authenticator app
        </Strong>
      </Group>
      <Flex justifyContent="space-between" alignItems="center">
        {current.code ? (
          <Strong textSize="3" data-testid="demo-totp">
            {current.code}
          </Strong>
        ) : (
          <Paragraph textColor="grey" data-testid="demo-totp-wait">
            Used. The next code comes in {left}s.
          </Paragraph>
        )}
        <Group gap="2" alignItems="center">
          <Paragraph textSize="7" textColor="grey">
            <Icon name="clock" size="small" />
            {left}s
          </Paragraph>
          {current.code && (
            <CopyButton value={current.code} showLabel={false} />
          )}
        </Group>
      </Flex>
    </Box>
  );
}

import { useEffect, useState } from 'react';
import { Button, Icon, Span } from '@allxsmith/bestax-bulma';

/** How long to wait before another email, in seconds. */
const WAIT = 45;

/**
 * Sends the email again, then waits before it can go once more. The time
 * left counts down on the button for the eye. A screen reader is told once
 * that an email went, and not read each second.
 */
export function Resend({ children = 'Resend' }: { children?: string }) {
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(0);
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  const isWaiting = left > 0;

  useEffect(() => {
    if (!isWaiting) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isWaiting]);

  const send = () => {
    if (isWaiting) return;
    setNow(Date.now());
    setUntil(Date.now() + WAIT * 1000);
  };

  return (
    <>
      <Button
        size="small"
        aria-disabled={isWaiting || undefined}
        className={isWaiting ? 'tape-waiting' : undefined}
        onClick={send}
      >
        <Icon name="rotate-right" size="small" />
        <span>{children}</span>
        {isWaiting && (
          <Span aria-hidden="true" fontFamily="monospace" ml="1">
            0:{String(left).padStart(2, '0')}
          </Span>
        )}
      </Button>
      <Span role="status" visibility="sr-only">
        {isWaiting && `Sent. You can send another in ${WAIT} seconds.`}
      </Span>
    </>
  );
}

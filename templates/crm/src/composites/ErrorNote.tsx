import { useEffect, useRef, type ReactNode } from 'react';
import { Notification } from '@allxsmith/bestax-bulma';

/** What's wrong with a form, over its fields. Each failed try takes the focus here. */
export function ErrorNote({
  tries,
  children,
}: {
  tries: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), [tries]);
  return (
    <div ref={ref} tabIndex={-1} role="alert">
      <Notification color="danger" isLight mb="5">
        {children}
      </Notification>
    </div>
  );
}

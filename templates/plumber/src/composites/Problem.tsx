import { useEffect, useRef } from 'react';
import { PaleNotice } from '../blocks/pale-tones';

/**
 * What stopped a booking. It takes the focus when it appears, which scrolls to
 * it and reads it out: on a phone the button pressed is a long way below.
 */
export function Problem({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), [text]);
  return (
    <div ref={ref} tabIndex={-1} className="problem">
      <PaleNotice color="danger">{text}</PaleNotice>
    </div>
  );
}

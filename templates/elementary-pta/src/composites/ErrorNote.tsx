import { useEffect, useRef, type ReactNode } from 'react';
import { Block } from '@allxsmith/bestax-bulma';
import { Note } from './Note';

/** What's wrong with a form, over its fields. Each failed try takes the focus here. */
export function ErrorNote({
  tries,
  title,
  children,
}: {
  tries: number;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), [tries]);
  return (
    <Block mb="5">
      <div ref={ref} tabIndex={-1} role="alert">
        <Note icon="circle-exclamation" title={title} tone="danger">
          {children}
        </Note>
      </div>
    </Block>
  );
}

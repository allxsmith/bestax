import { useId, type ReactNode } from 'react';
import { Paragraph, Title } from '@allxsmith/bestax-bulma';

/** A part of the page: a heading, a line under it, and what it holds. */
export function Part({
  title,
  lead,
  beside,
  size = '4',
  children,
}: {
  title: string;
  lead?: ReactNode;
  /** A control on the heading's line. */
  beside?: ReactNode;
  size?: '4' | '5';
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section className="part" aria-labelledby={id}>
      <div className="part-head">
        <div>
          <Title as="h2" textSize={size} id={id} mb="0">
            {title}
          </Title>
          {lead ? <Paragraph className="is-quiet">{lead}</Paragraph> : null}
        </div>
        {beside}
      </div>
      {children}
    </section>
  );
}

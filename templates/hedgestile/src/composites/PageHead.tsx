import type { ReactNode } from 'react';
import { Title } from '@allxsmith/bestax-bulma';

/** What a page has to say, in one line, and what can be done about it. */
export function PageHead({
  title,
  text,
  action,
}: {
  title: string;
  text: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        <Title as="h1">{title}</Title>
        <p className="page-lead">{text}</p>
      </div>
      {action && <div className="page-actions">{action}</div>}
    </div>
  );
}

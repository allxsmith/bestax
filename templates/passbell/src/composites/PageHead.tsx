import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon, Title } from '@allxsmith/bestax-bulma';

/** What a page has to say, in one line, and the way back from it. */
export function PageHead({
  title,
  text,
  back,
  action,
}: {
  title: string;
  text?: ReactNode;
  back?: { to: string; name: string };
  action?: ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        {back && (
          <Link to={back.to} className="back">
            <Icon name="arrow-left" />
            {back.name}
          </Link>
        )}
        <Title as="h1">{title}</Title>
        {text && <p className="page-lead">{text}</p>}
      </div>
      {action}
    </div>
  );
}

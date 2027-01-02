import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon, Title } from '@allxsmith/bestax-bulma';
import { useTitle } from './useTitle';

/** What a page has to say, on the checked floor, and the way back from it. */
export function PageHead({
  title,
  text,
  back,
  face,
  children,
}: {
  title: string;
  text?: ReactNode;
  back?: { to: string; name: string };
  /** A face or a chair beside the title, where there's room. */
  face?: ReactNode;
  /** What can be done from here. */
  children?: ReactNode;
}) {
  useTitle(title);
  return (
    <div className="page-head">
      <div className="site-row">
        {back && (
          <Link to={back.to} className="back">
            <Icon name="arrow-left" />
            {back.name}
          </Link>
        )}
        <div className="page-head-row">
          {face && <div className="page-face">{face}</div>}
          <div className="page-words">
            <Title as="h1">{title}</Title>
            {text && <p className="page-lead">{text}</p>}
          </div>
          {children && <div className="page-actions">{children}</div>}
        </div>
      </div>
    </div>
  );
}

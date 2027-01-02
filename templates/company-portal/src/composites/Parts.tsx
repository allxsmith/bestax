/** The small pieces every page is made of. */
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Box, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { useTitle } from './hooks';

/** A page's name, a line about it, and what sits across from them. */
export function PageTitle({
  title,
  children,
  aside,
}: {
  title: string;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  useTitle(title);
  return (
    <div className="page-title">
      <div>
        <Title as="h1" className="hd is-page" mb="0">
          {title}
        </Title>
        {children && (
          <Paragraph className="is-quiet lead">{children}</Paragraph>
        )}
      </div>
      {aside}
    </div>
  );
}

export function Card({
  children,
  className = '',
  id,
  'aria-label': label,
}: {
  children: ReactNode;
  className?: string;
  /** Given to one the page moves the focus to. */
  id?: string;
  'aria-label'?: string;
}) {
  return (
    <Box
      className={`card-plain ${className}`}
      id={id}
      tabIndex={id ? -1 : undefined}
      role={label ? 'region' : undefined}
      aria-label={label}
    >
      {children}
    </Box>
  );
}

/** A card's heading, and a link to the rest of it. */
export function Heading({
  children,
  more,
  level = 'h2',
}: {
  children: ReactNode;
  more?: { to: string; text: string };
  level?: 'h2' | 'h3';
}) {
  return (
    <div className="heading">
      <Title as={level} className="hd is-card" mb="0">
        {children}
      </Title>
      {more && (
        <Link to={more.to} className="more">
          {more.text}
        </Link>
      )}
    </div>
  );
}

import type { ReactNode } from 'react';
import { Box, Title } from '@allxsmith/bestax-bulma';

/** A card of a page, with a heading and a line under it. */
export const Panel = ({
  title,
  about,
  end,
  className = '',
  children,
}: {
  title?: string;
  about?: ReactNode;
  /** What sits at the heading's far end. */
  end?: ReactNode;
  className?: string;
  children: ReactNode;
}) => (
  <Box className={`slab ${className}`}>
    {title ? (
      <div className="panel-head">
        <Title as="h2" className="head-4">
          {title}
        </Title>
        {end}
        {about ? <p className="is-quiet">{about}</p> : null}
      </div>
    ) : null}
    {children}
  </Box>
);

/** A page's name, what it's for, and what you can do to all of it. */
export const PageHead = ({
  over,
  title,
  lead,
  children,
  picture,
}: {
  over?: string;
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
  picture?: ReactNode;
}) => (
  <header className="page-head">
    {picture}
    <div className="page-words">
      {over ? <p className="page-over">{over}</p> : null}
      <Title as="h1" className="head-1">
        {title}
      </Title>
      {lead ? <p className="page-lead">{lead}</p> : null}
    </div>
    {children ? <div className="page-actions">{children}</div> : null}
  </header>
);

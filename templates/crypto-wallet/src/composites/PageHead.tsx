import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import { Icon, Link, Paragraph, Title } from '@allxsmith/bestax-bulma';

export const PageHead = ({
  title,
  children,
  hasBack = false,
}: {
  title: string;
  children?: ReactNode;
  /** A way back to the purse, for a page the tabs don't have. */
  hasBack?: boolean;
}) => (
  <div className="page-head">
    {hasBack && (
      <Link as={RouterLink} to="/" className="back">
        <Icon name="arrow-left" size="small" />
        <span>Back</span>
      </Link>
    )}
    <Title as="h1" tabIndex={-1}>
      {title}
    </Title>
    {children && <Paragraph>{children}</Paragraph>}
  </div>
);

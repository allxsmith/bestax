import type { ReactNode } from 'react';
import { Paragraph, Title } from '@allxsmith/bestax-bulma';

export const PageHead = ({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) => (
  <div className="page-head">
    <Title as="h1" tabIndex={-1}>
      {title}
    </Title>
    {children && <Paragraph className="lead">{children}</Paragraph>}
  </div>
);

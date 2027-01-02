import type { ReactNode } from 'react';
import { Paragraph, Title } from '@allxsmith/bestax-bulma';

/** The red top of a page: a line, the headline, and what goes under it. */
export const Top = ({
  line,
  title,
  text,
  children,
}: {
  line?: string;
  title: string;
  text?: string;
  children?: ReactNode;
}) => (
  <div className="page-top">
    <div className="wrap">
      {line && <Paragraph className="page-top-line">{line}</Paragraph>}
      <Title as="h1" className="heading-1">
        {title}
      </Title>
      {text && <Paragraph className="page-top-text">{text}</Paragraph>}
      {children}
    </div>
  </div>
);

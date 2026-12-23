import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Breadcrumb,
  Column,
  Columns,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';

/**
 * A page's head on the muted band: the trail home, an eyebrow, a size 2
 * heading, a line under it, and what goes beside them from a tablet up.
 */
export function PageHead({
  crumbs,
  eyebrow,
  title,
  text,
  aside,
  children,
}: {
  /** The trail after Home: each a label and, but for the last, where it goes. */
  crumbs: Array<[label: string, to?: string]>;
  eyebrow?: ReactNode;
  title: ReactNode;
  text?: ReactNode;
  aside?: ReactNode;
  /** Under the words, such as a checkout's steps. */
  children?: ReactNode;
}) {
  return (
    <Band tone="muted">
      <Breadcrumb size="small">
        <li>
          <Link to="/">Home</Link>
        </li>
        {crumbs.map(([label, to]) =>
          to ? (
            <li key={label}>
              <Link to={to}>{label}</Link>
            </li>
          ) : (
            <li key={label} className="is-active">
              <a aria-current="page" href="#main">
                {label}
              </a>
            </li>
          )
        )}
      </Breadcrumb>
      <Columns isVCentered mb="0">
        <Column>
          {eyebrow && <Block mb="3">{eyebrow}</Block>}
          <Title as="h1" textSize="2" textSizeMobile="3" textWeight="bold">
            {title}
          </Title>
          {text && (
            <SubTitle as="p" textSize="5" mt="3">
              {text}
            </SubTitle>
          )}
        </Column>
        {aside && <Column isNarrow>{aside}</Column>}
      </Columns>
      {children}
    </Band>
  );
}

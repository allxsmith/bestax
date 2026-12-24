import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Breadcrumb,
  Column,
  Columns,
  Icon,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';

/**
 * A page's head on the scheme's second shade: the trail home, a tag, a
 * heading and a line, with its actions or figures at the side.
 */
export function PageHead({
  crumb,
  tag,
  title,
  text,
  actions,
}: {
  /** The page's name at the end of the trail. */
  crumb: string;
  tag?: ReactNode;
  title: ReactNode;
  text?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Band tone="muted">
      <Breadcrumb size="small">
        <li>
          <Link to="/">
            <Icon name="house" size="small" />
            <span>Home</span>
          </Link>
        </li>
        <li className="is-active">
          <a aria-current="page" href="#main">
            {crumb}
          </a>
        </li>
      </Breadcrumb>
      <Columns isVCentered mb="0">
        <Column>
          {tag}
          <Title
            as="h1"
            textSize="2"
            textSizeMobile="3"
            textWeight="semibold"
            mt={tag ? '3' : undefined}
          >
            {title}
          </Title>
          {text && (
            <SubTitle as="p" textSize="5" mt="3">
              {text}
            </SubTitle>
          )}
        </Column>
        {actions && <Column isNarrow>{actions}</Column>}
      </Columns>
    </Band>
  );
}

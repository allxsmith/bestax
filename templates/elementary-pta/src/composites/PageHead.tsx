import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Breadcrumb,
  Column,
  Columns,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';

/** A page's head on the primary's soft shade: the trail home, the title, a line, and what goes beside them. */
export function PageHead({
  title,
  text,
  children,
}: {
  title: string;
  text: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Band tone="soft">
      <Breadcrumb size="small">
        <li>
          <Link to="/">Home</Link>
        </li>
        <li className="is-active">
          <a aria-current="page" href="#main">
            {title}
          </a>
        </li>
      </Breadcrumb>
      <Columns isVCentered mb="0">
        <Column>
          <Title
            as="h1"
            textSize="2"
            textSizeMobile="3"
            textWeight="bold"
            mb="0"
          >
            {title}
          </Title>
          <SubTitle as="p" textSize="5" mt="4">
            {text}
          </SubTitle>
        </Column>
        {children && <Column isNarrow>{children}</Column>}
      </Columns>
    </Band>
  );
}

import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Breadcrumb,
  Buttons,
  Column,
  Columns,
  Icon,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';

/** A page's words in its dark band: the trail home, a size 2 heading, a line and its actions. */
export function PageIntro({
  icon,
  crumb,
  title,
  text,
  actions,
}: {
  icon: string;
  crumb: string;
  title: ReactNode;
  text: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Columns mb="0">
      <Column sizeTablet="10" sizeDesktop="7">
        <Breadcrumb>
          <li>
            <Link to="/">
              <Icon name="house" size="small" />
              <span>Home</span>
            </Link>
          </li>
          <li className="is-active">
            <a aria-current="page" href="#main">
              <Icon name={icon} size="small" />
              <span>{crumb}</span>
            </a>
          </li>
        </Breadcrumb>
        <Title
          as="h1"
          textSize="2"
          textSizeMobile="3"
          textWeight="semibold"
          textColor="white"
        >
          {title}
        </Title>
        <SubTitle
          as="p"
          textSize="5"
          textColor="primary"
          colorShade="90"
          mt="3"
        >
          {text}
        </SubTitle>
        {actions && <Buttons mt="5">{actions}</Buttons>}
      </Column>
    </Columns>
  );
}

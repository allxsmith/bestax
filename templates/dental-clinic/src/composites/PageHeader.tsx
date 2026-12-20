import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Breadcrumb,
  Container,
  Icon,
  Section,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';

/** A page's head on the scheme's second shade: the trail home, a heading and a line. */
export function PageHeader({
  icon,
  crumb,
  title,
  text,
}: {
  icon: string;
  crumb: string;
  title: string;
  text: ReactNode;
}) {
  return (
    <Section bgColor="scheme-main-bis">
      <Container>
        <Breadcrumb>
          <li>
            <RouterLink to="/">
              <Icon name="house" size="small" />
              <span>Home</span>
            </RouterLink>
          </li>
          <li className="is-active">
            <a aria-current="page" href="#main">
              <Icon name={icon} size="small" />
              <span>{crumb}</span>
            </a>
          </li>
        </Breadcrumb>
        <Title as="h1" textSize="2" textWeight="bold">
          {title}
        </Title>
        <SubTitle as="p" textSize="5" mt="0">
          {text}
        </SubTitle>
      </Container>
    </Section>
  );
}

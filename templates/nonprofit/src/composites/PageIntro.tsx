import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Breadcrumb,
  Buttons,
  Column,
  Columns,
  Container,
  Icon,
  Section,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';

/** An inner page's green band: the trail home, its heading, a line, and what sits across from them. */
export function PageIntro({
  icon,
  crumb,
  title,
  text,
  actions,
  aside,
}: {
  icon: string;
  crumb: string;
  title: ReactNode;
  text: ReactNode;
  actions?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <Section
      className="grove-band"
      bgColor="success"
      backgroundColorShade="soft"
    >
      <Container>
        <Columns isVCentered>
          <Column sizeDesktop="7">
            <Breadcrumb className="grove-crumbs">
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
            <Title as="h1" textSize="1" textSizeMobile="2" textWeight="bold">
              {title}
            </Title>
            <SubTitle as="p" textSize="5" mt="3">
              {text}
            </SubTitle>
            {actions && <Buttons mt="5">{actions}</Buttons>}
          </Column>
          {aside && (
            <Column isNarrow ml="auto">
              {aside}
            </Column>
          )}
        </Columns>
      </Container>
    </Section>
  );
}

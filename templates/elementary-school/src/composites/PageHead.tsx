import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Breadcrumb,
  Buttons,
  Column,
  Columns,
  Flex,
  Icon,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { ToneTile } from './ToneTile';

/**
 * A page's head on the scheme's second shade: the trail home, the title with
 * its icon, a line, and the page's buttons at the side.
 */
export function PageHead({
  title,
  icon,
  text,
  under,
  actions,
}: {
  title: string;
  icon: string;
  text: ReactNode;
  /** The page this one sits under, on the trail. */
  under?: { label: string; to: string };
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
        {under && (
          <li>
            <Link to={under.to}>{under.label}</Link>
          </li>
        )}
        <li className="is-active">
          <a aria-current="page" href="#main">
            {title}
          </a>
        </li>
      </Breadcrumb>
      <Columns isVCentered mb="0">
        <Column>
          <Flex alignItems="center" gap="2">
            <ToneTile name={icon} hideOnPhone />
            <Title as="h1" textSize="2" textSizeMobile="3" mb="0">
              {title}
            </Title>
          </Flex>
          <SubTitle as="p" textSize="5" mt="4">
            {text}
          </SubTitle>
        </Column>
        {actions && (
          <Column isNarrow>
            <Buttons>{actions}</Buttons>
          </Column>
        )}
      </Columns>
    </Band>
  );
}

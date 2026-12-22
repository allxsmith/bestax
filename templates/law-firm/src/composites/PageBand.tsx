import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Breadcrumb,
  Container,
  Icon,
  Link,
  Media,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { Eyebrow, Lead } from './Type';

export interface Crumb {
  label: string;
  /** Left out on the last one, the page itself. */
  to?: string;
}

/** The trail home. On a navy band its links are light, and the page white. */
export function Trail({
  crumbs,
  onDark,
}: {
  crumbs: Crumb[];
  onDark?: boolean;
}) {
  const link = onDark
    ? ({ textColor: 'primary', colorShade: '80' } as const)
    : ({ textColor: 'primary', colorShade: 'on-scheme' } as const);
  return (
    <Breadcrumb size="small" mb={onDark ? '5' : '0'}>
      {[{ label: 'Home', to: '/' }, ...crumbs].map(crumb =>
        crumb.to ? (
          <li key={crumb.label}>
            <Link as={RouterLink} to={crumb.to} {...link}>
              {crumb.label}
            </Link>
          </li>
        ) : (
          <li key={crumb.label} className="is-active">
            <Link
              aria-current="page"
              href="#main"
              textColor={onDark ? 'white' : 'inherit'}
            >
              {crumb.label}
            </Link>
          </li>
        )
      )}
    </Breadcrumb>
  );
}

/** The thin row over a page that opens on its own heading: the trail alone. */
export function TrailBar({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <Section bgColor="scheme-main-bis" py="4">
      <Container>
        <Trail crumbs={crumbs} />
      </Container>
    </Section>
  );
}

/**
 * The head of an inner page, on the firm's navy: the trail home, an eyebrow,
 * the heading and a line, with an icon beside them and actions under them.
 */
export function PageBand({
  crumbs,
  eyebrow,
  title,
  lead,
  icon,
  children,
}: {
  crumbs: Crumb[];
  eyebrow: string;
  title: string;
  lead: string;
  icon?: string;
  /** Under the line: the page's actions. */
  children?: ReactNode;
}) {
  return (
    <Band tone="deep">
      <Trail crumbs={crumbs} onDark />
      <Media>
        {icon && (
          <Media.Left displayMobile="none">
            <Icon
              name={icon}
              size="large"
              textSize="3"
              radius="large"
              bgColor="primary"
              backgroundColorShade="25"
              textColor="warning"
              p="5"
            />
          </Media.Left>
        )}
        <Media.Content>
          <Eyebrow onDark>{eyebrow}</Eyebrow>
          <Title as="h1" textSize="1" textSizeMobile="2" textColor="white">
            {title}
          </Title>
          <Container breakpoint="tablet" isMax mx="0">
            <Lead onDark>{lead}</Lead>
          </Container>
          {children && (
            <Block mt="5" mb="0">
              {children}
            </Block>
          )}
        </Media.Content>
      </Media>
    </Band>
  );
}

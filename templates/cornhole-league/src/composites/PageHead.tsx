import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Breadcrumb,
  Flex,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { Eyebrow } from '../blocks/marketing-kit';

export interface Crumb {
  label: string;
  to?: string;
}

/** The trail above a page's heading. The last crumb is the page itself. */
export function Crumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <Breadcrumb aria-label="Breadcrumb" size="small" mb="4">
      {crumbs.map(crumb =>
        crumb.to ? (
          <li key={crumb.label}>
            <RouterLink to={crumb.to}>{crumb.label}</RouterLink>
          </li>
        ) : (
          <li key={crumb.label} className="is-active">
            <RouterLink to="." aria-current="page">
              {crumb.label}
            </RouterLink>
          </li>
        )
      )}
    </Breadcrumb>
  );
}

/**
 * What every inner page opens with: the trail, an eyebrow, the page's one
 * `h1`, a line under it, and the page's own controls at the right.
 */
export function PageHead({
  crumbs,
  eyebrow,
  icon,
  title,
  text,
  actions,
}: {
  crumbs?: Crumb[];
  eyebrow?: ReactNode;
  icon?: string;
  title: ReactNode;
  text?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Block mb="5">
      {crumbs && <Crumbs crumbs={crumbs} />}
      <Flex
        justifyContent="space-between"
        alignItems="flex-end"
        flexWrap="wrap"
        gap="4"
      >
        <Block mb="0">
          {eyebrow && <Eyebrow icon={icon}>{eyebrow}</Eyebrow>}
          <Title
            as="h1"
            textSize="2"
            textSizeMobile="3"
            textWeight="bold"
            mt={eyebrow ? '3' : undefined}
          >
            {title}
          </Title>
          {text && (
            <SubTitle as="p" textSize="5" textSizeMobile="6" mt="3">
              {text}
            </SubTitle>
          )}
        </Block>
        {actions && (
          <Flex alignItems="center" gap="3" flexWrap="wrap">
            {actions}
          </Flex>
        )}
      </Flex>
    </Block>
  );
}

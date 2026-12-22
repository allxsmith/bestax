// What a deal's page and a contact's page share: the crumbs over them, and
// what shows when an address names a record that isn't there.
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Breadcrumb,
  Button,
  EmptyState,
  Icon,
} from '@allxsmith/bestax-bulma';

export function Crumbs({
  to,
  parent,
  children,
}: {
  to: string;
  parent: string;
  children: ReactNode;
}) {
  return (
    <Breadcrumb mb="4">
      <li>
        <Link to={to}>{parent}</Link>
      </li>
      <li className="is-active">
        <a aria-current="page">{children}</a>
      </li>
    </Breadcrumb>
  );
}

export function Gone({
  what,
  to,
  back,
}: {
  what: string;
  to: string;
  back: string;
}) {
  return (
    <Box>
      <EmptyState
        icon={<Icon name="magnifying-glass" />}
        title={`No ${what} at this address`}
        titleAs="h1"
        description="It may have been in the data before a reset."
      >
        <EmptyState.Actions>
          <Button as={Link} to={to}>
            {back}
          </Button>
        </EmptyState.Actions>
      </EmptyState>
    </Box>
  );
}

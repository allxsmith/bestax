import { Link } from 'react-router';
import { Button, EmptyState } from '@allxsmith/bestax-bulma';
import { SignalPicture } from '../composites/art';
import { useTitle } from '../hooks';

/** For an address that isn't a page, or an agent that isn't there. */
export function NotFound({
  title = 'This track goes nowhere',
  about = 'There’s no page at this address.',
  to = '/',
  way = 'Back to the line',
}: {
  title?: string;
  about?: string;
  to?: string;
  way?: string;
}) {
  useTitle(title);
  return (
    <EmptyState className="nothing">
      <SignalPicture size={128} />
      <EmptyState.Title as="h1">{title}</EmptyState.Title>
      <EmptyState.Description>{about}</EmptyState.Description>
      <EmptyState.Actions>
        <Button as={Link} to={to} color="primary">
          {way}
        </Button>
      </EmptyState.Actions>
    </EmptyState>
  );
}

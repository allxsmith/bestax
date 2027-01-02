import { Link } from 'react-router';
import { Button, EmptyState } from '@allxsmith/bestax-bulma';
import { useTitle } from '../hooks';

/** A page for something that isn't there, with a way back. */
export function Gone({
  title,
  words,
  back,
}: {
  title: string;
  words: string;
  back: { to: string; name: string };
}) {
  useTitle(title);
  return (
    <div className="page is-empty">
      <EmptyState>
        <EmptyState.Title as="h1">{title}</EmptyState.Title>
        <EmptyState.Description>{words}</EmptyState.Description>
        <EmptyState.Actions>
          <Button as={Link} color="primary" to={back.to}>
            {back.name}
          </Button>
        </EmptyState.Actions>
      </EmptyState>
    </div>
  );
}

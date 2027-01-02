import { useNavigate } from 'react-router';
import { Button, EmptyState } from '@allxsmith/bestax-bulma';
import { useTitle } from '../hooks';

export function NotFound({
  title = 'That isn’t on any shelf',
  about = 'The address may be mistyped, or what it named is gone.',
}: {
  title?: string;
  about?: string;
}) {
  const navigate = useNavigate();
  useTitle(title);
  return (
    <div className="page is-empty">
      <EmptyState>
        <EmptyState.Title as="h1">{title}</EmptyState.Title>
        <EmptyState.Description>{about}</EmptyState.Description>
        <EmptyState.Actions>
          <Button color="primary" isRounded onClick={() => void navigate('/')}>
            Back to the shelf
          </Button>
        </EmptyState.Actions>
      </EmptyState>
    </div>
  );
}

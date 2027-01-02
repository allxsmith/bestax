import { Link } from 'react-router';
import { Button } from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/hooks.ts';
import { Top } from '../composites/Top.tsx';

/** Any address without a page, and an incident that isn't in the list. */
export function NotFound() {
  useTitle('Page not found');
  return (
    <>
      <Top
        title="An empty hook"
        text="There’s no page or incident at this address."
      />
      <div className="wrap page">
        <Button as={Link} to="/incidents" color="primary">
          See all the incidents
        </Button>
      </div>
    </>
  );
}

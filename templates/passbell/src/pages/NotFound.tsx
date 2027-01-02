import { Link } from 'react-router';
import { Button } from '@allxsmith/bestax-bulma';
import { PageHead } from '../composites/PageHead';
import { useTitle } from '../composites/useTitle';

export function NotFound() {
  useTitle('Page not found');
  return (
    <div className="page">
      <PageHead
        title="Nothing here"
        text="That table or page isn’t open. It may have paid and gone."
      />
      <Button as={Link} to="/tables" color="primary">
        See the tables
      </Button>
    </div>
  );
}

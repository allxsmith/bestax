import { Link as RouterLink } from 'react-router';
import { Button } from '@allxsmith/bestax-bulma';
import { PageHead } from '../composites/PageHead.tsx';

export const NotFound = () => (
  <>
    <PageHead title="There’s no page here">
      The address may have been cut short. Your purse is where it was.
    </PageHead>
    <Button as={RouterLink} to="/" color="primary">
      Back to your purse
    </Button>
  </>
);

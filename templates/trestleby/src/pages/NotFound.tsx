import { Link } from 'react-router';
import { Button } from '@allxsmith/bestax-bulma';
import { PageHead } from '../composites/PageHead';
import { ChairIcon } from '../composites/Chair';

export const NotFound = () => (
  <PageHead
    title="Nobody sits here"
    text="There’s no such page, or whoever was on it has gone since."
    face={<ChairIcon />}
  >
    <Button as={Link} to="/" color="primary">
      Back to the table
    </Button>
  </PageHead>
);

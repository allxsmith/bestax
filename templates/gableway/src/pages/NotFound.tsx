import { Link } from 'react-router';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import { Missing } from '../composites/Missing';

export function NotFound() {
  return (
    <Missing
      icon="signs-post"
      title="We can't find that page"
      description="It may have moved. The search has every home we list."
    >
      <Button as={Link} to="/homes" color="primary">
        <Icon name="magnifying-glass" />
        <span>Find homes</span>
      </Button>
    </Missing>
  );
}

/** For a home's address that no listing has, as a sold one leaves. */
export function NoHome() {
  return (
    <Missing
      icon="house-circle-xmark"
      title="That home is not listed"
      description="It may have sold. The search has every home we list."
    >
      <Button as={Link} to="/homes" color="primary">
        <Icon name="magnifying-glass" />
        <span>Find homes</span>
      </Button>
    </Missing>
  );
}

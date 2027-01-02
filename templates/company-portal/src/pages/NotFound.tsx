import { Link } from 'react-router';
import { Button, Buttons, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { glazeClass } from '../composites/Art';
import { useTitle } from '../composites/hooks';

/** A wall with one tile missing. */
export function NotFound() {
  useTitle('Page not found');
  return (
    <div className="not-found">
      <div className="not-found-wall" aria-hidden="true">
        {Array.from({ length: 15 }, (_, index) => (
          <span
            key={index}
            className={index === 7 ? 'is-gap' : glazeClass((index * 3) % 8)}
          />
        ))}
      </div>
      <Title as="h1" className="hd is-page" mb="0">
        There’s a tile missing here
      </Title>
      <Paragraph className="lead is-quiet">
        The page has moved, or it was never made.
      </Paragraph>
      <Buttons mb="0">
        <Button as={Link} to="/" color="primary">
          Go home
        </Button>
        <Button as={Link} to="/search">
          Search
        </Button>
      </Buttons>
    </div>
  );
}

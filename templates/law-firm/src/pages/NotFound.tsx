import { Link } from 'react-router';
import {
  Button,
  Buttons,
  Center,
  Container,
  Icon,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { Eyebrow, Lead } from '../composites/Type';

export function NotFound() {
  return (
    <Section>
      <Container py="6" textAlign="centered">
        <Eyebrow>Error 404</Eyebrow>
        <Title as="h1" textSize="1" textSizeMobile="2">
          We couldn’t find that page
        </Title>
        <Lead mb="5">
          The link may be old, or the page has moved. Head home, or look through
          our practice areas.
        </Lead>
        <Center>
          <Buttons isCentered>
            <Button as={Link} to="/" color="primary">
              <Icon name="house" />
              <span>Back to the home page</span>
            </Button>
            <Button as={Link} to="/practice-areas">
              Practice areas
            </Button>
          </Buttons>
        </Center>
      </Container>
    </Section>
  );
}

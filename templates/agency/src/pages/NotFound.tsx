import { Link } from 'react-router';
import {
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Icon,
  Section,
  Tag,
} from '@allxsmith/bestax-bulma';
import { Lead, PageTitle } from '../composites/Type';

export function NotFound() {
  return (
    <Section>
      <Container py="5">
        <Columns isCentered>
          <Column sizeTablet="10" sizeDesktop="7" textAlign="centered">
            <Tag isRounded mb="4">
              <Icon name="signs-post" size="small" />
              <span>Error 404</span>
            </Tag>
            <PageTitle>We couldn’t find that page</PageTitle>
            <Lead mt="4">
              The link may be old, or the project has moved. Head home, or look
              through the work.
            </Lead>
            <Buttons isCentered mt="5">
              <Button as={Link} to="/" color="primary" isRounded>
                <Icon name="house" />
                <span>Back to the home page</span>
              </Button>
              <Button as={Link} to="/work" isRounded>
                See our work
              </Button>
            </Buttons>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

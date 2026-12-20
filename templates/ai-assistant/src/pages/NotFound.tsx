import { Link } from 'react-router';
import {
  Button,
  Buttons,
  Column,
  Columns,
  Icon,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { LighthouseArt } from '../composites/LighthouseArt';
import { DEMO } from '../content';

export function NotFound() {
  return (
    <Band>
      <Columns isCentered>
        <Column sizeTablet="10" sizeDesktop="7" textAlign="centered">
          <LighthouseArt short />
          <Tag isRounded mt="5">
            <Icon name="signs-post" size="small" />
            <span>Error 404</span>
          </Tag>
          <Title
            as="h1"
            textSize="2"
            textSizeMobile="3"
            textWeight="bold"
            mt="3"
          >
            We couldn't find that page
          </Title>
          <SubTitle as="p" textSize="5" mt="3">
            The link may be old, or the page has moved. Head home, or ask the
            demo what you were after.
          </SubTitle>
          <Buttons isCentered mt="5">
            <Button as={Link} to="/" color="primary">
              <Icon name="house" />
              <span>Back to the home page</span>
            </Button>
            <Button as={Link} to={DEMO}>
              <Icon name="comments" />
              <span>Try the live demo</span>
            </Button>
          </Buttons>
        </Column>
      </Columns>
    </Band>
  );
}

import { Link as RouterLink } from 'react-router';
import {
  Button,
  Buttons,
  Icon,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';

export function NotFound() {
  return (
    <Band>
      <Icon
        name="compass"
        size="large"
        textSize="2"
        textColor="primary"
        colorShade="on-scheme"
      />
      <Title as="h1" textSize="2" mt="4">
        Off the chart
      </Title>
      <SubTitle as="p" textSize="5">
        There’s no page here. Take another sight, or start from somewhere you
        know.
      </SubTitle>
      <Buttons>
        <Button as={RouterLink} to="/" color="primary">
          The course
        </Button>
        <Button as={RouterLink} to="/my-course">
          My course
        </Button>
      </Buttons>
    </Band>
  );
}

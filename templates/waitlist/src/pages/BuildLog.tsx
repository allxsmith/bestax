import { Link as RouterLink } from 'react-router';
import {
  Button,
  Column,
  Columns,
  Container,
  Icon,
  Section,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { Changelog } from '../blocks/changelog';
import { Eyebrow } from '../blocks/marketing-kit';
import { Mono } from '../composites/Mono';
import { RELEASES } from '../content';

export function BuildLog() {
  return (
    <Section>
      <Container>
        <Columns isCentered>
          <Column sizeDesktop="10">
            <Eyebrow icon="hammer">
              <Mono>build log</Mono>
            </Eyebrow>
            <Title
              as="h1"
              textSize="2"
              textSizeMobile="3"
              textWeight="bold"
              mt="4"
            >
              What we shipped this week
            </Title>
            <SubTitle as="p" textSize="5" mt="3" mb="5">
              Every Friday, a short note on what changed in the beta, newest
              first.
            </SubTitle>
            <Button as={RouterLink} to="/#join" color="primary" mb="6">
              <Icon name="ticket" />
              <span>Join the waitlist</span>
            </Button>
            <Changelog isCode releases={RELEASES} />
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

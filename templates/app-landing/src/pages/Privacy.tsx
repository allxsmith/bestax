import {
  Block,
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
  TableOfContents,
  Title,
} from '@allxsmith/bestax-bulma';
import { Eyebrow } from '../blocks/marketing-kit';
import { Callout } from '../composites/Callout';
import { POLICY } from '../content';

export function Privacy() {
  return (
    <Section>
      <Container>
        <Columns isCentered>
          <Column sizeDesktop="10">
            <Eyebrow icon="shield-halved">Privacy</Eyebrow>
            <Title as="h1" textSize="2" textWeight="bold" mt="4" mb="2">
              Privacy policy
            </Title>
            <Paragraph textColor="grey" mb="5">
              Last updated <time dateTime="2026-03-03">March 3, 2026</time>
            </Paragraph>
            <Callout icon="seedling" title="The short version">
              We keep your plants, not your data. No ads, no selling, nothing
              you didn’t type or snap yourself.
            </Callout>
            <Columns gapTablet="6" mt="5">
              <Column sizeTablet="4" sizeDesktop="3">
                <TableOfContents
                  isSticky
                  className="rain-toc"
                  labels={{ title: 'On this page' }}
                  items={POLICY.map(({ id, title }) => ({ id, label: title }))}
                />
              </Column>
              <Column>
                {POLICY.map(({ id, title, body }) => (
                  <Block key={id} mb="6">
                    <Title
                      as="h2"
                      id={id}
                      textSize="4"
                      textWeight="bold"
                      mb="2"
                    >
                      {title}
                    </Title>
                    {typeof body === 'string' || id === 'contact' ? (
                      <Paragraph>{body}</Paragraph>
                    ) : (
                      body
                    )}
                  </Block>
                ))}
              </Column>
            </Columns>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

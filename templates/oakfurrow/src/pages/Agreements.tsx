import {
  Block,
  Button,
  Column,
  Columns,
  Container,
  Content,
  Flex,
  Icon,
  Section,
  Span,
  TableOfContents,
  Title,
} from '@allxsmith/bestax-bulma';
import { Callout } from '../blocks/fintech-kit';
import { AGREEMENTS } from '../data/agreements';

/** What an account and the card agree to, and what a visitor should know. */
export function Agreements() {
  return (
    <Section>
      <Container>
        <Columns gap="6">
          <Column sizeDesktop="3" displayTouch="none">
            <TableOfContents
              isSticky
              offset={80}
              items={AGREEMENTS.map(({ id, title }) => ({ id, label: title }))}
            />
          </Column>
          <Column sizeDesktop="9">
            <Flex
              justifyContent="space-between"
              alignItems="center"
              flexWrap="wrap"
              gap="3"
              mb="5"
            >
              <Title as="h1" textSize="2" mb="0">
                Agreements and disclosures
              </Title>
              <Button size="small" onClick={() => window.print()}>
                <Icon name="print" />
                <Span>Print</Span>
              </Button>
            </Flex>
            <Callout
              color="warning"
              icon="flask"
              title="Written for a template"
            >
              None of this binds anyone. A real broker&apos;s agreements are
              written by its lawyers.
            </Callout>
            <Content>
              {AGREEMENTS.map(({ id, title, text }, at) => (
                <Block key={id}>
                  <h2 id={id} style={{ scrollMarginTop: '5rem' }}>
                    {at + 1}. {title}
                  </h2>
                  {text.map(words => (
                    <p key={words}>{words}</p>
                  ))}
                </Block>
              ))}
            </Content>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

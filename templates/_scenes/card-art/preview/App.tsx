import {
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  CARD_DESIGNS,
  CARD_DESIGN_NAMES,
  CardArt,
  type CardDesign,
} from './scenes/card-art';

const designs = Object.keys(CARD_DESIGNS) as CardDesign[];

// Every design, then the card's other states, for an invented bank. At
// `#card` the page shows one card alone, the picture the gallery uses.
export default function App() {
  if (window.location.hash === '#card')
    return <CardArt fit="cover" style={{ height: '100vh' }} />;
  return (
    <Section>
      <Container>
        <Title as="h1">Card art</Title>
        <Columns isMultiline>
          {designs.map((design, at) => (
            <Column key={design} sizeTablet="half" sizeDesktop="one-third">
              <CardArt
                design={design}
                seed={at + 2}
                issuer="Thistlebrook"
                holder="IMANI CASTELLANOS"
                label={`Thistlebrook Everyday card, ${CARD_DESIGN_NAMES[design]} design, ending 0001`}
              />
              <Paragraph mt="2" textWeight="semibold">
                {CARD_DESIGN_NAMES[design]}
              </Paragraph>
            </Column>
          ))}
          <Column sizeTablet="half" sizeDesktop="one-third">
            <CardArt
              virtual
              number="0000 0000 0000 0002"
              issuer="Thistlebrook"
              holder="IMANI CASTELLANOS"
            />
            <Paragraph mt="2" textWeight="semibold">
              Virtual, shown
            </Paragraph>
          </Column>
          <Column sizeTablet="half" sizeDesktop="one-third">
            <CardArt frozen issuer="Thistlebrook" holder="IMANI CASTELLANOS" />
            <Paragraph mt="2" textWeight="semibold">
              Frozen
            </Paragraph>
          </Column>
          <Column sizeTablet="half" sizeDesktop="one-third">
            <CardArt
              virtual
              frozen
              issuer="Thistlebrook"
              holder="IMANI CASTELLANOS"
            />
            <Paragraph mt="2" textWeight="semibold">
              Virtual, frozen
            </Paragraph>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

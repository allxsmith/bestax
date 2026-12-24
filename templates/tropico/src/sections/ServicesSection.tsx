import {
  Block,
  Button,
  Buttons,
  Card,
  Column,
  Columns,
  Container,
  Icon,
  Paragraph,
  Section,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';

const services = [1, 2, 3];

/**
 * "Our Services": three cards, on the home page and the services page. Each
 * card's fruit, a picture of an orange in the original, is Font Awesome's
 * lemon in the cards' orange, at the picture's size, and decoration, as the
 * picture with its empty `alt` was.
 */
function ServicesSection() {
  return (
    <Section>
      <Container>
        <Block textAlign="centered" mb="5">
          <Title size="1">Our Services</Title>
          <SubTitle as="h4">
            There are many variations of passages of Lorem Ipsum available, but
            the majority have
          </SubTitle>
        </Block>
        <Columns>
          {services.map(service => (
            <Column key={service}>
              <Card className="tropico-card">
                <Card.Content>
                  <Block textAlign="centered" mb="0">
                    <Icon
                      name="lemon"
                      variant="solid"
                      features="fa-4x"
                      className="tropico-fruit"
                    />
                  </Block>
                  <Title
                    size="3"
                    textAlign="centered"
                    className="tropico-fruit-name"
                  >
                    Orange
                  </Title>
                  <Paragraph textAlign="centered">
                    There are many variations of passages of Lorem Ipsum
                    available, but the majority have suffered alteration in some
                    form, by injected humour, or randomised words which don't
                    look even slightly believable.
                  </Paragraph>
                </Card.Content>
              </Card>
            </Column>
          ))}
        </Columns>
        <Buttons isCentered>
          <Button size="medium" className="tropico-black">
            Read More
          </Button>
        </Buttons>
      </Container>
    </Section>
  );
}

export default ServicesSection;

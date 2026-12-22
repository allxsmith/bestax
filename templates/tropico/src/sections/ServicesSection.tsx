import {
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
        <div className="has-text-centered" id="services-text-container">
          <Title size="1">Our Services</Title>
          <SubTitle as="h4">
            There are many variations of passages of Lorem Ipsum available, but
            the majority have
          </SubTitle>
        </div>
        <br />
        <Columns>
          {services.map(service => (
            <Column key={service}>
              <Card>
                <Card.Content>
                  <div className="has-text-centered">
                    <Icon
                      name="lemon"
                      variant="solid"
                      features="fa-4x"
                      className="card-product-icon"
                    />
                  </div>
                  <Title
                    size="3"
                    textAlign="centered"
                    className="card-product-description"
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
          <Button color="black" size="medium">
            Read More
          </Button>
        </Buttons>
      </Container>
    </Section>
  );
}

export default ServicesSection;

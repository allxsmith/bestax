import {
  Block,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Image,
  Paragraph,
  Section,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { FreshFruit } from '../scenes/fresh-fruit';

/**
 * Each row's picture is the scene library's fresh fruit, its `kind` the
 * fruit it shows, alternating oranges and guavas as the original's pictures
 * do, with the row's own seed, so no two rows look alike.
 */
const fruits = [
  { name: 'Best Fresh Orange', kind: 'orange', alt: 'Oranges' },
  { name: 'Best Fresh Grapes', kind: 'guava', alt: 'Guavas' },
  { name: 'Best Fresh Grapes', kind: 'orange', alt: 'Oranges' },
  { name: 'Best Fresh Orange', kind: 'guava', alt: 'Guavas' },
  { name: 'Best Fresh Grapes', kind: 'guava', alt: 'Guavas' },
] as const;

/** "Fresh Fruits": a row per fruit, on the home page and the fruits page. */
function FreshFruitsSection() {
  return (
    <Section>
      <Container>
        <Block textAlign="centered" pb="6" mb="0">
          <Title size="1">Fresh Fruits</Title>
          <SubTitle as="h3">
            There are many variations of passages of Lorem Ipsum available, but
            the majority have
          </SubTitle>
        </Block>
        {fruits.map((fruit, index) => (
          <Columns key={index}>
            <Column
              size="three-quarters"
              display="flex"
              justifyContent="center"
              flexDirection="column"
            >
              <Title size="3">{fruit.name}</Title>
              <Paragraph mb="5">
                but the majority have suffered alteration in some form, by
                injected humour, or randomised words which don't look even
                slightly believable. If you are going to use a passage of Lorem
                Ipsum, you need to be
              </Paragraph>
              <Buttons>
                <Button size="medium" className="tropico-black">
                  Buy Now
                </Button>
              </Buttons>
            </Column>
            <Column>
              <Image as="figure">
                <FreshFruit
                  kind={fruit.kind}
                  seed={index + 1}
                  label={fruit.alt}
                />
              </Image>
            </Column>
          </Columns>
        ))}
      </Container>
    </Section>
  );
}

export default FreshFruitsSection;

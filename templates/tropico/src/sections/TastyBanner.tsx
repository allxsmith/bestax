import { Block, Section, Title } from '@allxsmith/bestax-bulma';
import { FruitSlices } from '../scenes/fruit-slices';

/**
 * The "Very tasty fruits" banner, on the home page and the fruits page. Its
 * picture is the scene library's fruit slices, which keep a calm band across
 * the middle for the white title, covering the banner behind it. The title
 * sits above it, and screen readers pass over it, as they did the CSS
 * background before it.
 */
function TastyBanner() {
  return (
    <Section
      display="flex"
      alignItems="center"
      justifyContent="center"
      overflow="hidden"
      pos="relative"
      className="tropico-band"
    >
      <Block overlay mb="0" aria-hidden>
        <FruitSlices fit="cover" />
      </Block>
      <Title size="1" textAlign="centered" textColor="white" pos="relative">
        VERY TASTY FRUITS
      </Title>
    </Section>
  );
}

export default TastyBanner;

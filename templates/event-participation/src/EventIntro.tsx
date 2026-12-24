import {
  Block,
  Image,
  Paragraph,
  Reveal,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { Medal } from './scenes/medal';

/**
 * The logo, the headings and the invitation, which come in one after another
 * when the page opens. The logo takes the scheme's palette, since it draws no
 * field of its own, and holds still, as the original's logo image did. Each
 * line has a Block of its own, so its color can fade with the scheme while
 * the Block moves.
 */
function EventIntro({ palette }: { palette: 'night' | 'sunlit' }) {
  return (
    <Reveal cascade delay={50} cascadeInterval={70} duration={500}>
      <Image as="figure" size="96x96" textAlign="centered" mx="auto" mb="2">
        <Medal
          label="Bulma Event Participation Template Logo"
          palette={palette}
          still
        />
      </Image>
      <Block mb="0">
        {/* `size` would also make it an <h3>, so the size is a helper. */}
        <Title textSize="3" textWeight="bold" className="event-title">
          Our Company Celebrates 50 Years!
        </Title>
      </Block>
      <Block>
        <SubTitle
          as="h2"
          textWeight="semibold"
          textTransform="uppercase"
          className="event-subtitle"
        >
          Celebrate with us!
        </SubTitle>
      </Block>
      <Block mb="0">
        <Paragraph>
          We invite you to our Press Conference &amp; VIP Cocktail on{' '}
          <strong>
            <time dateTime="2027-01-01">January 1st 2027</time>
          </strong>{' '}
          at Tae Kwon Do, VIP hall.
          <br />
          We’re so pleased to welcome you to our celebration of linking people
          together.
        </Paragraph>
      </Block>
      <Block mt="3">
        <Paragraph className="event-hint">
          Select below the talks that you will participate in.
        </Paragraph>
      </Block>
    </Reveal>
  );
}

export default EventIntro;

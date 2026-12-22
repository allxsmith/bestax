import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Emphasis,
  Icon,
  Paragraph,
  Section,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { Faq } from '../blocks/faq';
import { Eyebrow } from '../blocks/marketing-kit';
import { DisplayTitle } from '../composites/DisplayTitle';
import { PiecePicture } from '../composites/Pictures';
import { SectionTitle } from '../composites/SectionTitle';
import { findPiece } from '../data/products';
import { MENDS, REPAIR_ANSWERS } from '../data/repairs';

/** The repair service: what is mended, how long it takes, and what can't be. */
export function Repairs() {
  const shirt = findPiece('fieldwork-overshirt');
  return (
    <>
      <Section>
        <Container>
          <Columns isVCentered gap="6">
            <Column>
              <Eyebrow icon="scissors">Repairs for life</Eyebrow>
              <DisplayTitle as="h1" textSize="1" mt="4" mb="4">
                Send it back <Emphasis>worn out.</Emphasis>
              </DisplayTitle>
              <Paragraph textSize="5" mb="5">
                We mend what we make, free, for as long as you own it. First
                owner or fifth, receipt or none.
              </Paragraph>
              <Buttons>
                <Button
                  as={Link}
                  to="/repairs/book"
                  color="primary"
                  size="medium"
                >
                  <span>Book a repair</span>
                  <Icon name="arrow-right" />
                </Button>
                <Button as={Link} to="/track" size="medium">
                  Follow a repair
                </Button>
              </Buttons>
            </Column>
            <Column>
              <Block mb="0" className="framed is-wide">
                {shirt && (
                  <PiecePicture piece={shirt} view="detail" fit="cover" />
                )}
              </Block>
            </Column>
          </Columns>
        </Container>
      </Section>
      <Section>
        <Container>
          <SectionTitle>What we mend</SectionTitle>
          <Columns isMobile isMultiline gap="4">
            {MENDS.map(({ title, text, time, piece: id, color }) => {
              const piece = findPiece(id);
              return (
                <Column key={title} sizeMobile="half" sizeTablet="one-quarter">
                  <Box fullHeight p="0" className="framed">
                    {piece && <PiecePicture piece={piece} color={color} />}
                    <Block p="4" mb="0">
                      <Strong display="block">{title}</Strong>
                      <Paragraph mb="3">{text}</Paragraph>
                      <Span textSize="7" textColor="grey">
                        <Icon name="clock" variant="regular" size="small" />{' '}
                        {time}
                      </Span>
                    </Block>
                  </Box>
                </Column>
              );
            })}
          </Columns>
        </Container>
      </Section>
      <Section>
        <Container>
          <Faq
            questions={REPAIR_ANSWERS}
            head={
              <>
                <DisplayTitle as="h2" textSize="2" mb="3">
                  What we can’t
                </DisplayTitle>
                <Paragraph>
                  Shrunk wool, bleach, and soles worn right through. We say so
                  before you mail it, and offer 20% off the piece that replaces
                  it.
                </Paragraph>
              </>
            }
          />
        </Container>
      </Section>
    </>
  );
}

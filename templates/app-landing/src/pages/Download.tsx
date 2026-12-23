import {
  Block,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Section,
  Span,
  Strong,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { downloadAddress } from '../address';
import { QrCard, SendLink } from '../blocks/app-download';
import { RatingLine } from '../blocks/reviews';
import { Mark } from '../composites/Brand';
import { RainArt } from '../composites/RainArt';
import { Stores } from '../composites/Stores';
import { APP, NEEDS, RATINGS } from '../content';

/** Pretends to send the email: a real site asks its own server to. */
const sendLink = async () => {
  await new Promise(done => setTimeout(done, 600));
};

export function Download() {
  return (
    <Section>
      <Container>
        <Columns isDesktop gapDesktop="8">
          <Column sizeDesktop="5">
            <RainArt className="rain-download-page" />
          </Column>
          <Column alignSelf="center">
            <Mark size="large" />
            <Title as="h1" textSize="2" textWeight="bold" mt="4">
              Get {APP.name}
            </Title>
            <SubTitle as="p" textSize="5" mt="3" mb="4">
              Plant care that knows the weather. Free for your first ten plants.
            </SubTitle>
            <Block>
              <RatingLine
                value={APP.rating}
                count={RATINGS.reduce((sum, count) => sum + count, 0)}
              />
            </Block>
            <Stores />
            <Columns mt="5" gap="3">
              <Column isNarrow visibilityMobile="hidden">
                <QrCard
                  isStacked
                  size={128}
                  value={downloadAddress()}
                  text="Scan with your phone’s camera."
                />
              </Column>
              <Column>
                <SendLink
                  onSend={sendLink}
                  text="One email with both store links. Nothing else, ever."
                />
              </Column>
            </Columns>
            <Block mt="5" pt="4" className="rain-needs">
              <Columns isMobile isMultiline gap="3">
                {NEEDS.map(({ icon, label, value }) => (
                  <Column key={label} sizeMobile="half">
                    <Flex alignItems="center" gap="0.5">
                      <Icon name={icon} size="small" textColor="grey" />
                      <Span textColor="grey">{label}</Span>
                    </Flex>
                    <Strong>{value}</Strong>
                  </Column>
                ))}
              </Columns>
            </Block>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

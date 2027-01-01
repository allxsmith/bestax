import { Link, useHref } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Card,
  Column,
  Columns,
  Container,
  CopyButton,
  Flex,
  Icon,
  Message,
  Paragraph,
  Section,
  Strong,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { formatDay } from '../blocks/booking-form';
import {
  formatCents,
  GiftReceipt,
  type Donation,
} from '../blocks/donation-form';
import { Band } from '../blocks/marketing-kit';
import { IconRow } from '../composites/IconRow';
import { softly } from '../composites/Tones';
import { DAYS, GIFT_WORK, ORG, TOWARD } from '../content';
import { dateOf } from '../days';
import { exampleGift, giftGiven } from '../giving';

/** What becomes of this gift, by how often it's given and what it's toward. */
const nextFor = ({ often, toward, newsletter }: Donation) => [
  [
    'envelope',
    'Now',
    often === 'month'
      ? 'Your receipt, and a link to change or stop your monthly gift'
      : 'Your receipt, with everything you need for your tax return',
  ],
  ['seedling', 'This season', GIFT_WORK[toward] ?? GIFT_WORK[TOWARD[0]]],
  [
    'map-location-dot',
    newsletter ? 'In the Root Letter' : 'On our impact page',
    'What gifts like yours planted and restored',
  ],
];

/** A gift was given: its receipt, what happens to it, and a way to come and plant. */
export function Thanks() {
  const givingAddress = new URL(useHref('/donate'), window.location.href).href;
  const gift = giftGiven();
  const donation = gift ?? exampleGift();
  const { firstName, email, total, often, tribute } = donation;
  const [day] = DAYS;
  return (
    <>
      <Section
        className="grove-band"
        bgColor="success"
        backgroundColorShade="soft"
      >
        <Container textAlign="centered">
          <Icon
            name="heart"
            size="large"
            textSize="4"
            radius="rounded"
            bgColor="success"
            textColor="success"
            colorShade="invert"
          />
          <Title
            as="h1"
            textSize="1"
            textSizeMobile="2"
            textWeight="bold"
            mt="4"
          >
            Thank you, {firstName}.
          </Title>
          <Columns isCentered>
            <Column sizeDesktop="8">
              <SubTitle as="p" textSize="5" mt="3" className="grove-break">
                Your {formatCents(total, true)}{' '}
                {often === 'month' ? 'monthly gift starts today' : 'gift is in'}
                . Your receipt is on its way to <Strong>{email}</Strong>
                {tribute
                  ? `, and ${tribute.name}’s card to ${tribute.email}`
                  : ''}
                .
              </SubTitle>
            </Column>
          </Columns>
        </Container>
      </Section>
      <Band>
        <Columns isCentered>
          <Column sizeDesktop="10">
            <Message color="info" mb="5">
              {gift
                ? 'A demo: no payment was taken, and no email was sent.'
                : 'An example. Give, and this page shows your own gift. No payment is ever taken.'}
            </Message>
            <Columns>
              <Column sizeTablet="half">
                <GiftReceipt
                  donation={donation}
                  organization={ORG.name}
                  taxId={`EIN ${ORG.ein}`}
                />
              </Column>
              <Column sizeTablet="half">
                <Card fullHeight>
                  <Card.Content>
                    <Title as="h2" textSize="5" textWeight="semibold" mb="4">
                      What happens next
                    </Title>
                    <Flex flexDirection="column" gap="2">
                      {nextFor(donation).map(([icon, title, text]) => (
                        <IconRow
                          key={title}
                          icon={icon}
                          title={title}
                          text={text}
                        />
                      ))}
                    </Flex>
                  </Card.Content>
                </Card>
              </Column>
            </Columns>
            <Box shadow="shadowless" {...softly('primary')}>
              <Columns isVCentered>
                <Column>
                  <Title
                    as="h2"
                    textSize="5"
                    textWeight="semibold"
                    textColor="inherit"
                    mb="1"
                  >
                    Come and lend a hand
                  </Title>
                  <Paragraph>
                    The next Creek Day is {formatDay(dateOf(day))}, at Mill
                    Bend. Gloves and lunch are on us.
                  </Paragraph>
                </Column>
                <Column isNarrow>
                  <Buttons>
                    <CopyButton
                      value={givingAddress}
                      showLabel
                      labels={{ copy: 'Copy a link to share' }}
                    />
                    <Button as={Link} to="/volunteer" color="primary">
                      <Icon name="calendar" />
                      <span>See volunteer days</span>
                    </Button>
                  </Buttons>
                </Column>
              </Columns>
            </Box>
          </Column>
        </Columns>
      </Band>
    </>
  );
}

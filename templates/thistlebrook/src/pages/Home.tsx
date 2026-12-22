import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Divider,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Container,
  Section,
  Span,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { FeatureGrid } from '../blocks/feature-grid';
import { dollars } from '../blocks/fintech-kit';
import { SplitHero } from '../blocks/hero';
import { Band, SectionHead, SoftTag } from '../blocks/marketing-kit';
import { StatsBand } from '../blocks/stats-band';
import { ShineCard } from '../scenes/shine-card';
import { CardFace } from '../composites/CardFace';
import { LINEUP } from '../data/seed';

const CONTROLS = [
  {
    icon: 'snowflake',
    title: 'Freeze and unfreeze',
    text: 'Misplaced your card? Freeze it, look under the sofa, unfreeze it. Recurring bills still go through.',
  },
  {
    icon: 'sliders',
    title: 'Spending limits',
    text: 'Set a monthly limit, a cap per purchase, and turn off what you never use, like cash at ATMs.',
  },
  {
    icon: 'eye',
    title: 'A virtual card, behind a passkey',
    text: "Your full number shows only after you confirm it's you, and hides itself again a minute later.",
  },
  {
    icon: 'plane',
    title: 'Travel notices',
    text: "Say where and when you're going so charges abroad sail through.",
  },
  {
    icon: 'rotate',
    title: 'Replace a card',
    text: 'Lost, stolen or bent: a new number now and a new card in the post.',
  },
  {
    icon: 'calendar-check',
    title: 'Autopay',
    text: 'Pay the statement balance, the minimum or a fixed amount, on the day you pick.',
  },
];

export function Home() {
  return (
    <>
      <SplitHero
        eyebrow={
          <SoftTag icon="wand-magic-sparkles" isRounded>
            New: the Everyday card
          </SoftTag>
        }
        title="A bank that shows you everything, and your card number only to you."
        text="Checking with no monthly fee, savings that earn every day, and a card you can freeze, limit and replace from your phone."
        actions={
          <Buttons>
            <Button as={Link} to="/apply" color="primary" size="medium">
              <Span>Apply for a card</Span>
              <Icon name="arrow-right" />
            </Button>
            <Button as={Link} to="/card" size="medium">
              See the card
            </Button>
          </Buttons>
        }
        footnote={
          <Flex gap="4" flexWrap="wrap">
            <IconText iconProps={{ name: 'snowflake', textColor: 'primary' }}>
              Freeze a card in a tap
            </IconText>
            <IconText iconProps={{ name: 'fingerprint', textColor: 'primary' }}>
              Sign in with a passkey
            </IconText>
            <IconText iconProps={{ name: 'bell', textColor: 'primary' }}>
              An alert for every charge
            </IconText>
          </Flex>
        }
        art={
          // The scene keeps its own night sky in both color modes, so its
          // panel is dark in both.
          <Box bgColor="black-bis" p="0" mb="0" overflow="hidden">
            <ShineCard />
          </Box>
        }
      />

      <StatsBand
        label="Thistlebrook in numbers"
        figures={[
          {
            icon: 'percent',
            value: '3.80%',
            label: 'APY on savings, a demo rate',
          },
          { icon: 'ban', value: '$0', label: 'Monthly fees on checking' },
          {
            icon: 'coins',
            value: '2%',
            label: 'Back on everything, with Everyday',
          },
          { icon: 'snowflake', value: '1 tap', label: 'To freeze a card' },
        ]}
      />

      <Band id="cards" aria-labelledby="cards-title">
        <SectionHead
          id="cards-title"
          eyebrow="Credit cards"
          title="Three cards, one app to run them"
          text="Every card comes with the same controls, a virtual number you can use today, and rewards you can move into savings."
        />
        <Columns>
          {LINEUP.map(card => (
            <Column key={card.id} sizeTablet="one-third">
              <Box
                p="5"
                mb="0"
                style={{ height: '100%' }}
                display="flex"
                flexDirection="column"
              >
                <Block>
                  <CardFace design={card.design} product={card.name} still />
                </Block>
                <Flex alignItems="center" gap="2" flexWrap="wrap" mb="2">
                  <Title as="h3" textSize="5" mb="0">
                    {card.name}
                  </Title>
                  {card.popular && (
                    <Tag color="primary" isRounded>
                      Most chosen
                    </Tag>
                  )}
                </Flex>
                <Paragraph mb="3">{card.pitch}</Paragraph>
                <Block flexGrow="1">
                  {card.points.map(point => (
                    <Flex key={point} gap="2" mb="1">
                      <Icon name="check" size="small" textColor="success" />
                      <Span textSize="7">{point}</Span>
                    </Flex>
                  ))}
                </Block>
                <Divider my="3" />
                <Flex
                  alignItems="center"
                  justifyContent="space-between"
                  gap="2"
                  flexWrap="wrap"
                >
                  <Span textSize="7" textColor="grey">
                    Annual fee <Strong>{dollars(card.fee)} a year</Strong>
                  </Span>
                  <Button
                    as={Link}
                    to={card.id === 'everyday' ? '/card' : '/card#compare'}
                    size="small"
                    color={card.popular ? 'primary' : undefined}
                    aria-label={`See the ${card.name}`}
                  >
                    See the card
                  </Button>
                </Flex>
              </Box>
            </Column>
          ))}
        </Columns>
        <Buttons isCentered mt="5">
          <Button as={Link} to="/card#compare" color="ghost">
            <Span>Compare every card side by side</Span>
            <Icon name="arrow-right" />
          </Button>
        </Buttons>
      </Band>

      <Band id="controls" tone="muted" aria-labelledby="controls-title">
        <SectionHead
          id="controls-title"
          align="left"
          eyebrow="Card controls"
          title="Your card, on your terms"
          text="Everything you'd call a bank to do, done in the app in a few seconds."
        />
        <FeatureGrid features={CONTROLS} />
      </Band>

      <Section>
        <Container>
          {' '}
          <CallToAction
            title="Apply in about five minutes"
            text="Bring a name, an address and a made-up income. The demo does the rest."
            actions={
              <Buttons>
                <Button as={Link} to="/apply" color="white" size="medium">
                  Apply for a card
                </Button>
                <Button
                  as={Link}
                  to="/sign-in"
                  color="white"
                  isOutlined
                  size="medium"
                >
                  Sign in
                </Button>
              </Buttons>
            }
          />
        </Container>
      </Section>
    </>
  );
}

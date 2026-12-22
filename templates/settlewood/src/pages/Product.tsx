import { useState } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Card,
  Column,
  Columns,
  DescriptionList,
  Flex,
  Icon,
  Notification,
  Numberinput,
  Paragraph,
  Progress,
  RingProgress,
  SegmentedControl,
  Span,
  Strong,
  Tabs,
  Title,
  useScrollSpy,
} from '@allxsmith/bestax-bulma';
import { Faq, AskUs } from '../blocks/faq';
import { Band, IconTile, SectionHead, SoftTag } from '../blocks/marketing-kit';
import { MediaGallery } from '../blocks/media-gallery';
import { RatingLine, ReviewItem, ReviewSummary } from '../blocks/reviews';
import { formatMoney } from '../blocks/store-kit';
import { OptionCards, SwatchPicker } from '../blocks/variant-picker';
import { ArrivalCheck } from '../composites/ArrivalCheck';
import {
  ExtraPicture,
  SofaPicture,
  pictureWords,
  type View,
} from '../composites/Pictures';
import { useColorMode } from '../blocks/color-scheme';
import { useShop } from '../composites/shop';
import {
  BUYING_QUESTIONS,
  EXTRAS,
  FABRICS,
  LEGS,
  LEG_SHAPE,
  PRODUCT_QUESTIONS,
  RATING,
  REVIEWS,
  REVIEW_COUNT,
  SHARED,
  SIZES,
  STORE,
  WEAVES,
  type Legs,
  type Size,
  type Weave,
} from '../data';
import {
  fabricName,
  fabricOf,
  legsOf,
  partsOf,
  priceOf,
  sizeOf,
  weaveOf,
} from '../sofa';
import { addExtra, addSofa } from '../store';

const VIEWS: View[] = ['front', 'room', 'side', 'detail', 'fabric'];

const PROMISES = [
  { icon: 'moon', text: '100 nights to decide' },
  { icon: 'shield-halved', text: '10-year frame warranty' },
  { icon: 'rotate-left', text: 'Free return pickup' },
];

/** The options: size, fabric, legs, how many, and when it could arrive. */
function Build() {
  const { config, setConfig, openCart } = useShop();
  const [quantity, setQuantity] = useState(1);
  const price = priceOf(config);
  const weave = weaveOf(config.fabric);
  return (
    <>
      <Flex gap="2" flexWrap="wrap" mb="3">
        <SoftTag icon="hammer" isRounded>
          Made to order
        </SoftTag>
        <SoftTag icon="tree" color="success" isRounded>
          Solid oak frame
        </SoftTag>
      </Flex>
      <Title as="h1" textSize="2" mb="2">
        The Settlewood Sofa
      </Title>
      <RatingLine value={RATING.average} count={REVIEW_COUNT} href="#reviews" />
      <Paragraph mt="3">
        A deep, low sofa on a solid oak frame, with feather-wrapped cushions and
        covers that zip off to wash.
      </Paragraph>
      <Flex alignItems="baseline" flexWrap="wrap" gap="3" mt="4" mb="5">
        <Span textSize="2" textWeight="bold" data-testid="price">
          {formatMoney(price)}
        </Span>
        <Span textSize="7" textColor="success" colorShade="on-scheme">
          Free white-glove delivery
        </Span>
      </Flex>

      <Block mb="5">
        <OptionCards
          label="Size"
          columns={2}
          value={config.size}
          onChange={size => setConfig({ ...config, size: size as Size })}
          options={SIZES.map(size => ({
            value: size.id,
            label: size.label,
            price: size.price,
            description:
              size.id === 'corner'
                ? `${size.width} by ${size.depth} cm`
                : `${size.width} cm wide`,
          }))}
        />
      </Block>

      <Block mb="5">
        <Paragraph textSize="7" mb="3" aria-live="polite">
          <Strong>Fabric:</Strong> {fabricName(config.fabric)}
        </Paragraph>
        {WEAVES.map(each => (
          <Flex key={each.id} alignItems="center" gap="3" mb="3">
            <Span textSize="7" className="weave-name">
              {each.label}
              {each.extra > 0 && ` +${formatMoney(each.extra)}`}
            </Span>
            <SwatchPicker
              label={each.label}
              hideLabel
              size="large"
              name={`fabric-${each.id}`}
              value={config.fabric}
              onChange={fabric => setConfig({ ...config, fabric })}
              options={FABRICS.filter(fabric => fabric.weave === each.id).map(
                fabric => ({
                  value: fabric.id,
                  label: fabric.name,
                  color: fabric.color,
                })
              )}
            />
          </Flex>
        ))}
        <Paragraph textSize="7" textColor="grey" mb="2">
          {fabricOf(config.fabric).looks}. {weave.short}
        </Paragraph>
        <Link to="/swatches">
          <Icon name="swatchbook" size="small" /> Not sure? Order six free
          swatches
        </Link>
      </Block>

      <Block mb="5">
        <OptionCards
          label="Legs"
          compact
          showPicked
          columns={3}
          value={config.legs}
          onChange={legs => setConfig({ ...config, legs: legs as Legs })}
          options={LEGS.map(legs => ({
            value: legs.id,
            label: legs.label,
            color: legs.color,
            extra: legs.extra || undefined,
          }))}
        />
      </Block>

      <Flex gap="3" flexWrap="wrap" mb="4">
        <Numberinput
          aria-label="How many"
          compact
          editable={false}
          min={1}
          max={6}
          value={quantity}
          onChange={setQuantity}
        />
        <Button
          color="primary"
          size="medium"
          flexGrow="1"
          onClick={() => {
            addSofa(config, quantity);
            openCart();
          }}
        >
          <Icon name="cart-shopping" />
          <span>Add to cart · {formatMoney(price * quantity)}</span>
        </Button>
      </Flex>
      <ArrivalCheck />
      <Columns isMobile gap="2" mt="3">
        {PROMISES.map(({ icon, text }) => (
          <Column key={text}>
            <Box
              shadow="shadowless"
              bgColor="scheme-main-ter"
              p="3"
              fullHeight
              textAlign="centered"
              textSize="7"
            >
              <Icon name={icon} textColor="primary" colorShade="on-scheme" />
              <Paragraph>{text}</Paragraph>
            </Box>
          </Column>
        ))}
      </Columns>
    </>
  );
}

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'dimensions', label: 'Dimensions' },
  { id: 'materials', label: 'Materials' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'questions', label: 'Questions' },
];
const SECTION_IDS = SECTIONS.map(section => section.id);

/** Links to the page's sections, marking the one being read. */
function SectionLinks() {
  const current = useScrollSpy({ ids: SECTION_IDS });
  return (
    <nav aria-label="On this page" className="section-links">
      <Tabs mb="0">
        <Tabs.List>
          {SECTIONS.map(({ id, label }) => (
            <Tabs.Item key={id} active={id === current}>
              <a
                href={`#${id}`}
                aria-current={id === current ? 'true' : undefined}
              >
                {label}
              </a>
            </Tabs.Item>
          ))}
        </Tabs.List>
      </Tabs>
    </nav>
  );
}

const MADE = [
  {
    icon: 'tree',
    title: 'Kiln-dried oak frame',
    text: 'Jointed and glued, never stapled, and covered for ten years.',
  },
  {
    icon: 'feather',
    title: 'Feather-wrapped seat',
    text: 'High-resilience foam in a feather jacket: soft on top, holds its shape.',
  },
  {
    icon: 'soap',
    title: 'Covers come off',
    text: 'Every cover unzips. The care for each fabric is further down.',
  },
];

const SEAT = [
  [SHARED.seatDepth, 'seat depth'],
  [SHARED.seatHeight, 'seat height'],
  [SHARED.legHeight, 'under the frame'],
] as const;

function Overview() {
  const { config } = useShop();
  return (
    <Band id="overview" aria-labelledby="overview-title">
      <Columns>
        {MADE.map(({ icon, title, text }) => (
          <Column key={title}>
            <Card fullHeight>
              <Card.Content>
                <IconTile name={icon} />
                <Title as="h3" textSize="5" mt="4" mb="2">
                  {title}
                </Title>
                <Paragraph>{text}</Paragraph>
              </Card.Content>
            </Card>
          </Column>
        ))}
      </Columns>
      <Columns isVCentered gap="6" mt="5">
        <Column sizeTablet="7">
          <Block className="picture">
            <SofaPicture config={config} view="room" />
          </Block>
        </Column>
        <Column>
          <Title as="h2" id="overview-title" textSize="3" mb="3">
            Deep enough to nap on
          </Title>
          <Paragraph mb="4">
            A {SHARED.seatDepth} cm seat lets you sit back with your feet down,
            or tuck them up. The back cushions are loose, so you can plump them
            the way you like.
          </Paragraph>
          <Paragraph>
            <Strong>The legs.</Strong> {LEG_SHAPE} Yours are{' '}
            {legsOf(config).label.toLowerCase()}.
          </Paragraph>
          <Columns isMobile gap="3" mt="4">
            {SEAT.map(([value, label]) => (
              <Column key={label}>
                <Box p="3" fullHeight textAlign="centered">
                  <Span display="block" textSize="5" textWeight="bold">
                    {value} cm
                  </Span>
                  <Span textSize="7">{label}</Span>
                </Box>
              </Column>
            ))}
          </Columns>
        </Column>
      </Columns>
    </Band>
  );
}

const inches = (cm: number) => `${Math.round((cm / 2.54) * 2) / 2} in`;
const pounds = (kg: number) => `${Math.round(kg * 2.205)} lb`;

function Dimensions() {
  const { config } = useShop();
  const [unit, setUnit] = useState('cm');
  const size = sizeOf(config);
  const long = (cm: number) => (unit === 'cm' ? `${cm} cm` : inches(cm));
  const rows: [string, string][] = [
    ['Width', long(size.width)],
    [
      size.id === 'corner' ? 'Depth, with the chaise' : 'Depth',
      long(size.depth),
    ],
    ['Height', long(SHARED.height)],
    ['Seat width', long(size.seatWidth)],
    ['Seat depth', long(SHARED.seatDepth)],
    ['Seat height', long(SHARED.seatHeight)],
    ['Arm height', long(SHARED.armHeight)],
    ['Legs', `${size.legs}, each ${long(SHARED.legHeight)} tall`],
    ['Weight', unit === 'cm' ? `${size.weight} kg` : pounds(size.weight)],
  ];
  return (
    <Band id="dimensions" tone="muted" aria-labelledby="dimensions-title">
      <Flex
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap="3"
        mb="5"
      >
        <Title as="h2" id="dimensions-title" textSize="3" mb="0">
          Dimensions: the {size.label.toLowerCase()}
        </Title>
        <SegmentedControl
          aria-label="Units"
          size="small"
          color="primary"
          value={unit}
          onChange={setUnit}
        >
          <SegmentedControl.Segment value="cm">cm</SegmentedControl.Segment>
          <SegmentedControl.Segment value="in">in</SegmentedControl.Segment>
        </SegmentedControl>
      </Flex>
      <Columns gap="5">
        <Column sizeTablet="7">
          <Block className="picture">
            <SofaPicture config={config} view="dimensions" />
          </Block>
        </Column>
        <Column>
          <Box>
            <DescriptionList hasDividers orientation="horizontal">
              {rows.map(([label, value]) => (
                <DescriptionList.Item key={label} label={label} value={value} />
              ))}
            </DescriptionList>
          </Box>
          <Notification color="info" isLight>
            <Strong>Will it fit?</Strong> It passes doorways{' '}
            {long(SHARED.doorway)} wide and up. The legs unscrew, and the corner
            size comes apart in two.
          </Notification>
        </Column>
      </Columns>
    </Band>
  );
}

function Materials() {
  const { config } = useShop();
  const [picked, setPicked] = useState<Weave>();
  const id = picked ?? weaveOf(config.fabric).id;
  const weave = WEAVES.find(each => each.id === id) ?? WEAVES[0];
  const colors = FABRICS.filter(fabric => fabric.weave === id);
  const shown = colors.find(fabric => fabric.id === config.fabric) ?? colors[0];
  return (
    <Band id="materials" aria-labelledby="materials-title">
      <Title as="h2" id="materials-title" textSize="3" mb="4">
        Fabrics and care
      </Title>
      <SegmentedControl
        aria-label="Fabric"
        color="primary"
        value={id}
        onChange={value => setPicked(value as Weave)}
        mb="5"
      >
        {WEAVES.map(each => (
          <SegmentedControl.Segment key={each.id} value={each.id}>
            {each.label}
          </SegmentedControl.Segment>
        ))}
      </SegmentedControl>
      <Columns gap="6">
        <Column sizeTablet="5">
          <Block className="picture">
            <SofaPicture
              config={{ ...config, fabric: shown.id }}
              view="fabric"
            />
          </Block>
          <Paragraph textSize="7" textColor="grey">
            The drawing shows the color, not the weave.
          </Paragraph>
        </Column>
        <Column>
          <Paragraph textSize="5" mb="5">
            {weave.feel}
          </Paragraph>
          <DescriptionList>
            <DescriptionList.Item label="Made of" value={weave.madeOf} />
            <DescriptionList.Item label="Wear test" value={weave.wear} />
            <DescriptionList.Item label="Care" value={weave.care} />
            <DescriptionList.Item
              label="Colors"
              value={colors
                .map(({ name, looks }) => `${name}: ${looks.toLowerCase()}`)
                .join('. ')}
            />
          </DescriptionList>
          <Button as={Link} to="/swatches" mt="5">
            <Icon name="swatchbook" />
            <span>Order free swatches</span>
          </Button>
        </Column>
      </Columns>
    </Band>
  );
}

function ReviewsBand() {
  return (
    <Band id="reviews" tone="muted" aria-labelledby="reviews-title">
      <Title as="h2" id="reviews-title" textSize="3" mb="5">
        Reviews
      </Title>
      <Columns gap="6">
        <Column sizeTablet="4">
          <ReviewSummary
            average={RATING.average}
            count={REVIEW_COUNT}
            spread={RATING.spread}
          >
            <Box mt="5">
              <Flex alignItems="center" gap="4">
                <RingProgress
                  isMeter
                  value={RATING.again}
                  color="success"
                  label="Would buy it again"
                >
                  {RATING.again}%
                </RingProgress>
                <Paragraph textSize="7">
                  of reviewers would buy it again
                </Paragraph>
              </Flex>
            </Box>
            {RATING.scores.map(({ label, value }) => (
              <Block key={label} mb="3">
                <Flex justifyContent="space-between" textSize="7" mb="1">
                  <span>{label}</span>
                  <Strong>{value} out of 5</Strong>
                </Flex>
                <Progress
                  size="small"
                  color="primary"
                  value={value}
                  max={5}
                  aria-label={label}
                />
              </Block>
            ))}
          </ReviewSummary>
        </Column>
        <Column>
          <Box>
            {REVIEWS.slice(0, 3).map(review => (
              <ReviewItem
                key={review.id}
                review={review}
                brand={STORE.name}
                headingAs="h3"
              />
            ))}
          </Box>
          <Buttons>
            <Button as={Link} to="/reviews" color="primary">
              <span>Read the reviews</span>
              <Icon name="arrow-right" />
            </Button>
            <Button as={Link} to="/reviews?write">
              <Icon name="pen" />
              <span>Write a review</span>
            </Button>
          </Buttons>
        </Column>
      </Columns>
    </Band>
  );
}

function Questions() {
  return (
    <Band id="questions" aria-labelledby="questions-title">
      <Flex
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap="3"
        mb="5"
      >
        <Title as="h2" id="questions-title" textSize="3" mb="0">
          Questions
        </Title>
        <Button as="a" href={`mailto:${STORE.email}`}>
          <Icon name="circle-question" />
          <span>Ask a question</span>
        </Button>
      </Flex>
      <Columns>
        {PRODUCT_QUESTIONS.map(({ question, answer }) => (
          <Column key={question}>
            <Card fullHeight>
              <Card.Content>
                <Title as="h3" textSize="6" mb="3">
                  {question}
                </Title>
                <Paragraph mb="3">{answer}</Paragraph>
                <Paragraph textSize="7" textColor="grey">
                  Answered by the {STORE.name} team
                </Paragraph>
              </Card.Content>
            </Card>
          </Column>
        ))}
      </Columns>
    </Band>
  );
}

function Pairs() {
  const { config, openCart } = useShop();
  return (
    <Band id="pairs" tone="muted" aria-labelledby="pairs-title">
      <Title as="h2" id="pairs-title" textSize="3" mb="5">
        Pairs well with
      </Title>
      <Columns isMobile isMultiline>
        {EXTRAS.map(extra => (
          <Column key={extra.id} sizeMobile="half" sizeTablet="one-quarter">
            <Block className="picture" mb="3">
              <ExtraPicture extra={extra} config={config} />
            </Block>
            <Title as="h3" textSize="6" mb="1">
              {extra.name}
            </Title>
            <Paragraph textSize="7" textColor="grey">
              {extra.note}
            </Paragraph>
            <Paragraph textWeight="semibold" mb="2">
              {formatMoney(extra.price)}
            </Paragraph>
            <Button
              size="small"
              aria-label={`Add ${extra.name}`}
              onClick={() => {
                addExtra(extra, config);
                openCart();
              }}
            >
              <Icon name="plus" size="small" />
              <span>Add</span>
            </Button>
          </Column>
        ))}
      </Columns>
    </Band>
  );
}

/** The sofa, in the size, fabric and legs a visitor picks. */
export function Product() {
  const { config } = useShop();
  const { scheme } = useColorMode();
  return (
    <>
      <Band>
        <Columns gap="6">
          <Column sizeTablet="7">
            <Block className="gallery">
              <MediaGallery
                count
                ariaLabel="Pictures of the sofa"
                items={VIEWS.map(view => ({
                  alt: pictureWords(config, view),
                  picture: (
                    <SofaPicture config={config} view={view} scheme={scheme} />
                  ),
                }))}
              />
              <Paragraph textSize="7" textColor="grey" mt="3">
                Shown: {partsOf(config).join(' · ')}. Drawings, not photos: they
                show the color and the size, and the words below give the weave,
                the legs and the measurements.
              </Paragraph>
            </Block>
          </Column>
          <Column>
            <Build />
          </Column>
        </Columns>
      </Band>
      <SectionLinks />
      <Overview />
      <Dimensions />
      <Materials />
      <ReviewsBand />
      <Questions />
      <Pairs />
      <Band>
        <Faq
          questions={BUYING_QUESTIONS}
          head={
            <SectionHead
              align="left"
              title="Before you buy"
              text="What people ask us most about delivery and the trial."
            />
          }
          aside={
            <AskUs icon="envelope" title="Talk to a person">
              {STORE.email}, {STORE.hours.toLowerCase()}.
            </AskUs>
          }
        />
      </Band>
    </>
  );
}

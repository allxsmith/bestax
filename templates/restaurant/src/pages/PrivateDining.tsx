import { Fragment, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Card,
  Column,
  Columns,
  CopyButton,
  Divider,
  Flex,
  Icon,
  Paragraph,
  Span,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { FeatureGrid } from '../blocks/feature-grid';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { PricingPlans } from '../blocks/pricing';
import { EmberBand } from '../composites/EmberBand';
import { InquiryForm, InquirySent, type Inquiry } from '../composites/Inquiry';
import { PageIntro } from '../composites/PageIntro';
import { PLACE, SET_MENUS, SPACES } from '../content';

const goTo = (id: string) =>
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

function Rooms() {
  return (
    <Band aria-labelledby="rooms">
      <SectionHead
        id="rooms"
        icon="door-open"
        eyebrow="The rooms"
        title="Pick your room"
        text="Each one comes with its own server, and the fire within sight."
      />
      <FeatureGrid
        features={SPACES.map(space => ({
          icon: space.icon,
          title: space.title,
          text: (
            <>
              {space.text}
              <Span display="flex" flexWrap="wrap" gap="2" mt="3">
                <Tag isRounded>
                  <Icon name="chair" size="small" />
                  <span>{`Up to ${space.seats} seated`}</span>
                </Tag>
                <Tag isRounded>
                  <Icon name="person" size="small" />
                  <span>
                    {space.standing
                      ? `${space.standing} standing`
                      : 'Seated only'}
                  </span>
                </Tag>
              </Span>
            </>
          ),
          footer: (
            <>
              <Span textColor="grey">Minimum spend</Span>
              <Title as="p" textSize="4" textWeight="semibold" mb="0">
                From {space.from}
              </Title>
            </>
          ),
        }))}
      />
    </Band>
  );
}

/**
 * Text that may break after an @ and before a dot, where an address breaks
 * by convention, so a long one wraps rather than widening its row.
 */
const breakable = (text: string) =>
  text.split(/(?<=@)|(?=\.)/).map((part, i) => (
    <Fragment key={part + i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ));

/** Who plans the event, and how to reach him. */
function Host() {
  return (
    <Card>
      <Card.Content>
        <Flex alignItems="center" gap="3">
          <Avatar name="Theo Lindqvist" size="64x64" color="primary" />
          <div>
            <Strong display="block">Theo Lindqvist</Strong>
            <Span textColor="grey">Plans every private dinner</Span>
          </div>
        </Flex>
        <Divider my="4" />
        {[
          ['phone', PLACE.phone, 'Copy the phone number'],
          ['envelope', PLACE.events, 'Copy the email address'],
        ].map(([icon, text, label]) => (
          <Flex
            key={text}
            justifyContent="space-between"
            alignItems="center"
            gap="2"
            mb="2"
          >
            {/* The text beside its icon, an address breaking where the
                row is narrow, so each copy button keeps its right edge. */}
            <Flex alignItems="center" gap="0.5">
              <Icon name={icon} textColor="grey" />
              <span>{breakable(text)}</span>
            </Flex>
            <CopyButton
              value={text}
              aria-label={label}
              showLabel={false}
              size="small"
            />
          </Flex>
        ))}
      </Card.Content>
    </Card>
  );
}

export function PrivateDining() {
  const [menu, setMenu] = useState(
    SET_MENUS.find(plan => plan.popular)?.name ?? SET_MENUS[0].name
  );
  const [sent, setSent] = useState<Inquiry | null>(null);
  return (
    <>
      <EmberBand>
        <PageIntro
          icon="champagne-glasses"
          crumb="Private dining"
          title="Private dining and events"
          text="Birthdays, rehearsal dinners and team nights, from a table of seven to the whole restaurant."
          actions={
            <>
              <Button color="primary" onClick={() => goTo('inquiry')}>
                <Icon name="paper-plane" />
                <span>Send an inquiry</span>
              </Button>
              <Button
                color="white"
                isOutlined
                onClick={() => goTo('set-menus')}
              >
                <Icon name="utensils" />
                <span>See the set menus</span>
              </Button>
            </>
          }
        />
      </EmberBand>
      <Rooms />
      <Band tone="muted" id="set-menus" aria-labelledby="set-menus-title">
        <SectionHead
          id="set-menus-title"
          icon="utensils"
          eyebrow="Set menus"
          title="Menus for the whole table"
          text="Prices are a guest, before tax and a 20% service charge. Every menu can be made vegetarian or gluten-free."
        />
        <PricingPlans
          plans={SET_MENUS}
          unit="a guest"
          billing={false}
          popularLabel="Most booked"
          action={plan => (
            <Button
              color={plan.popular ? 'white' : 'primary'}
              isOutlined={!plan.popular}
              isFullwidth
              onClick={() => {
                setMenu(plan.name);
                setSent(null);
                goTo('inquiry');
              }}
            >
              <Icon name="paper-plane" />
              <span>Ask about this menu</span>
            </Button>
          )}
        />
      </Band>
      <Band id="inquiry">
        <Columns isDesktop gap="5">
          <Column sizeDesktop="8">
            {sent ? (
              <InquirySent inquiry={sent} />
            ) : (
              <InquiryForm menu={menu} onMenu={setMenu} onSent={setSent} />
            )}
          </Column>
          <Column>
            <Host />
            <Box
              shadow="shadowless"
              bgColor="primary"
              backgroundColorShade="soft"
            >
              <Span
                role="img"
                aria-label="Rated 5 out of 5"
                textColor="warning"
              >
                {[1, 2, 3, 4, 5].map(star => (
                  <Icon key={star} name="star" />
                ))}
              </Span>
              <blockquote>
                <Title
                  as="p"
                  textSize="5"
                  textWeight="normal"
                  textTransform="italic"
                  mt="3"
                >
                  Theo made our rehearsal dinner effortless. The Cellar Room by
                  candlelight was the best night of the whole weekend.
                </Title>
              </blockquote>
              <Strong display="block">Hannah Okoro</Strong>
              <Paragraph>Rehearsal dinner for 22</Paragraph>
            </Box>
          </Column>
        </Columns>
      </Band>
    </>
  );
}

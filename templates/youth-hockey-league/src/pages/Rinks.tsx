import { Link } from 'react-router';
import {
  Block,
  Box,
  Column,
  Columns,
  Container,
  CopyButton,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Section,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { Callout } from '../blocks/auth-kit';
import { IconTile } from '../blocks/marketing-kit';
import { PageHead } from '../composites/PageHead.tsx';
import { day, dayPair } from '../data/dates.ts';
import { CLOSURE, RINKS, rinkOf } from '../data/league.ts';
import { gamesAtRinks } from '../data/season.ts';
import { useGroup } from '../store.ts';

export function Rinks() {
  const group = useGroup();
  const games = gamesAtRinks();
  return (
    <Section>
      <Container>
        <PageHead
          eyebrow="Five rinks, six towns"
          icon="location-dot"
          title="Rinks"
          text="Where we play, how to get there and where to park. Tumblewater has no rink of its own and plays home games on Silverpine's Sheet B."
        />
        <Columns isMultiline>
          {RINKS.map(rink => {
            const closed = rink.id === CLOSURE.rink;
            const count = games.get(rink.id) ?? 0;
            return (
              <Column key={rink.id} sizeDesktop="half">
                {/* A link to a rink, /rinks#silverpine, scrolls to its card. */}
                <Box role="article" id={rink.id} mb="0" fullHeight>
                  <Flex alignItems="flex-start" flexWrap="wrap" gap="4" mb="4">
                    <IconTile name={rink.icon} />
                    <Block mb="0" style={{ flex: '1 1 10rem' }}>
                      <Title as="h2" textSize="4" mb="1">
                        {rink.name}
                      </Title>
                      <Paragraph textSize="7" textColor="grey">
                        {rink.town} · {rink.sheets}
                      </Paragraph>
                    </Block>
                    {closed && (
                      <PaleTag color="danger">
                        <Icon name="ban" size="small" />
                        <span>Closed this weekend</span>
                      </PaleTag>
                    )}
                    {rink.outdoor && (
                      <PaleTag color="warning">
                        <Icon name="cloud-sun" size="small" />
                        <span>Outdoor ice</span>
                      </PaleTag>
                    )}
                  </Flex>
                  {closed && (
                    <Callout icon="ban" tone="danger" mb="4">
                      Closed {dayPair(day(0), day(1))} for {CLOSURE.reason}.
                      Games move to {rinkOf(CLOSURE.movedTo).name},{' '}
                      {CLOSURE.sheet}.
                    </Callout>
                  )}
                  {rink.outdoor && (
                    <Callout icon="cloud-sun" tone="warning" mb="4">
                      Outdoor ice: the weather call is posted here by 7 AM on
                      game days.
                    </Callout>
                  )}
                  <Flex
                    justifyContent="space-between"
                    alignItems="center"
                    gap="3"
                    style={{ background: 'var(--bulma-scheme-main-bis)' }}
                    radius="normal"
                    px="3"
                    py="2"
                    mb="4"
                  >
                    <IconText
                      display="inline-flex"
                      flexWrap="nowrap"
                      textWeight="medium"
                      iconProps={{ name: 'location-dot', textColor: 'grey' }}
                    >
                      {rink.address}
                    </IconText>
                    <CopyButton
                      value={rink.address}
                      size="small"
                      showLabel={false}
                      labels={{
                        copy: `Copy the address of ${rink.name}`,
                        copied: 'Address copied',
                      }}
                    />
                  </Flex>
                  <Tags mb="3">
                    {rink.amenities.map(amenity => (
                      <Tag key={amenity}>{amenity}</Tag>
                    ))}
                  </Tags>
                  <Title as="h3" textSize="6" mb="1">
                    Getting there
                  </Title>
                  <Paragraph mb="4">{rink.directions}</Paragraph>
                  <Title as="h3" textSize="6" mb="1">
                    Parking
                  </Title>
                  <Paragraph mb="4">{rink.parking}</Paragraph>
                  {count ? (
                    <Link to={`/schedule/${group}`}>
                      <IconText
                        display="inline-flex"
                        flexWrap="nowrap"
                        textWeight="medium"
                        iconProps={{ name: 'calendar-days' }}
                      >
                        {count} {count === 1 ? 'game' : 'games'} here this
                        weekend
                      </IconText>
                    </Link>
                  ) : (
                    <IconText
                      display="inline-flex"
                      flexWrap="nowrap"
                      textColor="grey"
                      iconProps={{ name: 'calendar-days' }}
                    >
                      No games here this weekend
                    </IconText>
                  )}
                </Box>
              </Column>
            );
          })}
        </Columns>
      </Container>
    </Section>
  );
}

import {
  Avatar,
  Card,
  Divider,
  Flex,
  Icon,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';

/**
 * The chef's own words in a Card, in the display face's italic, with who
 * said them. The card is roomier from a tablet up (`.chef-quote` in
 * index.css) and keeps Bulma's padding on a phone, where the words and the
 * name need the width.
 */
export function ChefQuote() {
  return (
    <Card className="chef-quote">
      <Card.Content>
        <Icon
          name="quote-left"
          size="large"
          textSize="3"
          textColor="primary"
          colorShade="soft"
        />
        <blockquote>
          <Title
            as="p"
            textSize="4"
            textWeight="normal"
            textTransform="italic"
            mt="3"
            mb="0"
          >
            A fire doesn't let you hurry. Everything we cook waits for the coals
            to be ready, and I think our guests feel that slower pace the moment
            they sit down.
          </Title>
        </blockquote>
        <Divider my="5" />
        <Flex alignItems="center" gap="3">
          <Avatar name="Maren Castillo" size="48x48" color="primary" />
          <div>
            <Strong display="block">Maren Castillo</Strong>
            <Span textColor="grey">Chef and co-owner</Span>
          </div>
        </Flex>
      </Card.Content>
    </Card>
  );
}

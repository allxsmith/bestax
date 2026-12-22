import {
  Block,
  Card,
  Checkbox,
  Flex,
  Icon,
  Paragraph,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { SaveToggle, useSaved } from '../blocks/saved-items';
import { PHOTOS, priceText, statusOf, type Home } from '../data/homes';
import { savedHomes } from '../stores';
import { FrontArt } from './Art';
import { PlainLink } from './PlainLink';
import { SoftTag } from './SoftTag';

/** A home's bedrooms, bathrooms and size, each with its icon. */
export function HomeFacts({ home }: { home: Home }) {
  return (
    <Flex flexWrap="wrap" columnGap="1" rowGap="0">
      {[
        ['bed', `${String(home.beds)} bd`],
        ['bath', `${String(home.baths)} ba`],
        ['ruler-combined', `${home.size.toLocaleString('en-US')} sq ft`],
      ].map(([icon, text]) => (
        <Flex key={icon} alignItems="center" gap="0.5">
          <Icon name={icon} size="small" textColor="grey" />
          <Span>{text}</Span>
        </Flex>
      ))}
    </Flex>
  );
}

/**
 * One home in a list: its picture with what is new about it and a save
 * button, then the price, the facts and the address. With `onCompare` it
 * takes a box that picks it to compare.
 */
export function HomeCard({
  home,
  headingLevel = 'h3',
  comparing,
  onCompare,
}: {
  home: Home;
  headingLevel?: 'h2' | 'h3';
  comparing?: boolean;
  onCompare?: (on: boolean) => void;
}) {
  const saved = useSaved(savedHomes);
  const status = statusOf(home);
  return (
    <Card
      fullHeight
      image={
        <Block relative mb="0">
          <FrontArt home={home} />
          <Block
            overlay
            mb="0"
            p="3"
            display="flex"
            flexDirection="column"
            justifyContent="space-between"
          >
            <Flex justifyContent="space-between" alignItems="flex-start">
              {status ? (
                <SoftTag color={status.tone} icon={status.icon}>
                  {status.label}
                </SoftTag>
              ) : (
                <span />
              )}
              <SaveToggle
                name={home.street}
                saved={saved.has(home.id)}
                onToggle={() => saved.toggle(home.id)}
              />
            </Flex>
            <Flex justifyContent="flex-end">
              <Tag isRounded color="dark">
                <Icon name="camera" size="small" />
                <span>
                  {PHOTOS}
                  <Span visibility="sr-only"> pictures</Span>
                </span>
              </Tag>
            </Flex>
          </Block>
        </Block>
      }
    >
      <Flex justifyContent="space-between" alignItems="baseline" gap="1" mb="1">
        <Title as={headingLevel} textSize="5" mb="0">
          <PlainLink to={`/homes/${home.id}`}>
            {priceText(home)}
            <Span visibility="sr-only">, {home.street}</Span>
          </PlainLink>
        </Title>
        <Span textSize="7" textColor="grey">
          {home.type}
        </Span>
      </Flex>
      <HomeFacts home={home} />
      <Paragraph mt="1">
        {home.street}, <Span textColor="grey">{home.hood}</Span>
      </Paragraph>
      {onCompare && (
        <Checkbox
          mt="3"
          checked={comparing ?? false}
          onChange={event => onCompare(event.target.checked)}
        >
          Compare
          <Span visibility="sr-only"> {home.street}</Span>
        </Checkbox>
      )}
    </Card>
  );
}

import {
  Block,
  Box,
  Cell,
  Grid,
  Icon,
  ListItem,
  Paragraph,
  Tag,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import type { Fee } from '../content';
import { IconLine } from './IconLine';

/** One way of paying. The one most people choose sits on the firm's navy. */
function FeeCard({ fee }: { fee: Fee }) {
  const featured = fee.isFeatured;
  const surface = featured
    ? ({
        bgColor: 'primary',
        backgroundColorShade: '15',
        textColor: 'white',
      } as const)
    : ({ className: 'is-bordered' } as const);
  const strong = featured ? 'white' : undefined;
  const gold = {
    textColor: 'warning',
    colorShade: featured ? undefined : 'bold',
  } as const;
  return (
    <Box hasShadow={false} fullHeight mb="0" p="5" {...surface}>
      {/* From a tablet up, the others keep the tag's room, so the names line up. */}
      {featured ? (
        <Tag color="warning" mb="3">
          Most chosen
        </Tag>
      ) : (
        <Block mb="0" displayMobile="none" aria-hidden="true">
          <Tag visibility="invisible" mb="3">
            Most chosen
          </Tag>
        </Block>
      )}
      <Title as="h3" textSize="5" textColor={strong} mb="2">
        <Icon name={fee.icon} {...gold} mr="1" />
        {fee.name}
      </Title>
      <Paragraph textSize="7">{fee.blurb}</Paragraph>
      <Title as="p" textSize="2" textColor={strong} mt="4" mb="1">
        {fee.price}
      </Title>
      <Paragraph textSize="7" mb="4">
        {fee.unit}
      </Paragraph>
      <UnorderedList textSize="7">
        {fee.features.map(feature => (
          <ListItem key={feature} mb="2">
            <IconLine icon="check" iconSize="small" onDark={featured}>
              {feature}
            </IconLine>
          </ListItem>
        ))}
      </UnorderedList>
    </Box>
  );
}

/** What an area's work costs, as cards side by side where they fit. */
export function Fees({ fees }: { fees: Fee[] }) {
  return (
    <Grid role="list" minCol={7} gap={3}>
      {fees.map(fee => (
        <Cell key={fee.name} role="listitem">
          <FeeCard fee={fee} />
        </Cell>
      ))}
    </Grid>
  );
}

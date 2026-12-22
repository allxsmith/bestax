import {
  Avatar,
  Avatars,
  Block,
  Divider,
  Flex,
  Icon,
  Paragraph,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { REVIEWERS } from '../content';

/**
 * The hero's footnote: what the free plan gives, then a few customers'
 * faces beside the rating.
 */
export function Rating() {
  return (
    <>
      <Paragraph textSize="6">
        <Icon name="circle-check" textColor="success" /> Free for up to 3
        people. No card needed.
      </Paragraph>
      <Divider my="5" />
      <Flex alignItems="center" gap="3">
        {/* A 2px overlap, so each face's initials stay clear of the next
            face, with room for a wider font: at the smallest preset, the
            next face's ring covered the second letter. */}
        <Avatars size={36} spacing={2}>
          {REVIEWERS.map(({ name, color }) => (
            <Avatar key={name} name={name} color={color} />
          ))}
        </Avatars>
        <Block mb="0" textSize="6">
          <Span
            role="img"
            aria-label="Rated 4.8 out of 5"
            textColor="warning"
            display="block"
          >
            {[1, 2, 3, 4, 5].map(star => (
              <Icon key={star} name="star" size="small" />
            ))}
          </Span>
          <Strong>4.8</Strong> from 1,200 reviews by 4,000+ teams
        </Block>
      </Flex>
    </>
  );
}

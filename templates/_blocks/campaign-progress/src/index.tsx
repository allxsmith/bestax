// How a fund drive is going: what's raised of its goal, on a bar, with who
// gave and how long is left.
import { useId, type ReactNode } from 'react';
import {
  Block,
  Box,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  Progress,
  Span,
  Strong,
  Tag,
  Title,
  useNumberFormat,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';

export interface CampaignFact {
  /** A Font Awesome name. */
  icon?: string;
  /** A figure in bold before the label, such as `412`. */
  value?: string;
  label: string;
}

export interface CampaignProgressProps {
  title: string;
  /** A line under the title. */
  text?: ReactNode;
  /** A Font Awesome name. */
  icon?: string;
  /** Draws the title as a Tag, still a heading, with the percent across from it. */
  asTag?: boolean;
  /** What's come in so far, in whole units of `currency`. */
  amount: number;
  goal: number;
  /** What the money has been: raised, pledged, given. */
  verb?: string;
  /** An ISO code. `null` counts things instead, such as trees. */
  currency?: string | null;
  facts?: CampaignFact[];
  /** A button to give, say. */
  action?: ReactNode;
  color?: 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';
  /** `wide` sets the title, the bar and the action side by side from a tablet. */
  layout?: 'stacked' | 'wide';
  /** A smaller figure, for a sidebar. */
  compact?: boolean;
  /** `false` leaves out the Box, for a card of the page's own. */
  framed?: boolean;
  level?: 'h2' | 'h3' | 'h4';
}

export function CampaignProgress({
  title,
  text,
  icon,
  asTag,
  amount,
  goal,
  verb = 'raised',
  currency = 'USD',
  facts = [],
  action,
  color = 'primary',
  layout = 'stacked',
  compact,
  framed = true,
  level = 'h3',
}: CampaignProgressProps) {
  const id = useId();
  const format = useNumberFormat();
  const say = (value: number) =>
    format(
      value,
      currency
        ? { style: 'currency', currency, maximumFractionDigits: 0 }
        : undefined
    );
  // Rounded down, so only a goal that's met reads as 100%.
  const percent = goal > 0 ? Math.floor((amount * 100) / goal) : 0;
  const wide = layout === 'wide';

  const heading = asTag ? (
    <>
      <Flex justifyContent="space-between" alignItems="center" gap="2">
        {/* A tag is one line of a set height, and a drive's name can need two. */}
        <Title as={level} textSize="6" mb="0">
          <Tag
            id={id}
            backgroundColor={color}
            backgroundColorShade="soft"
            style={{
              height: 'auto',
              minHeight: '2em',
              padding: '0.25em 0.875em',
              // Round ends on one line, and corners the words clear on two.
              borderRadius: '1em',
              whiteSpace: 'normal',
            }}
          >
            <Span textColor={color} colorShade="bold" textWeight="semibold">
              {icon && <Icon name={icon} size="small" mr="1" />}
              {title}
            </Span>
          </Tag>
        </Title>
        <Strong textColor={color} colorShade="on-scheme">
          {percent}%
        </Strong>
      </Flex>
      {text && <Paragraph mt="2">{text}</Paragraph>}
    </>
  ) : (
    <Flex alignItems="center" gap="3">
      {icon && (
        <Box
          shadow="shadowless"
          bgColor={color}
          backgroundColorShade="soft"
          p="3"
          mb="0"
          display="flex"
          flexShrink="0"
        >
          <Icon name={icon} textColor={color} colorShade="bold" />
        </Box>
      )}
      <div>
        <Title as={level} id={id} textSize="5" mb="0">
          {title}
        </Title>
        {text && <Paragraph textSize="7">{text}</Paragraph>}
      </div>
    </Flex>
  );

  const bar = (
    <>
      <Flex
        justifyContent="space-between"
        alignItems="baseline"
        flexWrap="wrap"
        gap="1"
        mb="2"
      >
        <span>
          <Strong textSize={compact || wide ? '4' : '3'}>{say(amount)}</Strong>{' '}
          {verb}
        </span>
        <span>of {say(goal)}</span>
      </Flex>
      {/* A drive can pass its goal, and the bar stops full. */}
      <Progress
        color={color}
        value={Math.min(amount, goal)}
        max={goal}
        aria-labelledby={id}
        aria-valuetext={`${say(amount)} ${verb} of ${say(goal)}, ${percent}%`}
        mb="2"
      />
      <Flex flexWrap="wrap" gap="3" textSize="7">
        {facts.map(fact => (
          <span key={fact.label}>
            {fact.icon && (
              <Icon name={fact.icon} size="small" textColor="grey" mr="1" />
            )}
            {fact.value && (
              <>
                <Strong>{fact.value}</Strong>{' '}
              </>
            )}
            {fact.label}
          </span>
        ))}
        {!asTag && <span>{percent}% of the goal</span>}
      </Flex>
    </>
  );

  const body = wide ? (
    <Columns isVCentered gap="5">
      <Column>{heading}</Column>
      <Column sizeTablet="half">{bar}</Column>
      {action && <Column isNarrow>{action}</Column>}
    </Columns>
  ) : (
    <>
      <Block mb="4">{heading}</Block>
      {bar}
      {action && (
        <Block mt="4" mb="0">
          {action}
        </Block>
      )}
    </>
  );
  return framed ? <Box mb="0">{body}</Box> : body;
}

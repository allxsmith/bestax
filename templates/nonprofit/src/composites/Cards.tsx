import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Avatar,
  Block,
  Button,
  Card,
  Cell,
  Flex,
  Grid,
  Icon,
  IconText,
  Link as TextLink,
  Media,
  Paragraph,
  Span,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { AMOUNTS, PATH, PROGRAMS, PROGRAM_KEYS, STORIES } from '../content';
import { giveLink } from '../giving';
import { ToneTile } from './Tones';

/** A Card as tall as its row, whose content runs down it. */
export function TallCard({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card
      fullHeight
      display="flex"
      flexDirection="column"
      className={className}
    >
      <Card.Content flexGrow="1" display="flex" flexDirection="column">
        {children}
      </Card.Content>
    </Card>
  );
}

const FOUR = {
  isFixed: true,
  fixedCols: 1,
  fixedColsTablet: 2,
  fixedColsDesktop: 4,
  gap: 5,
} as const;

/** The four programs, each with its figure and the way to its part of Our work. */
export function ProgramCards() {
  return (
    <Grid {...FOUR}>
      {PROGRAM_KEYS.map(key => {
        const { icon, tone, name, line, stats } = PROGRAMS[key];
        return (
          <Cell key={key}>
            <TallCard>
              <ToneTile name={icon} tone={tone} />
              <Title as="h3" textSize="5" textWeight="semibold" mt="4" mb="2">
                {name}
              </Title>
              <Paragraph flexGrow="1">{line}</Paragraph>
              <Block className="grove-ruled" mt="4" mb="3" pt="4">
                <Title as="p" textSize="4" textWeight="bold" mb="0">
                  {stats[0].value}
                </Title>
                <Paragraph textSize="7">{stats[0].label}</Paragraph>
              </Block>
              <TextLink
                as={Link}
                to={`/work#${key}`}
                textColor="primary"
                colorShade="on-scheme"
                textWeight="semibold"
                aria-label={`Learn more about ${name}`}
              >
                Learn more <Icon name="arrow-right" size="small" />
              </TextLink>
            </TallCard>
          </Cell>
        );
      })}
    </Grid>
  );
}

/** What each gift made once does, and a button that starts the form on it. */
export function GiftCards() {
  return (
    <Grid {...FOUR}>
      {AMOUNTS.once.map(({ dollars, does, icon = 'heart', popular }) => (
        <Cell key={dollars}>
          <TallCard className={popular ? 'grove-picked' : undefined}>
            <Flex justifyContent="space-between" alignItems="center">
              <ToneTile name={icon} small />
              {popular && (
                <Tag color="primary" isRounded>
                  Most given
                </Tag>
              )}
            </Flex>
            <Title as="h3" textSize="2" textWeight="bold" mt="4" mb="2">
              ${dollars}
            </Title>
            <Paragraph flexGrow="1" mb="4">
              {does}
            </Paragraph>
            <Button
              as={Link}
              to={giveLink('once', dollars)}
              color="primary"
              isOutlined={!popular}
              isFullwidth
            >
              {`Give $${dollars}`}
            </Button>
          </TallCard>
        </Cell>
      ))}
    </Grid>
  );
}

/** How a gift becomes a tree, in four numbered steps. */
export function GiftPath() {
  return (
    <Grid {...FOUR} role="list" aria-label="How a gift becomes a tree">
      {PATH.map(({ icon, title, text }, index) => (
        <Cell key={title} role="listitem">
          <Tag color="success" isRounded size="medium" textWeight="bold" mb="3">
            <span aria-hidden="true">{index + 1}</span>
            <Span visibility="sr-only">Step {index + 1}:</Span>
          </Tag>
          <Title as="h3" textSize="5" textWeight="semibold" mb="1">
            <IconText
              iconProps={{
                name: icon,
                textColor: 'success',
                colorShade: 'on-scheme',
              }}
            >
              {title}
            </IconText>
          </Title>
          <Paragraph>{text}</Paragraph>
        </Cell>
      ))}
    </Grid>
  );
}

/** Neighbors in their own words. */
export function StoryCards() {
  return (
    <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={5}>
      {STORIES.map(({ quote, name, role }) => (
        <Cell key={name}>
          <TallCard>
            <Icon
              name="quote-left"
              textSize="4"
              textColor="success"
              colorShade="on-scheme"
            />
            <Block flexGrow="1" mt="3" mb="4">
              <blockquote>{quote}</blockquote>
            </Block>
            <Media display="flex" alignItems="center">
              <Media.Left>
                <Avatar
                  alt=""
                  name={name}
                  size="48x48"
                  backgroundColor="success"
                  backgroundColorShade="soft"
                  color="success"
                  // The Avatar keeps color props for its background, so its initials
                  // take the text helper by name.
                  className="has-text-success-bold"
                />
              </Media.Left>
              <Media.Content>
                <Strong display="block">{name}</Strong>
                <Span textSize="7">{role}</Span>
              </Media.Content>
            </Media>
          </TallCard>
        </Cell>
      ))}
    </Grid>
  );
}

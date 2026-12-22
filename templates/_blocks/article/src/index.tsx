/**
 * A story or a news post, from its section down to its last word: the head
 * (section, title, standfirst), the byline with its actions, a cover with a
 * caption, the words in Content, and a column either side of them from the
 * desktop up, for a contents list and for what goes beside the story.
 * `PullQuote`, `ArticleTags` and `AuthorBox` are the pieces a story's words
 * and its end are made of.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './article.css';
import type { ReactNode } from 'react';
import {
  Avatar,
  Block,
  Box,
  Column,
  Columns,
  Content,
  Divider,
  Figure,
  Flex,
  Media,
  Paragraph,
  Span,
  Strong,
  SubTitle,
  Tag,
  Tags,
  Title,
  classNames,
} from '@allxsmith/bestax-bulma';

/** Bulma's two text families: the page's, and the second one a Theme sets. */
export type ArticleFamily = 'primary' | 'secondary';

export interface ArticleByline {
  name: string;
  /** Under the name: the date and the reading time, or the writer's role. */
  line?: ReactNode;
  /** In place of the Avatar of the name's initials. */
  avatar?: ReactNode;
}

/** Who wrote it and when, with the story's actions at the right. */
export function Byline({
  name,
  line,
  avatar,
  actions,
}: ArticleByline & {
  /** IconButtons: copy the link, save, print. */
  actions?: ReactNode;
}) {
  return (
    <Flex alignItems="center" flexWrap="wrap" gap="3" textAlign="left">
      {avatar ?? <Avatar name={name} size="48x48" color="primary" />}
      <Block mb="0" mr="auto">
        <Strong display="block">{name}</Strong>
        {line && (
          <Span display="block" textSize="7" textColor="grey">
            {line}
          </Span>
        )}
      </Block>
      {actions && <Flex gap="1">{actions}</Flex>}
    </Flex>
  );
}

/**
 * The section a story sits in, above its title: small capitals in
 * primary's shade for text. Give it a router link to make it one.
 */
export function Kicker({ children }: { children: ReactNode }) {
  return (
    <Span
      textSize="7"
      textWeight="semibold"
      textTransform="uppercase"
      textColor="primary"
      colorShade="on-scheme"
    >
      {children}
    </Span>
  );
}

export function Article({
  kicker,
  meta,
  title,
  titleId,
  dek,
  align = 'centered',
  byline,
  actions,
  cover,
  caption,
  rail,
  aside,
  family = 'primary',
  size = 'normal',
  dropCap,
  footer,
  children,
}: {
  /** The story's section, above its title. */
  kicker?: ReactNode;
  /** Beside the kicker: a Tag such as "Long read", or the date. */
  meta?: ReactNode;
  title: ReactNode;
  titleId?: string;
  /** The standfirst, the line or two under the title. */
  dek?: ReactNode;
  /** The head's words in the middle, or at the start as a news post has them. */
  align?: 'centered' | 'start';
  byline?: ArticleByline;
  /** The byline's IconButtons. Without a byline they sit alone at its right. */
  actions?: ReactNode;
  /** The picture under the head, at the head's full width: a scene in a box of its own shape. */
  cover?: ReactNode;
  caption?: ReactNode;
  /**
   * The column before the words, from the desktop up: the story's contents.
   * It is hidden below the desktop, where a story reads straight down.
   */
  rail?: ReactNode;
  /**
   * The column after the words from the desktop up, and under them below
   * it: what's coming up, more to read.
   */
  aside?: ReactNode;
  /** The family the title, the standfirst and the words are set in. */
  family?: ArticleFamily;
  /** `medium` is a long read: larger words on a taller line. */
  size?: 'normal' | 'medium';
  /** Draws the first letter of the first paragraph three lines tall. */
  dropCap?: boolean;
  /** After the words, at their width: the tags and the writer's box. */
  footer?: ReactNode;
  /** The words: paragraphs, headings, lists and `PullQuote`s, in Content. */
  children: ReactNode;
}) {
  const centered = align === 'centered';
  const headAlign = centered ? 'centered' : undefined;
  // With a rail the words keep the middle of the page and the aside takes
  // the same narrow column on the other side. With only an aside, the words
  // start at the page's edge and the aside gets a third.
  const asideSize = rail ? '2' : '4';
  return (
    <article aria-labelledby={titleId}>
      <Columns isCentered={centered}>
        <Column sizeTablet="10" sizeDesktop="8" textAlign={headAlign}>
          {(kicker || meta) && (
            <Flex
              alignItems="center"
              justifyContent={centered ? 'center' : undefined}
              flexWrap="wrap"
              gap="2"
              mb="4"
            >
              {kicker}
              {kicker && meta && (
                <Span textColor="grey" aria-hidden="true">
                  ·
                </Span>
              )}
              {meta}
            </Flex>
          )}
          <Title
            as="h1"
            id={titleId}
            textSize="1"
            textSizeMobile="3"
            textWeight="semibold"
            fontFamily={family}
            mb={dek ? '4' : undefined}
          >
            {title}
          </Title>
          {dek && (
            <SubTitle
              as="p"
              textSize="4"
              textSizeMobile="5"
              textTransform="italic"
              fontFamily={family}
            >
              {dek}
            </SubTitle>
          )}
          {(byline || actions) && (
            <>
              <Divider mt="5" mb="4" />
              {byline ? (
                <Byline {...byline} actions={actions} />
              ) : (
                <Flex justifyContent="flex-end" gap="1">
                  {actions}
                </Flex>
              )}
              <Divider mt="4" mb="0" />
            </>
          )}
        </Column>
      </Columns>
      {cover && (
        <Figure mt="5">
          <Block radius="large" overflow="hidden" mb="2">
            {cover}
          </Block>
          {caption && (
            <Figure.Caption textSize="7" textColor="grey" textAlign={headAlign}>
              {caption}
            </Figure.Caption>
          )}
        </Figure>
      )}
      <Columns isDesktop isCentered={centered && !aside} gap="6" mt="5">
        {rail && (
          <Column sizeDesktop="2" visibilityTouch="hidden">
            {rail}
          </Column>
        )}
        <Column sizeDesktop="8">
          <Content
            size={size === 'medium' ? 'medium' : undefined}
            fontFamily={family}
            className={classNames('article-body', {
              'is-long-read': size === 'medium',
              'has-drop-cap': dropCap,
            })}
          >
            {children}
          </Content>
          {footer}
        </Column>
        {(aside || rail) && <Column sizeDesktop={asideSize}>{aside}</Column>}
      </Columns>
    </article>
  );
}

/** A line lifted from the story, larger and in italics, with who said it. */
export function PullQuote({
  children,
  cite,
}: {
  children: ReactNode;
  /** Under the quote: who said it, or where it was written. */
  cite?: ReactNode;
}) {
  return (
    <blockquote className="article-pull-quote">
      <Paragraph textSize="4" textWeight="medium" textTransform="italic" mb="2">
        {children}
      </Paragraph>
      {cite && (
        <Flex as="footer" textSize="7" textColor="grey" fontFamily="primary">
          {cite}
        </Flex>
      )}
    </blockquote>
  );
}

/** A story's topics as rounded Tags. Give each a router link to make it one. */
export function ArticleTags({
  tags,
  label = 'Topics',
}: {
  tags: ReactNode[];
  /** What the list is, for a screen reader. */
  label?: string;
}) {
  return (
    <Tags aria-label={label} role="group" mt="6">
      {tags.map((tag, index) => (
        <Tag key={index} isRounded size="medium">
          {tag}
        </Tag>
      ))}
    </Tags>
  );
}

/** The writer, under their story: an Avatar, a line or two, and a link to more. */
export function AuthorBox({
  name,
  avatar,
  children,
  more,
}: {
  name: string;
  /** In place of the Avatar of the name's initials. */
  avatar?: ReactNode;
  /** A line or two about the writer. */
  children: ReactNode;
  /** A link to their other stories. */
  more?: ReactNode;
}) {
  return (
    <Box shadow="shadowless" bgColor="scheme-main-ter" mt="5">
      <Media>
        <Media.Left>
          {avatar ?? <Avatar name={name} size="64x64" color="primary" />}
        </Media.Left>
        <Media.Content>
          <Strong display="block">{name}</Strong>
          <Paragraph mb="1">{children}</Paragraph>
          {more}
        </Media.Content>
      </Media>
    </Box>
  );
}

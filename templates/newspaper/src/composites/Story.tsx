import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon, Paragraph, Span, Tag, Title } from '@allxsmith/bestax-bulma';
import { sectionOf } from '../data/paper';
import { pathOf, type Story } from '../data/stories';
import { Art } from './Art';

export function LiveTag() {
  return (
    <Tag className="live-tag">
      <Icon name="tower-broadcast" size="small" />
      <span>Live</span>
    </Tag>
  );
}

/** The line over a headline: its section, or what you give it. */
export function Kicker({
  isLive,
  children,
}: {
  isLive?: boolean;
  children: ReactNode;
}) {
  return (
    <Paragraph className="kicker">
      {isLive && <LiveTag />}
      <Span>{children}</Span>
    </Paragraph>
  );
}

/** A heading with a rule over it, and a link to the rest at its other end. */
export function RuledHead({
  children,
  more,
}: {
  children: ReactNode;
  more?: { to: string; text: string };
}) {
  return (
    <div className="ruled-head">
      <Title as="h2" className="hd is-28" mb="0">
        {children}
      </Title>
      {more && (
        <Link to={more.to} className="plain-link">
          {more.text}
        </Link>
      )}
    </div>
  );
}

interface CardProps {
  story: Story;
  /** In place of the section's name. */
  kicker?: ReactNode;
  /** The headline's size, by its class in index.css. */
  size?: string;
  titleAs?: 'h2' | 'h3';
  hasDek?: boolean;
  /** Where the headline goes, when it isn't the story's own page. */
  to?: string;
}

/** A headline whose link covers the whole card it's in. */
export function Headline({
  story,
  size = 'is-25',
  titleAs = 'h3',
  to,
}: Pick<CardProps, 'story' | 'size' | 'titleAs' | 'to'>) {
  return (
    <Title as={titleAs} className={`hd ${size}`} mb="0">
      <Link to={to ?? pathOf(story)} className="card-link">
        {story.title}
      </Link>
    </Title>
  );
}

/** A story as a picture with its words under it. */
export function StoryCard({
  story,
  kicker,
  size,
  titleAs,
  hasDek = true,
  to,
}: CardProps) {
  return (
    <article className="story-card">
      <Art art={story.art} className="is-plain" />
      <Kicker>{kicker ?? sectionOf(story.section).name}</Kicker>
      <Headline story={story} size={size} titleAs={titleAs} to={to} />
      {hasDek && <Paragraph className="dek">{story.dek}</Paragraph>}
    </article>
  );
}

/** A story as a line of a list, its words beside a picture. */
export function StoryRow({
  story,
  kicker,
  size = 'is-28',
  titleAs,
  hasDek,
  to,
  children,
  action,
}: CardProps & {
  /** Under the headline. */
  children?: ReactNode;
  /** A button at the row's end, outside the link. */
  action?: ReactNode;
}) {
  return (
    <article className={`story-row ${action ? 'has-action' : ''}`}>
      <div>
        <Kicker>{kicker ?? sectionOf(story.section).name}</Kicker>
        <Headline story={story} size={size} titleAs={titleAs} to={to} />
        {hasDek && <Paragraph className="dek">{story.dek}</Paragraph>}
        {children}
      </div>
      <Art art={story.art} className="is-row" />
      {action && <div className="story-action">{action}</div>}
    </article>
  );
}

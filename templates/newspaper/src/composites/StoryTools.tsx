import {
  Button,
  Buttons,
  CopyButton,
  Icon,
  Span,
} from '@allxsmith/bestax-bulma';
import { useSaved } from '../blocks/saved-items';
import { useHref } from 'react-router';
import { alerts, savedStories } from './hooks';

/** Copies a page's whole address, and the place on it. */
export function CopyLink({
  to,
  name,
  isSmall,
}: {
  to: string;
  /** What the link is to, for a screen reader, where a page has many. */
  name?: string;
  isSmall?: boolean;
}) {
  const href = useHref(to);
  return (
    <CopyButton
      value={new URL(href, window.location.href).href}
      size={isSmall ? 'small' : undefined}
      className={isSmall ? 'link-button' : undefined}
      aria-label={name ? `Copy link to ${name}` : undefined}
      labels={{ copy: 'Copy link', copied: 'Link copied' }}
    />
  );
}

/** Save and copy, beside a story's byline. */
export function StoryTools({
  slug,
  title,
  path,
}: {
  slug: string;
  title: string;
  path: string;
}) {
  const saved = useSaved(savedStories);
  const isSaved = saved.has(slug);
  return (
    <Buttons mb="0">
      <Button
        aria-label={`Save ${title}`}
        aria-pressed={isSaved}
        onClick={() => saved.toggle(slug)}
      >
        <Icon name="bookmark" variant={isSaved ? 'solid' : 'regular'} />
        <Span>Save</Span>
      </Button>
      <CopyLink to={path} />
    </Buttons>
  );
}

/** Turns an alert on or off. It keeps its name and says whether it's on. */
export function FollowButton({
  id,
  children,
  isPrimary,
}: {
  /** The alert: a section's or a writer's id, or `breaking`. */
  id: string;
  children: string;
  isPrimary?: boolean;
}) {
  const followed = useSaved(alerts);
  const isOn = followed.has(id);
  return (
    <Button
      color={isPrimary && !isOn ? 'primary' : undefined}
      aria-pressed={isOn}
      onClick={() => followed.toggle(id)}
    >
      <Icon
        name={isOn ? 'check' : 'bell'}
        variant={isOn ? undefined : 'regular'}
      />
      <Span>{children}</Span>
    </Button>
  );
}

// Saving a listing for later: the button on each listing, the count in the
// navbar, and the list of saved searches with their alerts. `./store` holds
// what is saved.
import {
  useEffect,
  useId,
  useRef,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Span,
  Stack,
  Strong,
  Switch,
  type ButtonProps,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';

export * from './store';

export interface SaveToggleProps extends Omit<
  ButtonProps,
  | 'children'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-pressed'
  | 'onClick'
  | 'type'
> {
  saved: boolean;
  onToggle: () => void;
  /** What the button saves, such as "Senior product designer". */
  name: string;
  /** The Font Awesome icon: outlined when off, filled when on. */
  icon?: 'heart' | 'bookmark' | 'star';
  /** Words beside the icon, such as "Save". Left out, the icon alone. */
  children?: ReactNode;
}

/**
 * The save button of one listing. It keeps one name, "Save <name>", and
 * says whether it is on with `aria-pressed`, so a screen reader hears a
 * state change and not a new button. With an icon alone it is a circle. It
 * is a Button, since a ToggleButton fills when pressed, and this one shows
 * it by filling its icon alone.
 */
export function SaveToggle({
  saved,
  onToggle,
  name,
  icon = 'heart',
  children,
  ...button
}: SaveToggleProps) {
  const shared = {
    isRounded: true,
    ...button,
    type: 'button',
    'aria-pressed': saved,
    'aria-label': `Save ${name}`,
    onClick: onToggle,
  } as const;
  const glyph = (
    <Icon
      name={icon}
      variant={saved ? 'solid' : 'regular'}
      textColor={saved ? 'danger' : undefined}
      colorShade={saved ? 'on-scheme' : undefined}
    />
  );
  if (!children) return <IconButton {...shared} icon={glyph} />;
  return (
    <Button {...shared}>
      {glyph}
      <Span>{children}</Span>
    </Button>
  );
}

export interface SavedCountProps {
  count: number;
  /** What is counted, such as "Saved jobs", which names the link. */
  label: string;
  /** Where the saved things are listed. */
  href: string;
  icon?: 'heart' | 'bookmark' | 'star';
  /**
   * Follows a plain click in the page's router. A click that asks for a new
   * tab or a download stays the browser's.
   */
  onNavigate?: (href: string) => void;
  /** For a navbar on a dark band: white. */
  isInverted?: boolean;
}

/** The link to what is saved, for a navbar, with how many there are. */
export function SavedCount({
  count,
  label,
  href,
  icon = 'heart',
  onNavigate,
  isInverted,
}: SavedCountProps) {
  return (
    <IconButton
      as="a"
      href={href}
      color="text"
      aria-label={`${label}, ${count}`}
      onClick={(event: MouseEvent) => {
        const plain =
          event.button === 0 &&
          !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
        if (!onNavigate || !plain) return;
        event.preventDefault();
        onNavigate(href);
      }}
      icon={
        <Badge content={count} color="danger" invisible={count === 0}>
          <Icon name={icon} textColor={isInverted ? 'white' : undefined} />
        </Badge>
      }
    />
  );
}

export interface SavedSearch {
  id: string;
  /** What was searched for, such as "Designer near Sablewater". */
  title: string;
  /** The filters with it, and how many results it has now. */
  detail?: string;
  /** Whether new results are sent by email. */
  alerts: boolean;
}

export interface SavedSearchesProps {
  searches: SavedSearch[];
  onAlertsChange: (id: string, alerts: boolean) => void;
  onRemove: (id: string) => void;
  /** A link to run each search again. */
  hrefFor?: (search: SavedSearch) => string;
  /** What the switch says, after which comes the search's title for a screen reader. */
  alertsLabel?: string;
}

/** Saved searches, each with a switch for its alerts and a button to remove it. */
export function SavedSearches({
  searches,
  onAlertsChange,
  onRemove,
  hrefFor,
  alertsLabel = 'Email alerts',
}: SavedSearchesProps) {
  const listId = useId();
  const removedRef = useRef<{ id: string; next?: string } | null>(null);
  // A removed search takes its focused button with it, so once it is gone
  // focus goes to the next one's, or to the one before the last.
  useEffect(() => {
    const removed = removedRef.current;
    if (!removed || searches.some(search => search.id === removed.id)) return;
    removedRef.current = null;
    document.getElementById(`${listId}-${removed.next ?? ''}`)?.focus();
  }, [searches, listId]);
  return (
    <Stack as="ul" gap="1.5">
      {searches.map((search, i) => (
        <li key={search.id}>
          <Box mb="0">
            <Flex alignItems="center" flexWrap="wrap" gap="1.5">
              <Icon name="magnifying-glass" textColor="primary" />
              <Paragraph flexGrow="1">
                {hrefFor ? (
                  <a href={hrefFor(search)}>
                    <Strong>{search.title}</Strong>
                  </a>
                ) : (
                  <Strong>{search.title}</Strong>
                )}
                {search.detail && (
                  <Span display="block" textSize="7" textColor="grey">
                    {search.detail}
                  </Span>
                )}
              </Paragraph>
              <Switch
                isRounded
                color="primary"
                checked={search.alerts}
                aria-label={`${alertsLabel} for ${search.title}`}
                onChange={event =>
                  onAlertsChange(search.id, event.target.checked)
                }
              >
                {alertsLabel}
              </Switch>
              <IconButton
                id={`${listId}-${search.id}`}
                icon={<Icon name="trash-can" />}
                color="text"
                size="small"
                aria-label={`Remove the search ${search.title}`}
                onClick={() => {
                  removedRef.current = {
                    id: search.id,
                    next: (searches[i + 1] ?? searches[i - 1])?.id,
                  };
                  onRemove(search.id);
                }}
                // Enter held down presses again, and the next search's button
                // has focus by then: one press takes off one search.
                onKeyDown={event => {
                  if (event.key === 'Enter' && event.repeat) {
                    event.preventDefault();
                  }
                }}
              />
            </Flex>
          </Box>
        </li>
      ))}
    </Stack>
  );
}

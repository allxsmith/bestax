import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import {
  Avatar,
  Badge,
  Block,
  Button,
  Command,
  Dropdown,
  Flex,
  Icon,
  IconButton,
  Kbd,
  Paragraph,
  Popover,
  Span,
  type CommandAction,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../pale-tones';

// ---------------------------------------------------------------- search

export interface SearchButtonProps {
  /** What the palette lists: pages, records, actions, each with a group. */
  actions: CommandAction[];
  /** Runs the action picked, by its id. */
  onSelect: (id: string) => void;
  /** The hint in the field, and the palette's placeholder. */
  placeholder?: string;
  /** The key that opens the palette with Ctrl or ⌘. */
  shortcutKey?: string;
}

/**
 * The header's search: a field-shaped button that opens a command palette,
 * which ⌘K or Ctrl+K opens too. In the app shell's header it takes the room
 * the brand and the actions leave, and its hint ends in an ellipsis when
 * that's narrower than the hint. On a phone it's an icon beside the actions.
 */
export function SearchButton({
  actions,
  onSelect,
  placeholder = 'Search',
  shortcutKey = 'k',
}: SearchButtonProps) {
  const [open, setOpen] = useState(false);
  const keys = `Control+${shortcutKey.toUpperCase()} Meta+${shortcutKey.toUpperCase()}`;
  // The modifier the hint shows: ⌘ on a Mac, Ctrl everywhere else.
  const mac =
    typeof navigator !== 'undefined' &&
    /Mac|iPhone|iPad/.test(navigator.userAgent);
  return (
    <>
      <Button
        displayMobile="none"
        textColor="grey"
        overflow="hidden"
        className="app-shell-search-field"
        aria-keyshortcuts={keys}
        onClick={() => setOpen(true)}
      >
        <Icon name="magnifying-glass" />
        <Span mr="6" className="app-shell-search-hint">
          {placeholder}
        </Span>
        <Kbd.Group>
          {mac ? <Kbd label="Command">⌘</Kbd> : <Kbd>Ctrl</Kbd>}
          <Kbd>{shortcutKey.toUpperCase()}</Kbd>
        </Kbd.Group>
      </Button>
      <IconButton
        icon="magnifying-glass"
        aria-label={placeholder}
        aria-keyshortcuts={keys}
        color="text"
        displayTablet="none"
        ml="auto"
        onClick={() => setOpen(true)}
      />
      <Command.Dialog
        portal
        shortcut={`mod+${shortcutKey}`}
        open={open}
        onOpenChange={setOpen}
        placeholder={placeholder}
        label={placeholder}
        actions={actions}
        onSelect={id => {
          setOpen(false);
          onSelect(id);
        }}
      />
    </>
  );
}

// ---------------------------------------------------------------- account

export interface AccountMenuProps {
  name: string;
  /** A line under the name, such as the role. */
  detail?: string;
  /** The menu's items: `Dropdown.Item`s and `Dropdown.Divider`s. */
  children: ReactNode;
}

/**
 * The account in the header: the avatar, the name and a menu. Below the
 * desktop breakpoint the name is hidden, and on a phone the button is the
 * avatar alone.
 */
export function AccountMenu({ name, detail, children }: AccountMenuProps) {
  return (
    <Dropdown
      right
      className="app-shell-account"
      label={
        <Span display="flex" alignItems="center">
          <Avatar name={name} size="24x24" color="primary" aria-hidden />
          <Span displayTouch="none" textWeight="semibold" ml="2">
            {name}
          </Span>
          {/* Below the desktop breakpoint the name is hidden from sight, so
              the button keeps it as its name for a screen reader. */}
          <Span visibility="sr-only" displayDesktop="none">
            {name}
          </Span>
          {detail && (
            <Span displayTouch="none" textColor="grey" textSize="7" ml="2">
              {detail}
            </Span>
          )}
        </Span>
      }
    >
      {children}
    </Dropdown>
  );
}

// ---------------------------------------------------------------- the bell

export interface Notice {
  id: string;
  /** A Font Awesome name. */
  icon: string;
  color?: 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';
  text: ReactNode;
  /** When, as it reads: "2 min ago". */
  when: string;
  unread?: boolean;
}

export interface NotificationsProps {
  notices: Notice[];
  /** Marks every notice read. */
  onMarkAllRead?: () => void;
  /** What sits under the list, such as a link to all of them, which closes the list. */
  footer?: ReactNode;
}

/**
 * The bell: a button with a dot while anything is unread, and the list in a
 * popover. A link followed in the list closes it and takes focus on to the
 * page it opens.
 */
export function Notifications({
  notices,
  onMarkAllRead,
  footer,
}: NotificationsProps) {
  const unread = notices.filter(n => n.unread).length;
  const name = unread ? `Notifications, ${unread} new` : 'Notifications';
  const [open, setOpen] = useState(false);
  const bellRef = useRef<HTMLButtonElement>(null);
  // The header outlives the page under it, so the list is closed here as the
  // address changes. The key is new even for a link to the page already open.
  const { key } = useLocation();
  const [at, setAt] = useState(key);
  const [followed, setFollowed] = useState<string>();
  if (at !== key) {
    setAt(key);
    if (open) {
      setOpen(false);
      setFollowed(key);
    }
  }
  // The popover hands focus back to the bell in an effect's cleanup, which
  // React runs before this effect. Focus the page took for itself stays.
  useEffect(() => {
    const bell = bellRef.current;
    if (!followed || !bell || document.activeElement !== bell) return;
    document.querySelector('main')?.focus({ preventScroll: true });
  }, [followed]);
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      position="bottom-right"
      ariaLabel="Notifications"
      trigger={
        <IconButton
          ref={bellRef}
          icon={
            <Badge dot color="danger" invisible={unread === 0}>
              <Icon name="bell" />
            </Badge>
          }
          aria-label={name}
          color="text"
        />
      }
    >
      <Popover.Header>
        {/* The button takes a line of its own where the two don't fit, as on
            the narrowest phone. */}
        <Flex
          alignItems="center"
          justifyContent="space-between"
          flexWrap="wrap"
          columnGap="4"
          rowGap="1"
        >
          <Span display="flex" alignItems="center">
            Notifications
            {unread > 0 && (
              <PaleTag color="danger" isRounded ml="2">
                {unread} new
              </PaleTag>
            )}
          </Span>
          {onMarkAllRead && unread > 0 && (
            <Button size="small" color="ghost" onClick={onMarkAllRead}>
              <Icon name="check-double" />
              <Span>Mark all read</Span>
            </Button>
          )}
        </Flex>
      </Popover.Header>
      <Popover.Body p="0">
        {notices.map(n => (
          <Flex
            key={n.id}
            gap="3"
            px="4"
            py="3"
            bgColor={n.unread ? 'link' : undefined}
            backgroundColorShade={n.unread ? 'soft' : undefined}
          >
            <Avatar
              icon={<Icon name={n.icon} />}
              color={n.color ?? 'primary'}
              size="32x32"
              aria-hidden
            />
            <Block mb="0" flexGrow="1">
              <Paragraph>{n.text}</Paragraph>
              <Paragraph textSize="7" textColor="grey">
                {n.when}
                {n.unread && <Span visibility="sr-only">, new</Span>}
              </Paragraph>
            </Block>
          </Flex>
        ))}
      </Popover.Body>
      {footer && <Popover.Footer>{footer}</Popover.Footer>}
    </Popover>
  );
}

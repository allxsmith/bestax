import { Fragment, useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { Divider, Icon, Menu, Popover } from '@allxsmith/bestax-bulma';

/** One line of the menu: a link when it has an address, or a button. */
export interface MenuChoice {
  label: string;
  icon?: string;
  /** Where it goes. */
  to?: string;
  /** What it does. A link can do something as it is followed, too. */
  onPick?: () => void;
  /** Whether it is the one picked, for a menu that picks one of several. */
  picked?: boolean;
  /** Set apart from the lines over it by a rule. */
  isApart?: boolean;
}

/**
 * A short menu that always opens where there is room for it: a Popover
 * holding a Menu, placed against the window and drawn over the page. A
 * Dropdown keeps the one direction it's given and stays inside its parent,
 * so in a table, a list that clips its corners or the foot of the nav
 * column, part of it can't be reached.
 */
export function MenuPopover({
  label,
  trigger,
  choices,
  isInDrawer = false,
}: {
  /** Names the menu for a screen reader. */
  label: string;
  /** The button that opens it. */
  trigger: ReactElement;
  choices: MenuChoice[];
  /**
   * Set in the nav while it's a drawer, which keeps Tab inside itself: the
   * menu then opens there, over the button and no wider than the drawer.
   */
  isInDrawer?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      position={isInDrawer ? 'top-right' : 'auto'}
      appendToBody={!isInDrawer}
      ariaLabel={label}
      trigger={trigger}
    >
      {/* A long line wraps on a phone, short of the screen's edge, and a long
          menu scrolls. */}
      <Popover.Body
        p="2"
        style={{
          maxWidth: isInDrawer ? '13rem' : 'max(12rem, 100vw - 10rem)',
          maxHeight: '45vh',
          overflowY: 'auto',
        }}
      >
        <Menu aria-label={label}>
          <Menu.List>
            {choices.map(choice => {
              const item = {
                icon: choice.icon ? <Icon name={choice.icon} /> : undefined,
                active: choice.picked,
                onClick: () => {
                  setOpen(false);
                  choice.onPick?.();
                },
              };
              return (
                // Two chats can share a title, and never an address.
                <Fragment key={choice.to ?? choice.label}>
                  {choice.isApart && (
                    <li role="presentation">
                      <Divider my="2" />
                    </li>
                  )}
                  {choice.to ? (
                    <Menu.Item {...item} as={Link} to={choice.to}>
                      {choice.label}
                    </Menu.Item>
                  ) : (
                    <Menu.Item
                      {...item}
                      as="button"
                      aria-pressed={choice.picked}
                    >
                      {choice.label}
                    </Menu.Item>
                  )}
                </Fragment>
              );
            })}
          </Menu.List>
        </Menu>
      </Popover.Body>
    </Popover>
  );
}

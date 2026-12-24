/**
 * A restaurant's menus in Tabs, one for each meal or list: when it's served,
 * its dishes in sections, each dish with its price and its dietary marks,
 * and ToggleButtons that keep only the dishes a diet allows. A page's own
 * side column, such as a tasting menu, sits beside the dishes.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Box,
  Button,
  Card,
  Column,
  Columns,
  DescriptionList,
  Divider,
  EmptyState,
  Flex,
  Icon,
  IconText,
  ListItem,
  Paragraph,
  ScrollArea,
  Span,
  Strong,
  Tabs,
  Tag,
  Title,
  ToggleButton,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { Band, IconTile } from '../marketing-kit';

/** A dietary mark a dish can carry, such as vegan, or an allergen. */
export interface DietMark {
  /** The key dishes name it by, such as `vg`. */
  key: string;
  /** Its name, such as `Vegan`. */
  label: string;
  /** The few letters a dish's tag shows, such as `VG`. */
  short: string;
  /** A Font Awesome icon's name. */
  icon: string;
  /** `success` for a diet, `warning` for an allergen, and a plain tag if left out. */
  color?: 'success' | 'warning';
}

export interface Dish {
  name: string;
  /** What's in it, in a line. */
  text: string;
  /** As it's printed, such as `$14` or `MP`. */
  price: string;
  /** The keys of its dietary marks. */
  marks?: string[];
}

export interface MenuSection {
  title: string;
  /** A line under the title, such as `Good for sharing`. */
  note?: string;
  /** A Font Awesome icon's name for the section's tile. */
  icon: string;
  dishes: Dish[];
}

export interface MenuTab {
  /** The tab's key, which `defaultTab` and an empty state's `show` take. */
  value: string;
  label: string;
  icon: string;
  /** When it's served, over the dishes, such as `Tuesday to Sunday from 5 PM`. */
  served: string;
  sections: MenuSection[];
  /** What follows the sections, such as a wine list. */
  extra?: ReactNode;
  /** Whether this tab offers the diet filters; it does unless this is false. */
  filters?: boolean;
}

/** What an empty state gets when the filters leave a tab with no dish. */
export interface EmptyMenu {
  tab: MenuTab;
  /** The marks pressed, by which every dish was left out. */
  pressed: DietMark[];
  /** How many dishes the tab has without the filters. */
  hidden: number;
  /** Lifts every filter. */
  clear: () => void;
  /** Opens another tab, by its `value`. */
  show: (value: string) => void;
}

/**
 * One mark as a small rounded Tag with an icon, which names the mark on
 * hover, and short, shows its few letters and names it to a screen reader
 * too, unless `named` is false, as in the key, where the name sits beside it.
 */
function MarkTag({
  mark,
  short,
  named = true,
}: {
  mark: DietMark;
  short?: boolean;
  named?: boolean;
}) {
  return (
    <Tag
      isRounded
      title={named ? mark.label : undefined}
      backgroundColor={mark.color}
      backgroundColorShade={mark.color ? 'soft' : undefined}
    >
      <Icon
        name={mark.icon}
        size="small"
        textColor={mark.color}
        colorShade={mark.color ? 'on-scheme' : undefined}
      />
      <Span
        textColor={mark.color}
        colorShade={mark.color ? 'on-scheme' : undefined}
      >
        {short ? mark.short : mark.label}
        {short && named && <Span className="is-sr-only">, {mark.label}</Span>}
      </Span>
    </Tag>
  );
}

/** A dish's dietary marks, as small rounded Tags with an icon. */
export function DietTags({
  marks,
  keys,
  short,
}: {
  marks: DietMark[];
  keys?: string[];
  /** Show each mark's few letters, with its name on hover, rather than its name. */
  short?: boolean;
}) {
  const found = (keys ?? [])
    .map(key => marks.find(mark => mark.key === key))
    .filter((mark): mark is DietMark => Boolean(mark));
  if (!found.length) return null;
  return (
    <Flex gap="1" flexWrap="wrap">
      {found.map(mark => (
        <MarkTag key={mark.key} mark={mark} short={short} />
      ))}
    </Flex>
  );
}

/**
 * What the marks mean, in a soft Box, with a line of its own under them. The
 * marks' tags share a column as wide as the widest, so their names start on
 * one line.
 */
export function DietKey({
  marks,
  children,
}: {
  marks: DietMark[];
  children?: ReactNode;
}) {
  return (
    <Box shadow="shadowless" bgColor="scheme-main-ter">
      <IconText
        iconProps={{
          name: 'circle-info',
          textColor: 'primary',
          colorShade: 'on-scheme',
        }}
        display="inline-flex"
        flexWrap="nowrap"
        textWeight="semibold"
        mb="3"
      >
        What the marks mean
      </IconText>
      <DescriptionList orientation="horizontal">
        {marks.map(mark => (
          <DescriptionList.Item
            key={mark.key}
            label={<MarkTag mark={mark} short named={false} />}
            value={mark.label}
          />
        ))}
      </DescriptionList>
      {children && (
        <>
          <Divider my="3" />
          {children}
        </>
      )}
    </Box>
  );
}

/** One section of a menu in a Card: its tile, title and note, then its dishes. */
export function MenuSectionCard({
  section,
  marks,
}: {
  section: MenuSection;
  marks: DietMark[];
}) {
  return (
    <Card fullHeight>
      <Card.Content>
        <Flex alignItems="center" gap="3">
          <IconTile name={section.icon} />
          <div>
            <Title as="h3" textSize="4" textWeight="semibold" mb="0">
              {section.title}
            </Title>
            {section.note && (
              <Paragraph textColor="grey">{section.note}</Paragraph>
            )}
          </div>
        </Flex>
        <Divider my="4" />
        <UnorderedList>
          {section.dishes.map((dish, i) => (
            <ListItem key={dish.name}>
              {i > 0 && <Divider my="4" />}
              <Flex
                justifyContent="space-between"
                alignItems="baseline"
                gap="2"
              >
                <Strong>{dish.name}</Strong>
                {/* The price keeps its width, so the name wraps beside it. */}
                <Title
                  as="p"
                  textSize="5"
                  textWeight="semibold"
                  mb="0"
                  flexShrink="0"
                >
                  {dish.price}
                </Title>
              </Flex>
              <Paragraph textColor="grey" mt="1">
                {dish.text}
              </Paragraph>
              {dish.marks?.length ? (
                <Box shadow="shadowless" p="0" mt="2" mb="0" bgColor="inherit">
                  <DietTags marks={marks} keys={dish.marks} short />
                </Box>
              ) : null}
            </ListItem>
          ))}
        </UnorderedList>
      </Card.Content>
    </Card>
  );
}

/** A tab's sections with only the dishes that carry every mark pressed. */
function filtered(tab: MenuTab, pressed: string[]) {
  return tab.sections
    .map(section => ({
      ...section,
      dishes: section.dishes.filter(dish =>
        pressed.every(key => dish.marks?.includes(key))
      ),
    }))
    .filter(section => section.dishes.length > 0);
}

const count = (sections: MenuSection[]) =>
  sections.reduce((sum, section) => sum + section.dishes.length, 0);

export function Menu({
  tabs,
  marks,
  filterBy = [],
  aside,
  empty,
  defaultTab,
}: {
  tabs: MenuTab[];
  /** Every mark a dish can carry. */
  marks: DietMark[];
  /** The keys of the marks a visitor can keep the dishes to. */
  filterBy?: string[];
  /** The column beside the dishes, for the tab on show. */
  aside?: (tab: MenuTab) => ReactNode;
  /** What a tab shows when the filters leave it no dish, in place of the plain one. */
  empty?: (menu: EmptyMenu) => ReactNode;
  /** The `value` of the tab to open on. */
  defaultTab?: string;
}) {
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      tabs.findIndex(tab => tab.value === defaultTab)
    )
  );
  const [pressed, setPressed] = useState<string[]>([]);
  const id = useId();
  // An empty state's actions take away the button that was pressed, so focus
  // moves where it can stay: the first filter, or the tab just opened.
  const focusSoon = (find: () => HTMLElement | null | undefined) =>
    requestAnimationFrame(() => find()?.focus());
  const filters = filterBy
    .map(key => marks.find(mark => mark.key === key))
    .filter((mark): mark is DietMark => Boolean(mark));
  const toggle = (key: string, on: boolean) =>
    setPressed(keys =>
      on ? [...keys.filter(k => k !== key), key] : keys.filter(k => k !== key)
    );
  const show = (value: string) => {
    const i = tabs.findIndex(tab => tab.value === value);
    if (i < 0) return;
    setIndex(i);
    focusSoon(
      () =>
        document
          .getElementById(`${id}-menu`)
          ?.querySelectorAll<HTMLElement>('[role="tab"]')[i]
    );
  };
  const clear = (tab: MenuTab) => {
    setPressed([]);
    focusSoon(() =>
      document
        .getElementById(`${id}-filters-${tab.value}`)
        ?.querySelector<HTMLElement>('button')
    );
  };

  return (
    <div id={`${id}-menu`}>
      <Tabs
        value={index}
        onChange={setIndex}
        align="centered"
        size="medium"
        // The band under the tabs runs to the window's edges, as the page's
        // other bands do, so a phone's dishes keep the width.
        style={{ '--bulma-tabs-content-padding': '0' } as CSSProperties}
      >
        {/* A strip too wide for a phone scrolls, and fades at the edge that
            has more past it, far enough in to reach a tab's words wherever
            the edge falls. Its margin is room for its focus ring, which the
            tabs' own overflow would clip, while it takes a tab stop. The Flex
            makes the list a flex item again, so it centers its tabs when they
            fit and runs on to scroll when they don't, and a tab that takes
            focus moves to the middle, clear of the fades. */}
        <ScrollArea
          orientation="horizontal"
          hasFade
          flexGrow="1"
          m="1"
          aria-label="Menus"
          style={{ '--bulma-scroll-area-fade-size': '4rem' } as CSSProperties}
        >
          <Flex
            onFocus={event =>
              event.target.scrollIntoView({
                block: 'nearest',
                inline: 'center',
              })
            }
          >
            <Tabs.List>
              {tabs.map((tab, i) => (
                <Tabs.Tab key={tab.value} index={i} icon={tab.icon}>
                  {tab.label}
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Flex>
        </ScrollArea>
        <Tabs.Content>
          {tabs.map((tab, i) => {
            const offers = tab.filters !== false && filters.length > 0;
            const keys = offers ? pressed : [];
            const sections = filtered(tab, keys);
            const total = count(tab.sections);
            const shown = count(sections);
            const lifted = pressed.filter(key => filterBy.includes(key));
            return (
              <Tabs.Content.Item key={tab.value} index={i}>
                <Band tone="muted">
                  <Columns isDesktop gap="5">
                    <Column>
                      <Flex
                        justifyContent="space-between"
                        alignItems="center"
                        flexWrap="wrap"
                        gap="3"
                        mb="5"
                      >
                        <IconText
                          iconProps={{
                            name: 'clock',
                            textColor: 'primary',
                            colorShade: 'on-scheme',
                          }}
                          display="inline-flex"
                          flexWrap="nowrap"
                        >
                          {tab.served}
                        </IconText>
                        {offers && (
                          <Flex
                            id={`${id}-filters-${tab.value}`}
                            role="group"
                            aria-label="Show only"
                            alignItems="center"
                            flexWrap="wrap"
                            gap="2"
                            ml="auto"
                          >
                            <Span textColor="grey" aria-hidden="true">
                              Show only
                            </Span>
                            {filters.map(mark => {
                              const on = pressed.includes(mark.key);
                              return (
                                <ToggleButton
                                  key={mark.key}
                                  color="primary"
                                  size="small"
                                  isRounded
                                  pressed={on}
                                  onPressedChange={next =>
                                    toggle(mark.key, next)
                                  }
                                >
                                  <Icon name={on ? 'check' : mark.icon} />
                                  <span>{mark.label}</span>
                                </ToggleButton>
                              );
                            })}
                            <Span textSize="7" textColor="grey" role="status">
                              {keys.length
                                ? `${shown} of ${total} dishes`
                                : `${total} dishes`}
                            </Span>
                          </Flex>
                        )}
                      </Flex>
                      {sections.length === 0 && keys.length > 0 ? (
                        empty ? (
                          empty({
                            tab,
                            pressed: filters.filter(mark =>
                              keys.includes(mark.key)
                            ),
                            hidden: total,
                            clear: () => clear(tab),
                            show,
                          })
                        ) : (
                          <Card>
                            <Card.Content>
                              <EmptyState
                                icon={<Icon name="filter-circle-xmark" />}
                                title="No dish here matches"
                                description="Lift a filter to see the rest of this menu."
                              >
                                <Button onClick={() => clear(tab)}>
                                  <Icon name="filter-circle-xmark" />
                                  <span>
                                    {lifted.length > 1
                                      ? 'Clear the filters'
                                      : 'Clear the filter'}
                                  </span>
                                </Button>
                              </EmptyState>
                            </Card.Content>
                          </Card>
                        )
                      ) : (
                        // Columns, not a fixed Grid: a fixed Grid counts its
                        // own width, which the side column keeps under a
                        // desktop's, where Columns count the window's.
                        <Columns isMultiline gap="5">
                          {sections.map(section => (
                            <Column
                              key={section.title}
                              size="full"
                              sizeWidescreen="half"
                            >
                              <MenuSectionCard
                                section={section}
                                marks={marks}
                              />
                            </Column>
                          ))}
                        </Columns>
                      )}
                      {tab.extra && (
                        <Box shadow="shadowless" p="0" mt="5" bgColor="inherit">
                          {tab.extra}
                        </Box>
                      )}
                    </Column>
                    {aside && <Column sizeDesktop="4">{aside(tab)}</Column>}
                  </Columns>
                </Band>
              </Tabs.Content.Item>
            );
          })}
        </Tabs.Content>
      </Tabs>
    </div>
  );
}

// The filters of a page of results: facets a page declares, each drawn as
// the control its kind names, in a column beside the results or a bar over
// them. Below a desktop the column becomes a sheet a Filters button opens,
// and the bar keeps its first choices and folds the rest behind More
// filters. `./filters` holds what the filters mean; this file draws them.
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import {
  Block,
  Button,
  Checkbox,
  CheckboxCard,
  Column,
  Columns,
  Delete,
  Divider,
  Fieldset,
  Flex,
  Grid,
  Icon,
  IconText,
  Input,
  Modal,
  Paragraph,
  Popover,
  Radio,
  SegmentedControl,
  Select,
  Slider,
  Span,
  Stack,
  Switch,
  Tag,
  Title,
  type ButtonProps,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './filter-panel.css';
import {
  activeFilters,
  isActive,
  valueOf,
  type ChecksFacet,
  type ChoiceFacet,
  type Facet,
  type FacetOption,
  type FilterValue,
  type FilterValues,
} from './filters';

export * from './filters';

/** A facet of any page's items, as the components here take one. */
export type AnyFacet = Facet<never>;

function Count({ count }: { count: number | undefined }) {
  if (count === undefined) return null;
  return (
    <Span textSize="7" textColor="grey" aria-hidden="true">
      {count}
    </Span>
  );
}

// A choice's name with its count, for a screen reader, which the number at
// the row's far end doesn't reach.
const counted = (option: FacetOption) =>
  option.count === undefined ? undefined : `${option.label}, ${option.count}`;

function Choices({
  facet,
  value,
  onChange,
  name,
}: {
  facet: ChecksFacet<never> | ChoiceFacet<never>;
  value: FilterValue;
  onChange: (value: FilterValue) => void;
  name: string;
}) {
  const [all, setAll] = useState(false);
  const first = facet.kind === 'checks' ? facet.showFirst : undefined;
  const ticked = Array.isArray(value) ? (value as string[]) : [];
  // A ticked choice never folds away, so nothing in force is out of sight.
  const shown =
    first === undefined || all
      ? facet.options
      : facet.options.filter(
          (option, index) => index < first || ticked.includes(option.value)
        );
  const folded = facet.options.length - shown.length;
  return (
    <Stack gap="1">
      {shown.map(option => (
        <Flex
          key={option.value}
          justifyContent="space-between"
          alignItems="center"
          gap="1.5"
        >
          {facet.kind === 'checks' ? (
            <Checkbox
              name={name}
              value={option.value}
              aria-label={counted(option)}
              checked={ticked.includes(option.value)}
              onChange={event =>
                onChange(
                  event.target.checked
                    ? [...ticked, option.value]
                    : ticked.filter(v => v !== option.value)
                )
              }
            >
              {option.label}
            </Checkbox>
          ) : (
            <Radio
              name={name}
              value={option.value}
              aria-label={counted(option)}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            >
              {option.label}
            </Radio>
          )}
          <Count count={option.count} />
        </Flex>
      ))}
      {first !== undefined && (folded > 0 || all) && (
        <Block mb="0">
          <Button
            type="button"
            color="ghost"
            size="small"
            px="0"
            aria-expanded={all}
            onClick={() => setAll(!all)}
          >
            {all ? 'Show fewer' : `Show ${folded} more`}
          </Button>
        </Block>
      )}
    </Stack>
  );
}

export interface FacetControlProps {
  facet: AnyFacet;
  value: FilterValue;
  onChange: (value: FilterValue) => void;
  /** Keeps this copy's names apart from another's on the page. */
  scope?: string;
}

/** One facet's control, with no heading: what its kind names. */
export function FacetControl({
  facet,
  value,
  onChange,
  scope = '',
}: FacetControlProps) {
  const name = `${scope}${facet.id}`;
  switch (facet.kind) {
    case 'checks':
    case 'radios':
      return (
        <Choices facet={facet} value={value} onChange={onChange} name={name} />
      );
    case 'cards': {
      const ticked = value as string[];
      return (
        <Grid isFixed fixedCols={2} gap="1">
          {facet.options.map(option => (
            <CheckboxCard
              key={option.value}
              name={name}
              value={option.value}
              color="primary"
              hasIndicator={false}
              checked={ticked.includes(option.value)}
              onChange={event =>
                onChange(
                  event.target.checked
                    ? [...ticked, option.value]
                    : ticked.filter(v => v !== option.value)
                )
              }
              title={
                option.icon ? (
                  <IconText iconProps={{ name: option.icon }}>
                    {option.label}
                  </IconText>
                ) : (
                  option.label
                )
              }
            />
          ))}
        </Grid>
      );
    }
    case 'select':
      return (
        <Select
          name={name}
          aria-label={facet.title}
          iconLeftName={facet.icon}
          value={value as string}
          onChange={event => onChange(event.target.value)}
          isFullwidth
        >
          {facet.options.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      );
    case 'segmented':
      return (
        <SegmentedControl
          aria-label={facet.title}
          color="primary"
          value={value as string}
          onChange={onChange}
        >
          {facet.options.map(option => (
            <SegmentedControl.Segment key={option.value} value={option.value}>
              {option.icon && <Icon name={option.icon} />}
              <Span>{option.label}</Span>
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      );
    case 'switch':
      return (
        <>
          <Switch
            name={name}
            isRounded
            color="primary"
            checked={value as boolean}
            onChange={event => onChange(event.target.checked)}
          >
            {facet.label}
          </Switch>
          {facet.help && (
            <Paragraph textSize="7" textColor="grey" mt="1">
              {facet.help}
            </Paragraph>
          )}
        </>
      );
    case 'range': {
      const shared = {
        min: facet.min,
        max: facet.max,
        step: facet.step,
        color: 'primary' as const,
      };
      const slider = facet.range ? (
        <Slider
          {...shared}
          range
          nameLow={`${name}-from`}
          nameHigh={`${name}-to`}
          ariaLabel={[`${facet.title}, from`, `${facet.title}, to`]}
          getAriaValueText={facet.formatValue}
          value={value as [number, number]}
          onChange={onChange}
        />
      ) : (
        <Slider
          {...shared}
          name={name}
          ariaLabel={facet.title}
          getAriaValueText={facet.formatValue ?? (at => facet.format(at))}
          value={value as number}
          onChange={onChange}
        />
      );
      return (
        <>
          {slider}
          {facet.marks && (
            <Flex justifyContent="space-between" aria-hidden="true">
              <Span textSize="7" textColor="grey">
                {facet.marks[0]}
              </Span>
              <Span textSize="7" textColor="grey">
                {facet.marks[1]}
              </Span>
            </Flex>
          )}
        </>
      );
    }
  }
}

interface FacetGroupProps {
  facet: AnyFacet;
  values: FilterValues;
  onChange: (values: FilterValues) => void;
  scope?: string;
}

/** One facet under its title, a Fieldset its title is the legend of. */
export function FacetGroup({
  facet,
  values,
  onChange,
  scope,
}: FacetGroupProps) {
  const value = valueOf(facet, values);
  return (
    <Fieldset
      variant="unstyled"
      legendProps={{ className: 'filter-panel-legend' }}
      legend={
        <>
          <Span textWeight="semibold">{facet.title}</Span>
          {facet.kind === 'range' && (
            <Span textSize="7" textWeight="medium" textColor="primary">
              {facet.format(value as number | [number, number])}
            </Span>
          )}
        </>
      }
    >
      <FacetControl
        facet={facet}
        value={value}
        onChange={next => onChange({ ...values, [facet.id]: next })}
        scope={scope}
      />
    </Fieldset>
  );
}

function Groups({
  facets,
  values,
  onChange,
  scope,
}: {
  facets: readonly AnyFacet[];
  values: FilterValues;
  onChange: (values: FilterValues) => void;
  scope: string;
}) {
  return (
    <>
      {facets.map((facet, index) => (
        <Block key={facet.id} mb="0">
          {index > 0 && <Divider my="4" />}
          <FacetGroup
            facet={facet}
            values={values}
            onChange={onChange}
            scope={scope}
          />
        </Block>
      ))}
    </>
  );
}

export interface FiltersButtonProps extends Omit<ButtonProps, 'children'> {
  /** How many filters are in force, shown in a tag and said in its name. */
  count?: number;
  children?: ReactNode;
}

/**
 * The button that opens the filters where they aren't on the page. It takes
 * a Button's props, so a page shows it below a desktop only with
 * `displayDesktop="none"`.
 */
export function FiltersButton({
  count = 0,
  children = 'Filters',
  ...button
}: FiltersButtonProps) {
  return (
    <Button
      type="button"
      aria-haspopup="dialog"
      aria-label={
        count > 0 && typeof children === 'string'
          ? `${children}, ${count} set`
          : undefined
      }
      {...button}
    >
      <Icon name="sliders" />
      <Span>{children}</Span>
      {count > 0 && (
        <Tag color="primary" isRounded ml="2">
          {count}
        </Tag>
      )}
    </Button>
  );
}

export interface ActiveFiltersProps {
  facets: readonly AnyFacet[];
  values: FilterValues;
  onChange: (values: FilterValues) => void;
  /** What the button that clears them all says. */
  clearLabel?: string;
  /** Clears more than the facets, such as a search too. */
  onClear?: () => void;
}

/** The filters in force, each a tag that takes it off, and Clear all. */
export function ActiveFilters({
  facets,
  values,
  onChange,
  clearLabel = 'Clear all',
  onClear,
}: ActiveFiltersProps) {
  const active = activeFilters(facets, values);
  const listRef = useRef<HTMLUListElement>(null);
  const emptyRef = useRef<HTMLDivElement>(null);
  // Which button was pressed, until the page has taken its filter off. The
  // button goes with its tag, so focus moves to the one that takes its
  // place, or to a line that says none are left.
  const pressedRef = useRef<number | null>(null);
  const [emptied, setEmptied] = useState(false);
  const count = active.length;
  useEffect(() => {
    const pressed = pressedRef.current;
    if (pressed === null) return;
    pressedRef.current = null;
    const buttons = listRef.current?.querySelectorAll('button') ?? [];
    const next = buttons[Math.min(pressed, buttons.length - 1)];
    (next ?? emptyRef.current)?.focus();
  }, [count]);
  const press = (index: number) => {
    pressedRef.current = index;
    setEmptied(true);
  };
  if (count === 0) {
    return emptied ? (
      <Flex ref={emptyRef} tabIndex={-1} visibility="sr-only">
        No filters set
      </Flex>
    ) : null;
  }
  return (
    <Flex
      ref={listRef}
      as="ul"
      alignItems="center"
      flexWrap="wrap"
      gap="1"
      aria-label="Filters set"
      // Enter held down presses again, and focus has moved to the next button
      // by then: one press takes off one filter.
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key === 'Enter' && event.repeat) event.preventDefault();
      }}
    >
      {active.map((filter, index) => (
        <li key={filter.key}>
          <Tag
            isRounded
            size="medium"
            backgroundColor="primary"
            backgroundColorShade="soft"
          >
            <Span textColor="primary" colorShade="on-scheme">
              {filter.label}
            </Span>
            <Delete
              size="small"
              aria-label={`Remove ${filter.label}`}
              onClick={() => {
                press(index);
                onChange(filter.without);
              }}
            />
          </Tag>
        </li>
      ))}
      <li>
        <Button
          type="button"
          color="ghost"
          size="small"
          onClick={() => {
            press(count);
            if (onClear) onClear();
            else onChange({});
          }}
        >
          {clearLabel}
        </Button>
      </li>
    </Flex>
  );
}

// A facet in the bar that isn't a row of segments: a button that says what
// is set and opens the control under it.
function BarFacet({
  facet,
  values,
  onChange,
  scope,
}: FacetGroupProps & { scope: string }) {
  const set = isActive(facet, values);
  const labels = activeFilters([facet], values).map(filter => filter.label);
  return (
    <Popover
      ariaLabel={facet.title}
      position="bottom-left"
      trigger={
        <Button
          type="button"
          color={set ? 'primary' : undefined}
          isOutlined={set}
        >
          <Span>
            {set
              ? labels.length > 1
                ? `${facet.title}: ${labels.length}`
                : labels[0]
              : facet.title}
          </Span>
          <Icon name="angle-down" />
        </Button>
      }
    >
      <Popover.Body>
        <FacetGroup
          facet={facet}
          values={values}
          onChange={onChange}
          scope={scope}
        />
      </Popover.Body>
    </Popover>
  );
}

// A facet of segments in the bar, each with its count. On a phone the row
// of segments is a select.
function BarSegments({
  facet,
  values,
  onChange,
  scope,
}: FacetGroupProps & {
  facet: ChoiceFacet<never>;
  scope: string;
}) {
  const value = valueOf(facet, values) as string;
  const set = (next: string) => onChange({ ...values, [facet.id]: next });
  return (
    <>
      <Block mb="0" displayMobile="none">
        <SegmentedControl
          aria-label={facet.title}
          color="primary"
          value={value}
          onChange={set}
        >
          {facet.options.map(option => (
            <SegmentedControl.Segment key={option.value} value={option.value}>
              {option.icon && <Icon name={option.icon} />}
              <Span>{option.label}</Span>
              {option.count !== undefined && (
                <Span ml="1" textColor="inherit" textWeight="normal">
                  {option.count}
                </Span>
              )}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      </Block>
      <Block mb="0" displayTablet="none" flexGrow="1">
        <Select
          name={`${scope}${facet.id}`}
          aria-label={facet.title}
          iconLeftName={facet.icon}
          value={value}
          onChange={event => set(event.target.value)}
          isFullwidth
        >
          {facet.options.map(option => (
            <option key={option.value} value={option.value}>
              {option.count === undefined
                ? option.label
                : `${option.label} (${option.count})`}
            </option>
          ))}
        </Select>
      </Block>
    </>
  );
}

export interface FilterSearch {
  value: string;
  onChange: (value: string) => void;
  /** What the box searches, which names it. */
  label: string;
  placeholder?: string;
}

export interface FilterPanelProps {
  facets: readonly AnyFacet[];
  values: FilterValues;
  /** Takes every facet's value at once, after any change. */
  onChange: (values: FilterValues) => void;
  /**
   * `column` stands beside the results on a desktop and is a sheet below it.
   * `bar` lies over the results at every width.
   */
  layout?: 'column' | 'bar';
  /** The panel's heading, and the sheet's. */
  title?: string;
  /**
   * In a bar, the facets that sit in the bar itself, by id, in this order.
   * The others wait behind the More filters button. Left out, every facet
   * of segments sits in the bar.
   */
  inline?: readonly string[];
  /**
   * The facets of segments among `inline` that open under a button, as the
   * other kinds do, and keep their segments for the sheet.
   */
  asButton?: readonly string[];
  /** What the bar's button for the rest says. */
  moreLabel?: string;
  /** Whether the sheet is open. Left out, the panel keeps that itself. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** What the sheet's closing button says, such as "Show 38 jobs". */
  showLabel?: ReactNode;
  /** A search box at the bar's far end. */
  search?: FilterSearch;
  /** After the bar's facets, at its far end: a sort, a Save search button. */
  end?: ReactNode;
  /** Before the bar's facets, such as a place to search in. */
  start?: ReactNode;
}

/** A page's filters, as a column with a sheet for small screens, or a bar. */
export function FilterPanel({
  facets,
  values,
  onChange,
  layout = 'column',
  title = 'Filters',
  inline,
  asButton = [],
  moreLabel = 'More filters',
  open,
  onOpenChange,
  showLabel = 'Done',
  search,
  end,
  start,
}: FilterPanelProps) {
  const scopeId = useId();
  const [own, setOwn] = useState(false);
  const isOpen = open ?? own;
  const setOpen = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  const count = activeFilters(facets, values).length;

  const inBar =
    layout === 'bar'
      ? inline
        ? inline.flatMap(id => facets.filter(facet => facet.id === id))
        : facets.filter(facet => facet.kind === 'segmented')
      : [];
  const segments = (facet: AnyFacet): facet is ChoiceFacet<never> =>
    facet.kind === 'segmented' && !asButton.includes(facet.id);
  // The sheet holds every facet but a bar's rows of segments, which stay on
  // the page at every width.
  const inSheet =
    layout === 'bar'
      ? facets.filter(facet => !(segments(facet) && inBar.includes(facet)))
      : facets;
  // A long list of a bar's facets splits into two columns from a tablet up.
  const half = layout === 'bar' && inSheet.length > 3;
  const split = Math.ceil(inSheet.length / 2);
  const sheetCount = activeFilters(inSheet, values).length;

  const sheet = inSheet.length > 0 && (
    <Modal
      type="card"
      portal
      active={isOpen}
      onClose={() => setOpen(false)}
      className={half ? 'filter-panel-wide' : undefined}
      modalCardTitle={
        <IconText iconProps={{ name: 'sliders', textColor: 'primary' }}>
          {layout === 'bar' ? moreLabel : title}
        </IconText>
      }
      modalCardFoot={
        <Flex justifyContent="space-between" gap="1" flexGrow="1">
          <Button
            type="button"
            color="text"
            onClick={() => {
              const next = { ...values };
              for (const facet of inSheet) delete next[facet.id];
              onChange(next);
            }}
          >
            Clear all
          </Button>
          <Button type="button" color="primary" onClick={() => setOpen(false)}>
            {showLabel}
          </Button>
        </Flex>
      }
    >
      {half ? (
        <Columns>
          <Column>
            <Groups
              facets={inSheet.slice(0, split)}
              values={values}
              onChange={onChange}
              scope={`${scopeId}s-`}
            />
          </Column>
          <Column>
            <Groups
              facets={inSheet.slice(split)}
              values={values}
              onChange={onChange}
              scope={`${scopeId}s-`}
            />
          </Column>
        </Columns>
      ) : (
        <Groups
          facets={inSheet}
          values={values}
          onChange={onChange}
          scope={`${scopeId}s-`}
        />
      )}
    </Modal>
  );

  if (layout === 'bar') {
    return (
      <Flex
        role="group"
        aria-label={title}
        alignItems="center"
        flexWrap="wrap"
        gap="1"
      >
        {start}
        {inBar.map(facet =>
          segments(facet) ? (
            <BarSegments
              key={facet.id}
              facet={facet}
              values={values}
              onChange={onChange}
              scope={`${scopeId}b-`}
            />
          ) : (
            <Block key={facet.id} mb="0" displayMobile="none">
              <BarFacet
                facet={facet}
                values={values}
                onChange={onChange}
                scope={`${scopeId}b-`}
              />
            </Block>
          )
        )}
        {inSheet.length > 0 && (
          <FiltersButton count={sheetCount} onClick={() => setOpen(true)}>
            {moreLabel}
          </FiltersButton>
        )}
        {(search || end) && (
          <Flex
            alignItems="center"
            flexWrap="wrap"
            gap="1"
            ml="auto"
            className="filter-panel-end"
          >
            {search && (
              <Input
                type="search"
                className="filter-panel-search"
                aria-label={search.label}
                placeholder={search.placeholder ?? search.label}
                iconLeftName="magnifying-glass"
                value={search.value}
                onChange={event => search.onChange(event.target.value)}
              />
            )}
            {end}
          </Flex>
        )}
        {sheet}
      </Flex>
    );
  }

  return (
    <>
      <Flex
        as="aside"
        flexDirection="column"
        displayTouch="none"
        aria-label={title}
      >
        <Flex justifyContent="space-between" alignItems="center" mb="4">
          <Flex alignItems="center" gap="1">
            <Icon name="sliders" />
            <Title as="h2" textSize="5" mb="0">
              {title}
            </Title>
            {count > 0 && (
              <Tag color="primary" isRounded>
                <Span visibility="sr-only">Set: </Span>
                {count}
              </Tag>
            )}
          </Flex>
          {count > 0 && (
            <Button
              type="button"
              color="ghost"
              size="small"
              onClick={() => onChange({})}
            >
              Clear all
            </Button>
          )}
        </Flex>
        <Groups
          facets={facets}
          values={values}
          onChange={onChange}
          scope={`${scopeId}c-`}
        />
      </Flex>
      {sheet}
    </>
  );
}

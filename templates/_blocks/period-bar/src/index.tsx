// A dashboard page's heading, with the controls that set what every panel
// under it shows: the dates the page covers over its title, the title and a
// line under it, then a period, filters such as a region or a class, and
// actions such as Export. On a phone the filters fold into one Filters
// button, which opens them in a modal and counts those set away from their
// default.
import { useState, type ReactNode } from 'react';
import {
  Badge,
  Block,
  Button,
  Flex,
  Icon,
  Modal,
  Paragraph,
  SegmentedControl,
  Select,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';

export interface PeriodOption {
  value: string;
  label: string;
}

export interface PeriodFilter {
  /** Names the filter, as its select's `name`. */
  id: string;
  /** What it filters, which its select is labelled with. */
  label: string;
  /** A Font Awesome name for the icon inside its select. */
  icon?: string;
  value: string;
  /**
   * The value that filters nothing, such as every region. A filter set to
   * anything else counts on a phone's Filters button, and Reset sets it back.
   */
  defaultValue?: string;
  options: PeriodOption[];
  onChange: (value: string) => void;
}

export interface PeriodBarProps {
  /** The page's title, its `h1`. */
  title: ReactNode;
  /** One line under the title. */
  description?: ReactNode;
  /** The dates the page covers, over the title, such as "Q4 2026 · Oct 1 – Dec 31". */
  range?: ReactNode;
  /** A short tag beside the range, such as "Week 11 of 13". */
  rangeTag?: ReactNode;
  /** The periods a visitor can pick, such as a month, a quarter and a year. */
  periods?: PeriodOption[];
  period?: string;
  onPeriodChange?: (value: string) => void;
  /** What the period control is called to a screen reader. */
  periodLabel?: string;
  /** Selects that narrow every panel, such as a region. */
  filters?: PeriodFilter[];
  /** Buttons at the end, such as Export. */
  actions?: ReactNode;
  /**
   * Sets every filter back to its default in one update, for filters kept
   * together, in one state or the page's address. Left out, Reset calls
   * each filter's `onChange` in turn.
   */
  onReset?: () => void;
}

function FilterSelect({
  filter,
  labelled = false,
}: {
  filter: PeriodFilter;
  labelled?: boolean;
}) {
  return (
    <Select
      name={filter.id}
      label={labelled ? filter.label : undefined}
      aria-label={labelled ? undefined : filter.label}
      iconLeftName={filter.icon}
      value={filter.value}
      onChange={event => filter.onChange(event.target.value)}
      isFullwidth={labelled}
    >
      {filter.options.map(option => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </Select>
  );
}

function PeriodControl({
  periods,
  period,
  onPeriodChange,
  periodLabel,
}: Pick<PeriodBarProps, 'period' | 'onPeriodChange'> &
  Required<Pick<PeriodBarProps, 'periods' | 'periodLabel'>>) {
  // Left without a `period`, the control keeps its own, from the first.
  const value =
    period === undefined
      ? { defaultValue: periods[0].value }
      : { value: period };
  return (
    <SegmentedControl
      aria-label={periodLabel}
      {...value}
      onChange={onPeriodChange}
    >
      {periods.map(option => (
        <SegmentedControl.Segment key={option.value} value={option.value}>
          {option.label}
        </SegmentedControl.Segment>
      ))}
    </SegmentedControl>
  );
}

export function PeriodBar({
  title,
  description,
  range,
  rangeTag,
  periods = [],
  period,
  onPeriodChange,
  periodLabel = 'Period',
  filters = [],
  actions,
  onReset,
}: PeriodBarProps) {
  const [open, setOpen] = useState(false);
  const changed = filters.filter(
    f => f.defaultValue !== undefined && f.value !== f.defaultValue
  ).length;
  const periodControl = periods.length > 0 && (
    <PeriodControl
      periods={periods}
      period={period}
      onPeriodChange={onPeriodChange}
      periodLabel={periodLabel}
    />
  );

  return (
    <Flex
      as="header"
      justifyContent="space-between"
      alignItems="flex-end"
      flexWrap="wrap"
      gap="4"
      mb="5"
    >
      <Block mb="0" flexGrow="1">
        {range && (
          <Flex alignItems="center" flexWrap="wrap" gap="2" mb="1">
            <Icon name="calendar" textColor="grey" size="small" />
            <Span textSize="7" textColor="grey" textWeight="medium">
              {range}
            </Span>
            {rangeTag && (
              <Tag isRounded size="normal">
                {rangeTag}
              </Tag>
            )}
          </Flex>
        )}
        <Title as="h1" textSize="4" mb="1">
          {title}
        </Title>
        {description && <Paragraph textColor="grey">{description}</Paragraph>}
      </Block>
      {(periodControl || filters.length > 0 || actions) && (
        <Flex alignItems="center" flexWrap="wrap" gap="2">
          {periodControl}
          {filters.map(filter => (
            <Block key={filter.id} mb="0" displayMobile="none">
              <FilterSelect filter={filter} />
            </Block>
          ))}
          {filters.length > 0 && (
            <Block mb="0" displayTablet="none">
              <Badge content={changed} color="link" overlap="square">
                <Button
                  type="button"
                  aria-label={
                    changed > 0 ? `Filters, ${changed} set` : undefined
                  }
                  onClick={() => setOpen(true)}
                >
                  <Icon name="sliders" />
                  <Span>Filters</Span>
                </Button>
              </Badge>
            </Block>
          )}
          {actions}
        </Flex>
      )}
      {filters.length > 0 && (
        <Modal
          type="card"
          portal
          active={open}
          onClose={() => setOpen(false)}
          modalCardTitle="Filters"
          modalCardFoot={
            <Flex justifyContent="space-between" gap="2" flexGrow="1">
              <Button
                type="button"
                onClick={
                  onReset ??
                  (() =>
                    filters.forEach(
                      f =>
                        f.defaultValue !== undefined &&
                        f.value !== f.defaultValue &&
                        f.onChange(f.defaultValue)
                    ))
                }
              >
                <Icon name="rotate-left" />
                <Span>Reset</Span>
              </Button>
              <Button
                type="button"
                color="primary"
                onClick={() => setOpen(false)}
              >
                Done
              </Button>
            </Flex>
          }
        >
          {filters.map(filter => (
            <FilterSelect key={filter.id} filter={filter} labelled />
          ))}
        </Modal>
      )}
    </Flex>
  );
}

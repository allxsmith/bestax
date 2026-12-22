import {
  Button,
  Buttons,
  Flex,
  Icon,
  IconButton,
  Select,
  Span,
  Switch,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import { COACHES, TYPES, TYPE_KEYS } from '../content';
import type { TypeKey } from '../types';

export interface Filters {
  type: TypeKey | null;
  coach: string | null;
  hideFull: boolean;
}

/** The week shown, and which of its classes: by type, by coach, by room left. */
export function WeekFilters({
  week,
  weekName,
  onWeek,
  filters,
  onFilters,
}: {
  /** 0 for this week, 1 for the next. */
  week: number;
  weekName: string;
  onWeek: (week: number) => void;
  filters: Filters;
  onFilters: (change: Partial<Filters>) => void;
}) {
  return (
    <>
      <Flex
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap="2"
        mb="4"
      >
        <Flex alignItems="center" flexWrap="wrap" gap="1">
          <IconButton
            icon={<Icon name="chevron-left" />}
            aria-label="This week"
            disabled={week === 0}
            onClick={() => onWeek(0)}
          />
          <Span
            textWeight="semibold"
            textAlign="centered"
            className="yard-week"
            aria-live="polite"
          >
            {weekName}
          </Span>
          <IconButton
            icon={<Icon name="chevron-right" />}
            aria-label="Next week"
            disabled={week === 1}
            onClick={() => onWeek(1)}
          />
        </Flex>
        <Flex alignItems="center" flexWrap="wrap" gap="2">
          <Select
            aria-label="Coach"
            iconLeftName="user"
            value={filters.coach ?? ''}
            onChange={event => onFilters({ coach: event.target.value || null })}
          >
            <option value="">Any coach</option>
            {COACHES.map(coach => (
              <option key={coach.id} value={coach.id}>
                {coach.name}
              </option>
            ))}
          </Select>
          <Switch
            color="primary"
            checked={filters.hideFull}
            onChange={event => onFilters({ hideFull: event.target.checked })}
          >
            Hide full classes
          </Switch>
        </Flex>
      </Flex>
      <Buttons role="group" aria-label="Class types" mb="5">
        <ToggleButton
          id="all-classes"
          size="small"
          isRounded
          color="primary"
          pressed={!filters.type}
          onPressedChange={() => onFilters({ type: null })}
        >
          All classes
        </ToggleButton>
        {TYPE_KEYS.map(key => (
          <ToggleButton
            key={key}
            size="small"
            isRounded
            color="primary"
            pressed={filters.type === key}
            onPressedChange={on => onFilters({ type: on ? key : null })}
          >
            <Icon
              name={TYPES[key].icon}
              size="small"
              textColor={filters.type === key ? undefined : TYPES[key].color}
              colorShade={filters.type === key ? undefined : 'on-scheme'}
            />
            <span>{TYPES[key].name}</span>
          </ToggleButton>
        ))}
      </Buttons>
    </>
  );
}

/** Clears the filters, for a week they leave empty. */
export function ClearFilters({ onClear }: { onClear: () => void }) {
  return (
    <Button onClick={onClear}>
      <Icon name="xmark" />
      <span>Clear the filters</span>
    </Button>
  );
}

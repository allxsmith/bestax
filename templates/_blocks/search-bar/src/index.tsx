// The search a listing site opens with: a few fields side by side, each
// with its icon, and a button. As a card it sits in a hero with its labels
// showing. As a band it lies over the results, and on a phone it folds to
// one line that says what was searched for and opens the fields in a
// dialog.
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import {
  Box,
  Button,
  Column,
  Columns,
  Flex,
  Icon,
  Input,
  Modal,
  Select,
  Span,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';

export interface SearchOption {
  value: string;
  label: string;
}

export interface SearchField {
  /** Names the field: its control's `name`, and its key in what a submit hands over. */
  id: string;
  /** What it asks for. A card shows it over the control; a band names the control with it. */
  label: string;
  /** A Font Awesome name. */
  icon?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  /** Choices, which make the field a select. Left out, it is a text box. */
  options?: SearchOption[];
  /** Suggestions a text box offers as the visitor types. */
  suggestions?: string[];
  /** Its share of the row beside the others. A field with none takes one share. */
  grow?: 1 | 2 | 3;
}

export interface SearchBarProps {
  fields: SearchField[];
  /** Called with each field's value by its id, when the visitor searches. */
  onSearch: (values: Record<string, string>) => void;
  /** What the form is called to a screen reader. */
  label?: string;
  buttonLabel?: string;
  /** `card` for a hero, in a box with its labels showing. `band` over results. */
  variant?: 'card' | 'band';
  /** Over a card's fields, such as tabs for Buy and Rent. */
  head?: ReactNode;
  /** Under a card's fields, such as popular searches. */
  foot?: ReactNode;
  /**
   * A band on a phone: what was searched for and a line under it, on the
   * button that opens the fields. Left out, the phone shows the fields.
   */
  summary?: [title: string, detail: string];
}

const SIZES = { 1: undefined, 2: 'two-fifths', 3: 'half' } as const;

function Fields({
  fields,
  labelled,
  listId,
}: {
  fields: SearchField[];
  labelled: boolean;
  listId: string;
}) {
  return (
    <>
      {fields.map(field => {
        const label = labelled ? (
          <Span
            textSize="7"
            textWeight="semibold"
            textColor="grey"
            textTransform="uppercase"
          >
            {field.label}
          </Span>
        ) : undefined;
        const shared = {
          name: field.id,
          label,
          'aria-label': labelled ? undefined : field.label,
          iconLeftName: field.icon,
          value: field.value,
        };
        return (
          <Column key={field.id} size={SIZES[field.grow ?? 1]}>
            {field.options ? (
              <Select
                {...shared}
                isFullwidth
                onChange={event => field.onChange(event.target.value)}
              >
                {field.options.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            ) : (
              <>
                <Input
                  {...shared}
                  type="search"
                  placeholder={field.placeholder}
                  list={field.suggestions ? `${listId}-${field.id}` : undefined}
                  onChange={event => field.onChange(event.target.value)}
                />
                {field.suggestions && (
                  <datalist id={`${listId}-${field.id}`}>
                    {field.suggestions.map(suggestion => (
                      <option key={suggestion} value={suggestion} />
                    ))}
                  </datalist>
                )}
              </>
            )}
          </Column>
        );
      })}
    </>
  );
}

/** A listing site's search, as a card for a hero or a band over results. */
export function SearchBar({
  fields,
  onSearch,
  label = 'Search',
  buttonLabel = 'Search',
  variant = 'band',
  head,
  foot,
  summary,
}: SearchBarProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const card = variant === 'card';
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setOpen(false);
    onSearch(Object.fromEntries(fields.map(field => [field.id, field.value])));
  };
  const button = (
    // The fields beside it are Fields, with a margin under each, which the
    // button takes too so it sits level with their controls.
    <Button type="submit" color="primary" isFullwidth mb="3">
      <Icon name="magnifying-glass" />
      <Span>{buttonLabel}</Span>
    </Button>
  );
  const row = (
    <Columns mb="0">
      <Fields fields={fields} labelled={card} listId={listId} />
      <Column isNarrow display="flex" alignItems="flex-end">
        {button}
      </Column>
    </Columns>
  );

  if (card) {
    return (
      <Box>
        <form role="search" aria-label={label} onSubmit={submit}>
          {head}
          {row}
          {foot}
        </form>
      </Box>
    );
  }
  if (!summary) {
    return (
      <form role="search" aria-label={label} onSubmit={submit}>
        {row}
      </form>
    );
  }
  return (
    <>
      <Flex displayMobile="none" flexDirection="column">
        <form role="search" aria-label={label} onSubmit={submit}>
          {row}
        </form>
      </Flex>
      <Button
        type="button"
        displayTablet="none"
        isFullwidth
        display="flex"
        justifyContent="flex-start"
        aria-haspopup="dialog"
        aria-label={`${label}: ${summary[0]}, ${summary[1]}. Change`}
        onClick={() => setOpen(true)}
      >
        <Icon name="magnifying-glass" textColor="primary" />
        <Span textAlign="left">
          <Span display="block" textWeight="semibold">
            {summary[0]}
          </Span>
          <Span display="block" textSize="7" textColor="grey">
            {summary[1]}
          </Span>
        </Span>
        <Icon name="pen" size="small" textColor="grey" ml="auto" />
      </Button>
      <Modal
        type="card"
        portal
        active={open}
        onClose={() => setOpen(false)}
        modalCardTitle={label}
      >
        <form role="search" aria-label={label} onSubmit={submit}>
          <Columns>
            <Fields fields={fields} labelled listId={`${listId}-m`} />
            <Column>{button}</Column>
          </Columns>
        </form>
      </Modal>
    </>
  );
}

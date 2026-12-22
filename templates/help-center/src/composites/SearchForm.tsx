import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Button, Control, Field, Input } from '@allxsmith/bestax-bulma';

/**
 * The search that leads to a page of results. Give it the search as its
 * `key`, so it follows an address the reader goes back to.
 */
export function SearchForm({ initial = '' }: { initial?: string }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState(initial);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const words = query.trim();
    if (words) void navigate(`/search?q=${encodeURIComponent(words)}`);
  };
  return (
    <form role="search" onSubmit={submit}>
      <Field hasAddons mb="0">
        <Control isExpanded>
          <Input
            type="search"
            size="medium"
            aria-label="Search help"
            placeholder="Search help, like “carry-on size”"
            iconLeftName="magnifying-glass"
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
        </Control>
        <Control>
          <Button type="submit" color="primary" size="medium">
            Search
          </Button>
        </Control>
      </Field>
    </form>
  );
}

// The query over the lines: its text with a Run button, and a chip for each
// of its terms.
import { useRef, useState } from 'react';
import {
  Block,
  Button,
  Control,
  Field,
  Flex,
  Icon,
  Input,
  Paragraph,
  Span,
  Tag,
  Tags,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { describe, write, type Term } from '../data/query.ts';
import { useLogs } from '../useLogs.tsx';

export function QueryBar() {
  const { query, terms, search } = useLogs();
  const [draft, setDraft] = useState({ text: query, of: query });
  // The boxes, the chips and the Back button change the query too, and the
  // text follows them.
  if (draft.of !== query) setDraft({ text: query, of: query });
  const box = useRef<HTMLInputElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  // The keyboard's place moves on before what holds it goes: to the next
  // chip, or the one before the last, or the query's box.
  const remove = (term: Term) => {
    const buttons = chips.current?.querySelectorAll('button') ?? [];
    const at = terms.indexOf(term);
    if (terms.length === 1) box.current?.focus();
    else buttons[at < terms.length - 1 ? at + 1 : at - 1]?.focus();
    search(terms.filter(other => other !== term));
  };
  return (
    <Block mb="5">
      <form
        role="search"
        onSubmit={event => {
          event.preventDefault();
          search(draft.text.trim());
        }}
      >
        <Field grouped mb="2">
          <Control isExpanded iconLeftName="code">
            <Input
              ref={box}
              type="search"
              aria-label="Search the lines"
              aria-describedby="query-help"
              placeholder={'service:search and "slow query"'}
              fontFamily="monospace"
              autoCapitalize="off"
              autoComplete="off"
              spellCheck={false}
              value={draft.text}
              onChange={event =>
                setDraft({ text: event.target.value, of: query })
              }
            />
          </Control>
          <Control>
            <Button type="submit" color="primary">
              <Icon name="play" />
              <Span>Run</Span>
            </Button>
          </Control>
        </Field>
      </form>
      <Paragraph id="query-help" textSize="7" textColor="grey" mb="2">
        A field and its values, such as level:error,warn, and words in quotes.
        Lines match all of them.
      </Paragraph>
      {terms.length > 0 && (
        <Flex ref={chips} flexWrap="wrap" alignItems="center" gap="2">
          {terms.map(term => (
            <Tags
              key={write([term])}
              hasAddons
              display="flex"
              flexWrap="nowrap"
              alignItems="stretch"
              mb="0"
            >
              <PaleTag
                color="link"
                py="1"
                // A long one wraps, where a phone would cut it.
                style={{
                  height: 'auto',
                  minHeight: '2em',
                  whiteSpace: 'normal',
                  overflowWrap: 'anywhere',
                }}
              >
                {describe(term)}
              </PaleTag>
              <Tag
                isDelete
                flexShrink="0"
                aria-label={`Remove: ${describe(term)}`}
                onDelete={() => remove(term)}
                style={{ height: 'auto', minHeight: '2em' }}
              />
            </Tags>
          ))}
          <Button
            size="small"
            color="text"
            onClick={() => {
              box.current?.focus();
              search('');
            }}
          >
            Clear all
          </Button>
        </Flex>
      )}
    </Block>
  );
}

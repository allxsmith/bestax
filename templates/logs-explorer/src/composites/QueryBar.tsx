// The query over the lines: its text with a Run button, and a chip for each
// of its terms.
import { useState } from 'react';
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
import { describe } from '../data/query.ts';
import { useLogs } from '../useLogs.tsx';

export function QueryBar() {
  const { query, terms, search } = useLogs();
  const [draft, setDraft] = useState({ text: query, of: query });
  // The boxes, the chips and the Back button change the query too, and the
  // text follows them.
  if (draft.of !== query) setDraft({ text: query, of: query });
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
        <Flex flexWrap="wrap" alignItems="center" gap="2">
          {terms.map((term, k) => (
            <Tags key={k} hasAddons mb="0">
              <Tag color="link" isLight>
                {describe(term)}
              </Tag>
              <Tag
                isDelete
                aria-label={`Remove: ${describe(term)}`}
                onDelete={() => search(terms.filter((_, other) => other !== k))}
              />
            </Tags>
          ))}
          <Button size="small" color="text" onClick={() => search('')}>
            Clear all
          </Button>
        </Flex>
      )}
    </Block>
  );
}

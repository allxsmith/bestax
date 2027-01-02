import type { Ref } from 'react';
import { ListItem, Message, UnorderedList } from '@allxsmith/bestax-bulma';

export interface Problem {
  /** The id of the field it's about. */
  field: string;
  text: string;
}

/** What a form needs before it can go, each a link to its field. */
export function Problems({
  problems,
  title,
  ref,
}: {
  problems: Problem[];
  title: string;
  ref: Ref<HTMLDivElement>;
}) {
  return (
    <div ref={ref} tabIndex={-1} role="alert">
      {problems.length > 0 && (
        <Message color="danger" title={title} mb="5">
          <UnorderedList>
            {problems.map(({ field, text }) => (
              <ListItem key={field}>
                <a
                  href={`#${field}`}
                  className="plain-link"
                  onClick={event => {
                    event.preventDefault();
                    document.getElementById(field)?.focus();
                  }}
                >
                  {text}
                </a>
              </ListItem>
            ))}
          </UnorderedList>
        </Message>
      )}
    </div>
  );
}

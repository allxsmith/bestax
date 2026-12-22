import { Fragment } from 'react';
import { Link as RouterLink } from 'react-router';
import { Code, Link } from '@allxsmith/bestax-bulma';

/** `code` between backticks, set as code. */
function WithCode({ text }: { text: string }) {
  return (
    <>
      {text
        .split('`')
        .map((part, at) =>
          at % 2 ? (
            <Code key={at}>{part}</Code>
          ) : (
            <Fragment key={at}>{part}</Fragment>
          )
        )}
    </>
  );
}

/** A page's words, with their links and their code. */
export function Words({ text }: { text: string }) {
  // Split keeps each link's words and its address, so they come in threes.
  const parts = text.split(/\[([^\]]+)\]\(([^)]+)\)/);
  return (
    <>
      {parts.map((part, at) => {
        if (at % 3 === 0) return <WithCode key={at} text={part} />;
        if (at % 3 === 2) return null;
        return (
          <Link key={at} as={RouterLink} to={parts[at + 1]}>
            <WithCode text={part} />
          </Link>
        );
      })}
    </>
  );
}

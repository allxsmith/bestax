/*
 * What the homepage chat demo says. Each starter prompt has its reply, written
 * to show what Markdown renders as it streams: a heading, a code block and a
 * list, a table, an ordered list. Anything else a visitor types gets
 * `OTHER_REPLY`, since the demo answers from a script.
 */

export const STARTERS = [
  {
    prompt: 'How do I debounce a search box?',
    reply: `## Debouncing a search box

Wait until the typing stops, then search:

~~~ts
function debounce(run: () => void, ms: number) {
  let timer: ReturnType<typeof setTimeout>;
  return () => {
    clearTimeout(timer);
    timer = setTimeout(run, ms);
  };
}
~~~

- Pick a delay that feels **quick** but skips most keystrokes
- Clear the timer when the component _unmounts_`,
  },
  {
    prompt: 'Columns or grid for cards?',
    reply: `Both come with Bulma, and they suit different layouts:

| Aspect | Columns | Grid |
| --- | --- | --- |
| Built on | Flexbox | CSS Grid |
| Suits | A row of sized columns | Many cards that wrap |
| In bestax | \`Columns\`, \`Column\` | \`Grid\`, \`Cell\` |

For a page of cards, reach for **Grid**: it wraps them onto new rows for you.`,
  },
  {
    prompt: 'What makes a form accessible?',
    reply: `Start with these four:

1. Give every field a visible **label**
2. Put help and errors next to the field, tied to it with \`aria-describedby\`
3. Say what went wrong, and how to fix it
4. Keep the tab order the same as the reading order

In bestax, \`Input\` takes a \`label\` and a \`message\`, and ties both to the field for you.`,
  },
];

export const OTHER_REPLY = `This demo answers from a script, so it only knows the questions below.

In your app, \`useChat\` sends what you type to your own server route, which holds the API key. [The AI kit guide](/docs/guides/library/ai) shows how.`;

/** The scripted reply to a question. */
export function replyTo(question) {
  return (
    STARTERS.find(starter => starter.prompt === question)?.reply ?? OTHER_REPLY
  );
}

# AI agent control room

A control room for a small shop's AI agents, from Clackbox, an invented app. Marlpit Seeds, an
invented seed shop, runs ten of them: one pays refunds, one matches supplier bills, one writes the
newsletter. Whoever looks after them has one question all day, who needs me and how long have I got,
and the front page answers it. It's built with [bestax](https://bestax.io), React components for
Bulma v1, with bestax-charts for its charts and bestax-forms for its forms.

- **The line:** every agent is a train on its own track, with a wagon for each step it has finished.
  A signal at danger is a question waiting for you, and the green is how far the line is clear with
  nothing new to answer. On a phone the line stands up as a list of what comes next.
- **Waiting for you:** each question with what there is to go by, such as the customer's letter, what
  the agent checked, the money and what it will send. Say yes, say no, allow less or change the
  wording, and take it back if you change your mind. Questions still to come can be answered early.
- **A run:** each step, what it cost, and what its tool gave back. An agent that's stuck says what it
  could do next.
- **Agents and their levers:** what each may do alone, what it asks about and what it can never do, as
  levers in a signal box. Before you save, it says how often those levers would have stopped it last
  week.
- **Looking back, the log and the house rules:** what you always say yes to, when the agents wait,
  what they cost, who allowed what, and the limits that hold for all of them.

No AI service is running. The morning is scripted, stands still at 10:24 on Tuesday, March 9, 2027,
and changes only as you answer. Loading the page again starts it over. The shop, its people and every
figure are made up.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev agent-control-room`, which writes the project out
with its blocks, installs it and starts it.

## Your own agents

The pages know nothing about where the agents run. They read a `Day` and change it through one small
interface, `AgentService` in `src/agents.ts`, which also holds every type it uses. `src/service.ts`
picks the service, and it's the scripted one in `src/mocks/` until you write your own. Over a server
of yours, it could start like this:

```ts
import type { AgentService, Day } from './agents';

async function call<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api/agents${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`The server said ${response.status}`);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const service: AgentService = {
  list: () => call('/day'),
  watch(onChange) {
    // The server sends the whole day each time something changes.
    const events = new EventSource('/api/agents/watch');
    events.onmessage = ({ data }) => onChange(JSON.parse(data) as Day);
    return () => events.close();
  },
  run: id => call(`/${id}/run`),
  history: () => call('/history'),
  answer: (id, answer) => call(`/${id}/answer`, answer),
  undo: id => call(`/${id}/undo`, {}),
  stop: id => call(`/${id}/stop`, {}),
  retry: id => call(`/${id}/retry`, {}),
  pause: (id, isPaused) => call(`/${id}/pause`, { isPaused }),
  hold: isHeld => call('/hold', { isHeld }),
  save: (id, setup) => call('/save', { id, setup }),
  saveRules: rules => call('/rules', rules),
};
```

- Times are minutes after midnight, and money is whole cents. `src/write.ts` writes both out.
- `src/reading.ts` works out everything the pages say, such as the headline, how long the line is
  clear and how often the levers would have stopped an agent. None of it is typed in, so the pages
  agree with each other.
- A change that fails should reject. The page then says nothing was changed.
- The levers are only as good as your server. Check each one there before an agent acts, along with
  who is asking, since anyone can change what a browser sends. The same goes for the second yes on a
  big payment and for who takes over when you're away: the pages keep those settings, and your
  server acts on them.

The colors are in `src/index.css`, in Bulma's variables and a few of the template's own, for a light
page and a dark one.

## Images

The favicon and the mark beside the name are hand-written SVG. The signal box, the trains, the
signals and the levers were drawn for this template as SVG in `src/composites/`. Nothing was traced,
and no real railway, company or AI product is shown. `image-provenance.json` records the favicon. The
charts are drawn by bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.

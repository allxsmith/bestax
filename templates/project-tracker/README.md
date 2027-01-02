# Project tracker

A project tracker for a small team, from Tallshelf, an invented app. The Garrow Quay Museum, an
invented museum, has six people building an exhibition called Nine Boats. On Monday morning they
have two questions, will it all fit and what do I do first, and the front page answers both. It's
built with [bestax](https://bestax.io), React components for Bulma v1, with bestax-charts for its
chart and bestax-forms for its form.

- **The shelf:** two weeks of work is one shelf, and each thing to do is a book as wide as the days
  it takes. Color fills a book as the work gets done, the bookend stands where the team's days run
  out, and what doesn't fit is stacked on a stool. Cords tie a book to the one it waits for. On a
  phone the shelf stands up as one tall pile.
- **Piles:** the same work by where it stands. A pile's height is days, not cards. Drag a book to
  another pile, or press M and move it with the arrow keys.
- **List, timeline and calendar:** the same work again as a table with views you can save, as bars
  across the weeks, and on the days it's due.
- **One thing:** it opens as a book, with what it is and what it's tied to on the left, and the talk
  and its history on the right.
- **Next shelf, my work and how it's going:** what to plan next and the room for it, one person's
  day, and the work done against an even pace.
- **Find or add:** one box. Type "Varnish the oars 2 days Tobiah by Jun 2" and it's planned.

The board stands still at 9:40 on Monday, May 17, 2027, and changes only as you change it. Loading
the page again starts it over. With the network off, each page says its change didn't go through, as
it would over a server. The museum, its people and every figure are made up.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev project-tracker`, which writes the project out
with its blocks, installs it and starts it.

## Your own board

The pages know nothing about where the work is kept. They read a `Board` and change it through one
small interface, `BoardService` in `src/board.ts`, which also holds every type it uses.
`src/service.ts` picks the service, and it's the one in `src/mocks/` until you write your own. Over a
server of yours, it could start like this:

```ts
import type { Board, BoardService } from './board';

async function call<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api/board${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`The server said ${response.status}`);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const service: BoardService = {
  list: () => call('/'),
  watch(onChange) {
    // The server sends the whole board each time something changes.
    const events = new EventSource('/api/board/watch');
    events.onmessage = ({ data }) => onChange(JSON.parse(data) as Board);
    return () => events.close();
  },
  story: n => call(`/${n}`),
  save: draft => call('/save', draft),
  move: (things, to) => call('/move', { things, to }),
  finishDay: n => call(`/${n}/day`, {}),
  tick: (n, step, isDone) => call(`/${n}/tick`, { step, isDone }),
  async say(n, text, file) {
    const body = new FormData();
    body.set('text', text);
    if (file) body.set('file', file);
    const response = await fetch(`/api/board/${n}/say`, {
      method: 'POST',
      body,
    });
    if (!response.ok) throw new Error(`The server said ${response.status}`);
  },
};
```

- The server raises a board's `revision` with each change, and the pages keep the higher one.
- A day is written `2027-05-17`, and a size is whole working days. `src/write.ts` writes both out.
- `src/reading.ts` works out everything the pages say, such as what fits, who has too much and how
  far behind the work is. None of it is typed in, so the pages agree with each other.
- A person's `days` are the ones they have in a two-week shelf. Give somebody on holiday fewer.
- A change that fails should reject. The page then says nothing was changed.
- Check on your server who may change what, since anyone can change what a browser sends. The demo
  keeps a file's name and never reads the file.

The saved views and the switch for the keys are kept in the browser. The colors are in
`src/index.css`, in Bulma's variables and a few of the template's own, for a light page and a dark
one.

## Images

The favicon and the mark beside the name are hand-written SVG. The shelf, its books, the bookend and
the stool were drawn for this template in `src/composites/`. Nothing was traced, and no real museum
or product is shown. `image-provenance.json` records the favicon. The chart is drawn by
bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.

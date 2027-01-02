# Company portal

The company site of Glazewick, an invented tile maker, for the 164 people who work there. It's built
with [bestax](https://bestax.io), React components for Bulma v1, with its longer forms on
bestax-forms.

- **The floor:** each of the three floors, drawn as it stands right now. Press a desk, a room or a
  person, or move between them with the arrow keys, to see who's there and book what's free. The
  same floor is a list too, in words.
- **People:** a directory you can ask for a name, a job or a subject, a page for each person with
  where they sit, and who works with whom. Anyone can keep their own desk to themselves.
- **Rooms and desks:** pick a time and it says whether everyone you're inviting is free and in the
  building. A desk can be booked for any of the next five
  working days.
- **The rest of the week:** a handbook that answers questions, requests you can follow, time off on a
  calendar with who else is away, pay slips that print on one page, learning, and news for one team
  or for everybody.

The floor, the person and the search you have open stay in the address. Bookings, requests and posts
last until you reload. The company, its people and its news are made up, and so is the day: Tuesday,
June 8, 2027, at 10:20 am.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev company-portal`, which writes the project out
with its blocks, installs it and starts it.

## Your own building

`src/data/floors.ts` has the floors: each room is a rectangle with a color and a place for its name,
and each desk, plant, sofa or kiln a spot on the same grid. The drawing, the buttons over it and the
list all come from there, so a desk you move there moves everywhere. `src/composites/floor-art.tsx`
draws the furniture.

`src/data/people.ts` has the people, `src/data/handbook.ts` the handbook, and the rest of
`src/data` the news, the pay slips and the bookings. What you can do on the site goes through the
functions at the end of `src/data/store.ts`: swap those for calls to your own API. Keep the rule
there that a hidden desk never reaches the page, by leaving the name out on your server.

The colors are in `src/index.css`, in Bulma's variables, with the portal's own and the eight tile
glazes beside them.

## Images

The news pictures and the faces are scenes from the bestax scene library, drawn by code. The floors
and the tile patterns are inline SVGs drawn for this template, and so are the favicon and the mark
in the top bar. `image-provenance.json` records the favicon. The icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.

# Online course

A course's site and the student's side of it, built from nothing with [bestax-bulma](https://bestax.io):
what it teaches and what it costs, enrolling, video lessons with notes and questions, practice sets
that say which step went wrong, a calendar of live classes, and a certificate at the end. Noon Sight,
its teacher, its students and its places are invented. The navigation is real, and so is the
arithmetic.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev online-course`, which writes the project out with
its blocks and scene, installs it and starts it.

## Pages

The course's site:

- `/`, the home page: what the course teaches, how a noon sight works, the parts, the teacher,
  students' words, the plans and the questions.
- `/syllabus`: every lesson, in order, with its length. The free ones open.
- `/enroll` and `/enrolled`: choosing a plan, for yourself or as a gift, then what to do first.
  `?plan=crew` starts the form on a plan and `?gift=1` on a gift.

The student's side:

- `/my-course`: the lesson to go on with, how far along the course is, how close the last sights
  were, and what's coming up.
- `/lessons/:slug`: a lesson. The video keeps its place, and its notes keep their times. Under it are
  the lesson on paper, the transcript, the notes and the questions.
- `/practice` and `/practice/:set`: the sets, then one sight at a time, each step marked with the
  mistake named. `?sight=2` opens one.
- `/schedule`: live classes, open hours, star walks and a new sight every Monday, on a calendar.
  Clicking one opens its details, a seat to save and a file for your own calendar.
  `?event=` and its id opens one from a link.
- `/tables`: the sun's place for every day of a month, and a blank worksheet with
  `?sheet=worksheet`, both to print.
- `/certificate`: a sample until every lesson is done, then the student's own, to print.

It opens as a student eleven lessons in. Enroll to start again as a new one, and use Start the demo
over, in the footer, to go back.

## What's inside

- `src/App.tsx` is the router, React Router in data mode, and `src/Layout.tsx` the two frames: the
  course's site and the student's side.
- `src/content.ts` holds what the site says, and `src/lessons.ts` the parts and their lessons. Swap
  them for your own, or for your API.
- `src/course.ts` is the student's record: lessons done, places in videos, notes, sights and seats.
  It stays in the browser's `localStorage`. Swap it for calls to your API.
- `src/schedule.ts` works out the calendar's events from the date, so there's always something coming
  up. Load yours from your API instead, as moments in time (ISO strings with a `Z` or an offset, made
  into `Date`s), and `EventCalendar` shows them in each visitor's time zone.
- `src/practice.ts` holds the practice sets and marks the answers. `src/sun.ts` works out where the
  sun is, so the tables, the lessons and the answers agree. It's good to about a minute of arc: fine
  for practice, not for the sea.
- `src/blocks/` holds the sections this template shares with others in the bestax template library,
  and `src/composites/` the pieces only this site has, each built from bestax components.
- `src/index.css` holds the few rules the components can't set.
- The charts are from `@allxsmith/bestax-charts`, and the icons are Font Awesome, from its npm
  package.

The videos are stand-ins. `src/composites/Player.tsx` draws a figure against a clock, with the
lesson's words as captions, so there's no file to load. For real ones, put a `video` element where
the drawing is and drive it from the same controls. Enrolling is a demo too: no card is asked for,
nothing is charged, and no seat, question or review leaves the browser.

## Images

The sextant is a scene from the bestax template library, drawn by code as a React component in
`src/scenes/sextant/`. The figures in the lessons are drawn by `src/composites/figures.tsx`. The
favicon is a hand-written SVG. No photo or stock image was used. `image-provenance.json` records
each one.

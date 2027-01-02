## A team with no server: scripted-team

`src/blocks/scripted-team/` makes a team feel present in a demo. Teammates come and go, type, post
and react from a script, whoever suits the channel answers what a visitor posts, and a call written
in advance plays through. It draws only the pause switch and its notice. The app draws the rest.

```tsx
import {
  PauseTeam,
  TeamProvider,
  createTeam,
  marrowby,
} from './blocks/scripted-team';

// Once, outside any component.
const team = createTeam({ script: marrowby, me: 'casey' });

<TeamProvider team={team}>
  <PauseTeam />
  <Channel />
</TeamProvider>;
```

- **`useTeamView()`** gives the messages, who is typing and the people, and changes only when one of
  them does. Its messages are every channel's, thread replies included, so filter by `channel` and
  `thread`. A guest leaves `people` when their window closes, so look a writer's name up in
  `useTeam().script.people`.
- **`typing`** is for the channel's typing line, so nobody answering in a thread is in it.
- **`useTeam()`** gives what a visitor can do: `post`, with any `attachments`, `edit` a message of their own, `setTyping` at
  each key, `setHand`, `react`, `pause`, `play`, and `restart`, which takes the visit back to its
  start in every window.
- **`useCall()`** gives the call as it stands: the lines so far, who speaks and how loudly, the
  shared screen, the hands up, and who is down to sound only. Its `counts` are counted from its
  `people`. It renders several times a second, so read it only in the parts that show the call, and
  keep a line out of a `role="log"` until its `isOver`, or a screen reader reads it again at each
  word.
- **`useTeamTime()`** is the time in the visit, for a clock on the page. `timeIn` writes a time as a
  place's clock shows it.

### The clock

One clock drives all of it. Every visit starts at the script's `start`, and the page is worked out
from the script, the visitors' posts and the time, with no chance in it, so a screenshot or a test
sees the same visit twice. Pass `clock: handClock()` to `createTeam` and move it with
`advance(ms)`.

- **Paused**, nothing moves and nobody types. A visitor can still post, and is answered after Play.
  Content that moves on its own needs a way to stop it, so keep a `PauseTeam` wherever the team
  shows. The browser keeps the choice for the next visit.
- **Out of sight**, the visit waits, so a visitor who comes back has missed nothing. It goes on while
  any window of it is in view.
- **Under reduced motion**, the team still posts, and each spoken line comes whole at one loudness.
  Draw any typing dots still.

### Two windows

Windows of one browser that run the same script share a visit: its clock and its pause, messages,
typing, reactions and raised hands. The second joins the first where it is. Each sends only what its
own visitor did, and works out the team's answers for itself. A window that comes back, after Back or
a route change, joins whichever visit is open. Where a browser blocks this,
`useTeamView().isShared` is false and the window has the team to itself.

### Keeping a visit

The team stores only its pause, so a visit ends with its last window unless the app keeps it. Give
`createTeam` an `onSave`, which hands over the visit as this window's visitor does something and as
they leave, and hand that back as `saved` the next time. Give `saved` as a function that reads it, so
a page the browser brings back with Back reads it again and doesn't undo what another window kept.
Store it at once, in `localStorage` say, since the page may be closing. What it hands over is plain data: what visitors posted, edited and
reacted to, and how far the visit had got. The team's answers are worked out again from the posts, so
an edit never changes one. If the app keeps
something of its own by the visit, such as what was read, let go of it when `getRestarts()` goes up,
which it does in every window.

### A script of your own

A `TeamScript` (`types.ts`) is plain data, and `marrowby.ts` is one: its people, channels, earlier
messages, what happens during the visit, each channel's replies, and the call. A channel's replies
are topics, with the words each listens for, then lines for a question or a remark no topic hears.
Give every channel some of each, in its own voice. A topic with a `thread` is heard only in the
replies to that message, for words that would mean something else in the channel. `inReplies` has a
channel answer each post in the post's own replies, as on a noticeboard.

### Making it real

Keep the shapes and replace `createTeam` with a store on your own server that has the same methods.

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
- **Channels** come from `useTeamView().channels`, which holds the ones visitors made after the
  script's own. Whoever is in a made one answers there as the script's `anywhere` says.
- **`typing`** is for the channel's typing line, so nobody answering in a thread is in it.
- **`decisions`** in the same view is what people confirmed or declined of what a call may have
  decided. The ids are the app's own, and `useTeam().setDecision(id, { state, owner })` settles one
  for every window, or with `null` leaves it undecided again.
- **`useTeam()`** gives what a visitor can do: `post`, with any `attachments`, `edit` a message of their own, `setTyping` at
  each key, `setHand`, `react`, `addChannel`, `pause`, `play`, and `restart`, which takes the visit
  back to its start in every window.
- **`post(channel, text, { quotes })`** answers one spoken line, by its id. It's a message of the
  channel like any other, its `quotes` says what it hangs on, and the team's answer to it hangs there
  too. It can be in a `thread` as well.
- **`post(channel, text, { call })`** types something in a call, by its id. Give it each
  time: without it, the message is the channel's, for everyone in it to read. What is typed in a call,
  a reply to one of its lines, and what is said there too late to be heard are left out of `messages`
  for whoever can't read that call, and so are the answers and replies to them. In a private call
  that's everyone outside it. In any other it's a guest who wasn't asked into it.
- **`useCall()`** gives the call as it stands: the lines so far, who speaks and how loudly, the
  shared screen, the hands up, and who is down to sound only. Its `counts` are counted from its
  `people`. It renders several times a second, so read it only in the parts that show the call, and
  keep a line out of a `role="log"` until its `isOver`, or a screen reader reads it again at each
  word.
- **`useCalls()`** gives every call of the visit so far: the script's own, those a knock opened and
  private ones. One the visitor isn't in and can't read has `canRead: false`, and comes with its
  `members` and its length but no title and no lines. A guest can read only the calls they were asked
  into. Never look those up in the script for a page,
  a notification or anything another window reads.
- **`useTeamTime()`** is the time in the visit, for a clock on the page. `timeIn` writes a time as a
  place's clock shows it.

### Taking part in a call

`useTeam()` has the rest of what a visitor can do there:

- **`setPart(callId, part, who?)`** puts someone in a call as `reading`, `listening` or `talking`,
  and `null` takes them out. `who` is the visitor unless it's given. A call a knock opened ends as
  either of the two leaves.
- **`say(callId, text)`** says a line aloud, as someone talking. A question `post`ed in the call's
  channel while it runs is answered aloud by someone in it, at the next quiet moment: what has been
  said stays where it was, and the lines to come wait.
- **`setHand(isUp, callId)`** raises a hand. Each person carries `handAt`, when theirs went up, apart
  from their part. Whoever the script's `callsOn` names calls on the visitor's first.
- **`knock(ask)`** asks someone for a call, with a reason and a length. They answer as the script's
  `doors` and what they're doing have it: now, in ten minutes, when they knock back, or in writing.
  `answerKnock`, `stopKnock`, and `holdKnock` with `releaseKnocks` for quiet hours, are the
  visitor's own. `useTeamView().knocks` has each with its `state`. A held one doesn't ring and doesn't run out.

### What an app keeps in the visit

Something the team knows nothing of, such as a call a visitor planned, can live in the visit too, so
both windows have it, it's saved with the rest, and `restart` clears it.

- **`useTeam().keep(key, value)`** keeps plain data by a name of the app's own, and `null` lets go of
  it. Keeping the same thing twice changes nothing. `useTeamView().kept` lists what's kept, each with
  whose it is and when.
- **The script's `rules`** say what that comes to. `accepts` is asked about every thing, whether a
  visitor just kept it or it came back from storage or from another window, so check the whole value
  there, and check `who`, so a guest can't keep what only a host may. What it refuses is dropped.
  Without rules nothing is kept.
- **`adds`** gives the calls and the messages that come of it, and **`during`** gives back a live call
  as it goes on after one. Change only what comes after that moment: `push` moves the rest of a call,
  and `putIn` puts a line in at the next quiet moment.
- Every window works the visit out for itself, so keep all three pure: nothing read from a clock, a
  random number or the page, and nothing changed that was handed in.
- **`breaks`** on a call are stretches when everyone in it is somewhere else, as when a big call
  splits into groups. Nobody speaks until one is over, and questions wait for it.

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
typing, reactions, raised hands and the channels they make. The second joins the first where it is. Each sends only what its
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
messages, what happens during the visit, each channel's replies, its calls, the knocks that come to
the visitor's door, and how each teammate answers one (`doors`). A channel's replies
are topics, with the words each listens for, then lines for a question or a remark no topic hears.
Give every channel some of each, in its own voice. A topic with a `thread` is heard only in the
replies to that message, for words that would mean something else in the channel. `inReplies` has a
channel answer each post in the post's own replies, as on a noticeboard.

### Making it real

Keep the shapes and replace `createTeam` with a store on your own server that has the same methods.

# Team chat

Humbrook, an invented place for a team to talk, as the web app a team uses it from. It's built
with [bestax](https://bestax.io), React components for Bulma v1. Marrowby Cycles, an invented
bicycle maker with a workshop on each coast, is in the middle of a launch in it, and they answer
when you write.

- **Needs you:** the questions and decisions that wait on you, answered where they stand with a
  button or in your own words, beside a short note of what each channel did while you were away.
  Every note leads to the message it came from.
- **Channels and people:** a list with what is unread, what names you and what is live, who is
  around, and the time in each workshop. It folds to a rail of icons and drags wider.
- **A conversation:** messages by day, with replies, reactions, files and mentions, a line over
  what is new, and a box that writes markdown. Your own messages can be edited.
- **A call you can read:** what is said in the Haywain launch call stands in the channel as it's
  said, word by word, with who said it and what they showed, and people type into the same feed.
- **Being in a call:** a lobby where you pick how you'll look and come in, to read along, listen or
  talk, then a stage with everyone's drawing, what is shared, captions and the words so far. What
  you ask is answered out loud. It never asks for your camera or your microphone.
- **A knock:** a call opens with a reason and a length. Each answer leads somewhere: now, in ten
  minutes, or in writing. A private call shows who is in it and for how long, and nothing it was
  about.
- **What a call leaves behind:** one entry in its channel, with how long it took, who was there, what
  was decided and who has it. Behind it is the whole record: the words in order, with a list of their
  moments, and replies that hang on one sentence and show in the channel too.
- **Jot, the helper:** it suggests what was decided and what to know if you missed the call, each with
  a link to the sentence it came from. Nothing counts until a person confirms it, and that can be
  taken back. Its notes were written in advance, and the record says so.
- **Replies and people:** a column beside the conversation on a wide window, over it on a tablet,
  and a page of its own on a phone. The width you drag it to is kept.
- **An agenda:** the week's calls by month, week or day, on either workshop's clock, each opening its
  lobby, the call itself or its record. On a phone it's a day at a time.
- **Planning a call:** what it's about, who, how long, in which room and who can read along. Beside
  it is everyone's afternoon and the times that suit them all, in both time zones. What you plan
  stands on the agenda and in its channel, and opens when its time comes.
- **Asking which day suits:** pick a few days, and the answers come in one by one. The day most can
  make is one press from the agenda.
- **A big room:** a stage and an audience of 18. A host brings people up, mutes, ends it, and splits
  the room into groups that come back together by themselves. Or sit in the audience and put your
  hand up. Nobody is unmuted or put on the stage by someone else: they're asked.
- **A noticeboard:** pictures and news for the whole team, with reactions, and replies that arrive
  under each post. It says who will see a post before it goes up.
- **Search:** messages, what was said in calls, files and people in one list, found in other words
  than your own and with a letter wrong, narrowed by person, place and kind. Something said opens
  the call at that sentence.
- **Files and people:** everything shared, in a tree by channel and kind, and who is around, with
  the time where they are. The team sees only that you're around until you choose to say more.
- **Getting around:** a command menu (Ctrl or Cmd with K) over channels, people, what was said
  and what you can do, and a calendar that jumps to any day with messages.
- **Making it yours:** make a channel, with an icon and whoever is on it, who answer there too, and
  invite people by email. Nothing is really sent: the demo shows the emails it would have sent.
- **A phone:** the list as a page, tabs along the bottom with a count of what waits, and buttons
  for a new message and a new call. A call fills the screen.
- **Accounts:** sign up, sign in with a password or a passkey, two-step sign-in and the error
  pages, from the auth kit.

Everyone at Marrowby Cycles is made up, and everything they do is a script in your browser.
Nothing you type is sent anywhere.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev humbrook`, which writes the project out with
its blocks and scenes, installs it and starts it.

Sign in as the demo account, `demo@example.com` with the password `demo1234`, or make an account
of your own. Whoever signs in sits where Casey, who draws the labels, does. The page viewer, the
button on the right edge, lists every page and the demo accounts.

## What is kept

What you post, plan, edit, react to, say, answer and confirm, and the channels you make, are kept in
your browser, by account, with how far the day had got and what you had read, so a reload goes on
from there. The widths you drag, your backdrop and what you let the team see of you are kept too. A
picture you put up is made small first and stays in the browser with the rest. When the browser has
no room for it, the page says so and leaves it out.
A visit in which you wrote nothing isn't kept: the day starts at its start again. "Start the day
again", on the You page, takes away everything you wrote.

`src/data/keep.ts` does the keeping, in the browser's local storage.

## Your own team

The team runs on the scripted-team block, whose hooks (`useTeamView`, `useTeam`, `useCalls`) every
page reads. To put a real team behind it:

1. Give `src/AppLayout.tsx` a team with the same shape, whose `post`, `edit`, `react`,
   `setTyping`, `setPart`, `say`, `setDecision` and `knock` call your server and whose messages arrive over your own socket or event stream.
2. Load the channels and people from your API in place of `src/data/script.ts`, which adds the
   week before the visit (`earlier.ts`) and the direct messages (`direct.ts`) to the block's
   script.
3. Have `addChannel` make the channel on your server, which says who is in it. The invitations go
   through the auth kit, whose README says how to move them to a real backend.
4. Save how far each channel is read, `saveReads` in `src/data/keep.ts`, on the server, so a
   phone and a laptop agree.
5. Have your server mark what waits on someone, in place of the list in `src/data/needs.ts`, write
   the notes in `src/data/catchup.ts`, and search, which `src/data/search.ts` does in the browser
   over what's loaded. `src/composites/useTeamData.ts` is where the pages read all three.
6. Store the pictures people put up, which `src/data/picture.ts` shrinks into the message itself.
7. Keep the agenda on your server: the team's own calls are in `src/data/agenda.ts`, when people are
   busy in `src/data/busy.ts`, and their answers to a poll in `src/data/polls.ts`. What opens a
   planned call and what a host does in the big room are rules in `src/data/rules.ts`, which your
   call service takes over.
8. Check on the server who may read a channel and who may change a message. The app hides what
   isn't yours, and that isn't a check.

Jot's notes are in `src/data/jot.ts`. Have your own service write them in that shape, each with the
id of the sentence it came from, and keep what people confirm (`setDecision`) on your server.

Leave the call out by dropping `useFeedCall` from `src/pages/Conversation.tsx`, or feed it from
your call service's captions.

## Images

The faces and the rooms on the sign-in page are scenes from the bestax scene library, and the
bicycle on the stand, the two labels and the painted cards are in `src/composites/drawings.tsx` and
`src/composites/SentPicture.tsx`, all drawn as code.
The favicon is Humbrook's mark, a hand-written SVG that `image-provenance.json` records. The icons
are Font Awesome's free set, and the type is Hanken Grotesk and Newsreader, under the SIL Open
Font License.

## License

MIT, as `LICENSE` says.

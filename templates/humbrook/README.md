# Team chat

Humbrook, an invented place for a team to talk, as the web app a team uses it from. It's built
with [bestax](https://bestax.io), React components for Bulma v1. Marrowby Cycles, an invented
bicycle maker with a workshop on each coast, is in the middle of a launch in it, and they answer
when you write.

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
- **Getting around:** a command menu (Ctrl or Cmd with K) over channels, people, what was said
  and what you can do, and a calendar that jumps to any day with messages.
- **Making it yours:** make a channel, with an icon and whoever is on it, who answer there too, and
  invite people by email. Nothing is really sent: the demo shows the emails it would have sent.
- **A phone:** the list as a page, tabs along the bottom, and buttons for a new message and a new call.
  A call fills the screen.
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

What you post, edit, react to, say, answer and confirm, and the channels you make, are kept in your browser, by account, with how far the day had
got and what you had read, so a reload goes on from there. The widths you drag and your backdrop are kept too.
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
5. Check on the server who may read a channel and who may change a message. The app hides what
   isn't yours, and that isn't a check.

Jot's notes are in `src/data/jot.ts`. Have your own service write them in that shape, each with the
id of the sentence it came from, and keep what people confirm (`setDecision`) on your server.

Leave the call out by dropping `useFeedCall` from `src/pages/Conversation.tsx`, or feed it from
your call service's captions.

## Images

The faces and the rooms on the sign-in page are scenes from the bestax scene library, and the
bicycle on the stand and the two labels are in `src/composites/drawings.tsx`, all drawn as code.
The favicon is Humbrook's mark, a hand-written SVG that `image-provenance.json` records. The icons
are Font Awesome's free set, and the type is Hanken Grotesk and Newsreader, under the SIL Open
Font License.

## License

MIT, as `LICENSE` says.

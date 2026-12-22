# AI assistant on the web

Skimstone, an invented AI assistant, as its whole site: the public pages that sell it, the way in
and the way to pay, and the chat app itself. It's built with [bestax](https://bestax.io), React
components for Bulma v1, its chat with bestax-ai and its charts with bestax-charts.

- **The public site:** a home page with a prompt box that carries what you type into the app,
  features, plans, the apps, the API, a help center, a changelog, security and the legal pages.
- **A chat:** every reply thinks first. The thinking streams in under a mark that moves, then
  folds to "Thought for 11 seconds" when the answer starts, and opens again when you ask. Replies
  stream in as markdown with a chart, a document or the files they read, and a reply that fails
  partway keeps what arrived and offers to try again.
- **Three models:** Ripple, Current and Headwater, each with a count of messages for the window.
  A chat that has used a model up says when it refills and offers the next one down, and sending
  too fast queues the message behind a countdown.
- **The composer:** files to attach, the model to answer with, and dictation.
- **Finding chats:** a column of chats by day with a search over every word, pinned chats,
  projects with their own instructions and files, and a page of every chat to search, filter,
  archive, export or delete.
- **Sharing:** a link to a snapshot of a chat, with or without your name, the thinking and the
  files, and the page that link opens for someone signed out.
- **The side panel:** a document a reply wrote, as a page to read, as its changes from the
  version before, or whole.
- **Settings:** the theme, accent and reading size, the default model, memory and standing
  instructions, usage, billing and the team, each with its charts.
- **Accounts:** sign up, sign in with a password or a passkey, two-step sign-in and the error
  pages, from the auth kit.

Every person, team, model, price and figure is made up. The chats answer from a script in your
browser, and nothing you type is sent anywhere.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev ai-assistant-web`, which writes the project
out with its blocks and scenes, installs it and starts it.

Sign in as the demo account, `demo@example.com` with the password `demo1234`, or
make an account of your own. The page viewer, the button on the right edge, lists every page and the
demo accounts.

Some chats are set up to show a state: "Outline for the Q4 deck" has used Headwater up, "Pub quiz
questions on rivers" holds a message behind the countdown, "Reply to the landlord about the
boiler" stopped partway, and "Why my sourdough comes out flat" is shared.

## A real model

A chat runs on bestax-ai's `useChat`, in `src/chat/useScriptedChat.ts`, with `scriptedAdapter`
answering from `src/chat/seed.ts`. To answer with a real model:

1. Write a server route that takes the chat's messages and calls your model's API with the key
   it holds. The browser never sees a key: never put one in this app's code, its `.env` files
   or its storage.
2. Swap `scriptedAdapter(...)` for the bestax-ai adapter that speaks your route's format,
   `anthropicAdapter`, `openAIAdapter`, `aiSdkAdapter`, `textAdapter` or `sseAdapter`, with the
   route's path as its `url`. bestax-ai's `useChat` page, "Server Routes", has a route for each.
3. Thinking needs nothing more. It is bestax-ai's reasoning part, which those adapters fill from
   what the model streams, and `src/composites/ThinkingSection.tsx` draws it.
4. Send a chart or a document a reply makes as a data part, `data-chart` or `data-document`, in
   the shapes `src/chat/parts.ts` gives.
5. Map the model picker's choices, in `src/chat/seed.ts`, to the models your route allows, and
   have the route refuse any other. Count each account's messages on the server too: the counts
   here, in `src/chat/store.tsx`, are for show.
6. Give `useChat` an `upload` that stores each attached file and says where it is. Without one a
   file travels inside the message as a `data:` URL, which is why the demo takes 5 MB a file. With
   one, raise `MAX_SIZE` in `src/composites/ChatComposer.tsx` to what your storage takes.

The side panel's Read tab sets a document's words as markdown and nothing else. Nothing a model
writes is run in the page.

## Dictation

The microphone button in `src/composites/ChatComposer.tsx` uses no microphone. It types a fixed
sentence a word at a time, so the demo asks for no permission. To make it real, start your
browser's speech recognition, or record and send the sound to a transcription route of your
own, where that button starts, and write what comes back into the same draft.

## Plans and checkout

Choosing a plan and paying for it are `src/pages/account/`, with the plans and the choice a visitor
carries between the pages in `src/account/plans.ts`. The checkout is a demo. Its card field is the
`test-card-field` block, which takes only made-up test numbers that start `0000` and refuses a real
card number at its first digit, so a whole one is never typed, and nothing typed there leaves the
browser. One test number subscribes, one is declined, and one asks you to confirm first. A real
app swaps the field for its payment provider's own, hosted by the provider, and never handles a
card number itself.

What a person is on comes from one place, `usePaid` in the same file, which the header, the message
caps, Usage and Billing all read. A new account starts on Free. The team's owner pays for everyone
in it, so only an owner opens Billing, and an owner or an admin opens Team, by `requireRole` in
`src/App.tsx`.

## Sharing, memory and the rest

The chats, the shared links, the memories and the project files live in the browser for the visit,
in `src/chat/store.tsx`, `src/visit.tsx` and `src/app/data.ts`, and are gone once the tab is loaded
again. The settings last longer: `src/settings.tsx` keeps them in the browser's local storage, so
they are there on the next visit too. A real app loads
and saves them through its own API there, and serves a shared chat's snapshot from its server,
where the page at `/s/:id` reads it.

## Images

Every picture is drawn for this template as code. The favicon and the receipt a chat reads are
hand-written SVG files, and `image-provenance.json` records both. The product shot, the devices
on the apps page, the pebble and the mark are drawn inline, in `src/composites`. The lake beside
the sign-in form and behind the closing call to action, and the sign-in's key and shield, are
scenes from the bestax scene library. The icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.

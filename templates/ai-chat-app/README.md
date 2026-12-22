# AI chat app

Slatewing, an invented AI coding assistant, as the web app a team uses it from. It's built with
[bestax](https://bestax.io), React components for Bulma v1, and its chat with bestax-ai.

- **Chats:** a column of conversations grouped by day, each with its project and whether a reply
  is being written or waits on you, a search over every chat's words, and the projects.
- **A chat:** replies stream in as markdown, with the steps each took (files read, commands run),
  the code it wrote, and a command it waits on you to approve. A reply that fails partway keeps
  what arrived and offers to try again.
- **The side panel:** each version of a file a reply changed, as its changes or the whole file,
  with a patch to copy or download, a live preview of a component it drafted, and the files it
  touched.
- **The composer:** files to attach, the project a chat reads, and the model to answer with.
- **Settings:** the theme, the default model, the key that sends, the steps under each reply,
  when a command asks first, and an export of every chat.
- **Accounts:** sign up, sign in with a password or a passkey, two-step sign-in and the error
  pages, from the auth kit.

Every person, project, model and line of code is made up. The chats answer from a script in your
browser, and nothing you type is sent anywhere.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev ai-chat-app`, which writes the project out with
its blocks and scene, installs it and starts it.

Sign in as the demo account, `avery.okonjo@example.com` with the password `lantern-harbor-42`, or
make an account of your own. The page viewer, the button on the right edge, lists every page and
the demo accounts.

## A real model

A chat runs on bestax-ai's `useChat`, in `src/chat/useScriptedChat.ts`, with `scriptedAdapter`
answering from `src/chat/seed.ts`. To answer with a real model:

1. Write a server route that takes the chat's messages and calls your model's API with the key
   it holds. The browser never sees a key: never put one in this app's code, its `.env` files
   or its storage.
2. Swap `scriptedAdapter(...)` for the bestax-ai adapter that speaks your route's format,
   `anthropicAdapter`, `openAIAdapter`, `aiSdkAdapter`, `textAdapter` or `sseAdapter`, with the
   route's path as its `url`. bestax-ai's `useChat` page, "Server Routes", has a route for each.
3. Send the steps and the files a reply changes as data parts, `data-steps` and
   `data-file-change`, in the shapes `src/chat/parts.ts` gives, and check any command on the
   server again before you run it.
4. Map the model picker's choices, in `src/chat/seed.ts`, to the models your route allows, and
   have the route refuse any other.
5. Give `useChat` an `upload` that stores each attached file and says where it is. Without one a
   file travels inside the message as a `data:` URL, which is why the demo takes 5 MB a file. With
   one, raise `MAX_SIZE` in `src/composites/ChatComposer.tsx` to what your storage takes.

The side panel's preview shows only components the app builds and registers by name, in
`src/composites/previews.tsx`. It never renders what a model writes. To preview a model's own
code, run it on a sandboxed origin of its own, outside the app.

The chats live in the browser for the visit, in `src/chat/store.tsx`. A real app loads and saves
them through its own API there.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records
it. The sign-in's paper desk is a scene from the bestax scene library, drawn as code, and the
icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.

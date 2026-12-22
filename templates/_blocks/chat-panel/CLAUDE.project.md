`src/blocks/chat-panel/` holds `ChatPanel`, a chat app's side panel for what a reply made, as the
app shell's `aside`. Beside the page, from AppFrame's breakpoint up, it's the frame's aside; on a
phone it slides over the whole screen, with a button back to the chat.

- `files` are the files the chat wrote, each with its `versions`, oldest first: the file before
  the chat changed it, then each version the chat wrote. A file the chat made says `isNew`, and
  its first version is the chat's.
- **Code** shows a version's changes against the one before (`diffLines`), marked as CodeBlock's
  added and removed lines, or the whole file with the changed lines highlighted. The pager moves
  between versions. Copy patch and Download give a unified patch of the version
  (`unifiedPatch`), which `git apply` takes.
- **Preview** shows a component by the name a file's `preview` gives, from `previews`. Register
  only components the app built and imports. It never renders what a model wrote: no `eval`, no
  HTML from a reply, no frame of a reply's markup. To preview a model's own code, run it on a
  sandboxed origin of its own, outside this panel.
- **Files** is a TreeView of the files' folders. Picking a file opens it in Code.
- Code renders as text and is highlighted by the app's `codeHighlighter` on `ConfigProvider`,
  when it gives one.
- The panel's file and tab are its own unless you pass `file` or `tab`, and `open` and `onClose`
  are always yours. An app that keeps the nav column open beside a wide panel folds it on a
  narrower screen, through the app shell's `collapsed`.

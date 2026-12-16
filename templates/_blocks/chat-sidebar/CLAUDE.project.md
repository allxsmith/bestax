`src/blocks/chat-sidebar/` holds `ChatSidebar`, a chat app's list of conversations for an
`AppFrame`'s nav column: the app shell's `navContent`.

- It holds no conversations. Hand it `conversations` (useConvos holds a list), each with where it
  opens, its project, when it last changed and the words to search, and `activeId` for the open
  one. A conversation's `status` says a reply is being written (`writing`) or waits for the user
  (`waiting`), such as a command to approve.
- The list groups by day (`groupByDay`): Today, Yesterday, Earlier this week, Older. Pass `now`
  to count back from a fixed time.
- The search reads each conversation's title and `text`, marks the matches and shows the words
  round the first one (`searchConversations`). It holds its own query unless you pass `query`,
  and the project filter likewise. Ctrl+K or ⌘K takes focus there, opening the column first when
  it's folded or a drawer, and the arrow keys move down the results.
- Folded to the rail, it's the workspace's tile, New chat, and a Menu of icons, each named by its
  tooltip. Search, Projects and Chats open the column again.
- `footer` sits at the foot over Settings, such as a note that the data is made up.
- The current conversation is Menu's active item. Its colors are Menu's own registered variables
  (`--bulma-menu-item-selected-h`, `-s`, `-background-l` and `-color-l`), so a template can
  tint it in its own stylesheet, scoped to its column, without touching Bulma's colors.

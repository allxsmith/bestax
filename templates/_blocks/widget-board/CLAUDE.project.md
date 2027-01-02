# Widgets on a board: widget-board

`src/blocks/widget-board/` holds a board of widgets people move, resize, set, add and take off. A
widget is one file, and the board gives it its heading, its settings form, its place and its error.

## Adding a widget

1. Write a file with `defineWidget`: an `id`, a `name`, a line for the picker, an icon, the `sizes`
   it can take (`small`, `wide`, `tall`, `large`) and the `component` that draws it.
2. Put it in the list the page hands `useWidgetBoard`. That one line adds it to the picker.

- `settings` lists what a person can change, each a `choice`, `toggle`, `number` or `text`. The
  board draws the form, and the component gets the values, typed and already checked.
- A `choice` takes its options as a list, or as a hook that returns one when the list is the app's,
  such as its rooms.
- Write `component: function BinDay({ settings }) { ... }` when it uses hooks, so the lint rule for
  hooks knows it for a component.
- `title` makes the heading from the settings, for a widget that shows one of several things. Its
  second argument has the words of each choice picked, such as a room's name for its id.
  `WidgetCorner` puts something small at the heading's end. `isFull` draws no heading and fills the
  tile, for a picture.
- Draw with bestax components. What a widget draws sits at the foot of its tile, and `mb="auto"`
  moves it to the top.
- Keep an `id` for good, since saved boards hold it. A widget the list no longer has keeps its
  tile, which says so.

## The page around it

- `useWidgetBoard({ widgets, start, saveAs })` holds the board and keeps it in this browser under
  `saveAs`. Keep `widgets` and `start` outside the component. To keep boards on a server, change
  `load` and `keep` in `useWidgetBoard.ts`.
- `WidgetBoard` draws it. `ArrangeButton`, `ArrangeBar`, `WidgetPicker` and `WidgetPickerButton` are
  the rest, for the page to place.
- A board saves an order and a size for each tile, never a column and a row, so one board fits every
  width. It's four columns, then two, by its own width and not the window's.
- Everything a drag does, the arrow keys and the tile's menu do too. Keep all three.
- `--widget-gap` and `--widget-row` on `.widget-board` change the grid, and
  `--widget-bar-background` the bar. Set `--widget-bar-top` on the page's root, to the height of
  anything fixed above the bar, since the tiles read it too.

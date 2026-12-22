## A fund drive's progress: campaign-progress

`src/blocks/campaign-progress/` shows what a drive has raised of its goal.

- `CampaignProgress` takes `title`, `amount` and `goal`. `verb` says what the money has been, such as
  "pledged". `currency` is an ISO code, or `null` to count things, such as trees.
- `facts` are short lines under the bar: donors, days left. The percent joins them, rounded down, so
  only a goal that's met says 100%. A drive past its goal shows the true amount over a full bar.
- `asTag` draws the title as a tag with the percent across from it, for a card in a hero. It's a
  heading all the same, at `level`.
- `layout="wide"` sets the title, the bar and the action side by side. `compact` fits a sidebar.
  `framed={false}` drops the Box.
- `action` is the page's own button. The block takes no money.

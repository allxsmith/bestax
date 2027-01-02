## A call, drawn: live-call

`src/blocks/live-call/` draws a call between people: the room before it, the stage, the row of
controls, and the knock that opens it. It knows nothing of who they are or where the words come
from. The app hands it a `Call` as it stands and draws each person.

```tsx
<div className="live-call">
  <CallHead call={call} place="Haywain launch" readers="Everyone in Haywain launch can read it" />
  <CallStage call={call} people={people} you="casey" said={said} renderPerson={draw} hasCaptions />
  <CallControls call={call} part={part} onPartChange={setPart} … />
</div>
```

- **No camera, no microphone.** A person's tile is whatever `renderPerson` returns, and what
  someone talking types is what they say. Keep it so, or say on the page that it asks.
- **`CallLobby`** comes first: your own tile, three ways in and who can read along. `aside` is the
  place for anything else about getting in, and leaves no gap when it's left out.
- **Three parts:** `reading`, `listening` and `talking`. Every count is counted from `people`, so
  a number and the names beside it can't disagree.
- **The captions are silent** to a screen reader, which would read every line over the page's own
  words. `ReadOut` is a switch, in view once the keyboard gets to it, that reads each line out as
  it ends. Give `said` only lines that are over, and keep it on the page as long as the call is:
  put it beside the stage, not in something a small screen swaps for it.
- **A phone** passes `isCompact`, and gets four tiles at most, whoever speaks and you among them,
  with the rest as names.
- **Draw people with `memo`.** A call renders several times a second, and a person changes only
  with `doing` and their backdrop.
- **`KnockCard`** takes no focus and makes no sound. Say that it came in a live region of the
  app's own, and move the focus only if the card held it. `KnockSlip` is where a knock has got to.
- `--live-call-voice` is the typeface of what is said. Fill the height of the window or a column
  with `.live-call`.

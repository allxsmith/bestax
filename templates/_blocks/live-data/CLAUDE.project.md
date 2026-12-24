## Live numbers: live-data

`src/blocks/live-data/` makes the demo's numbers move. Every figure starts from a seed, so the
first render is the same on every load, and a clock moves it on every few seconds.

- `LiveProvider` holds the clock, near the top of the app. `useLive()` reads its tick count and
  whether it's paused, `useLiveValue` keeps one figure moving and `useLiveSeries` a window of
  values for a chart.
- `useLive().advance()` ticks the clock once by hand, paused or not, as a Refresh button does.
- `LiveToggle` pauses and restarts the clock. Content that changes on its own needs a way to stop
  it, so keep one wherever live numbers show. The browser keeps a pause for the next load, and
  only the switch's: a pause made with `useLive().setPaused` lasts until the page reloads. The
  switch brings the pause back, so an app without one never opens paused because of it. An app
  with `defaultPaused` opens paused every time.
- `seeded(seed)` gives a stream of numbers, and `walk` and `series` turn it into a random walk.
  Take every made-up number from a seed rather than `Math.random`, so a screenshot or a test
  sees the same page twice.
- With a real backend, drop the provider's ticks and load fresh figures instead: the components
  that read `useLive()` keep working with the clock paused.

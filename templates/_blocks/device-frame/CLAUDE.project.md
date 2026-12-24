## An app on a phone: device-frame

`src/blocks/device-frame/` holds `PhoneFrame`, which draws a phone around a screen.

- Build the screen from bestax components at their usual sizes. It's laid out `SCREEN_WIDTH`
  pixels wide and scaled to the frame's `width`, so it looks the same at every size.
- The phone is one picture to a screen reader, named by `label`. Nothing in it takes focus or a
  click, so use it to show an app and never to hold a control a visitor needs.
- To crop a phone at the foot of a panel, give the panel a height and `overflow="hidden"`.
- The case stays dark in both color schemes, and the screen follows the page's.

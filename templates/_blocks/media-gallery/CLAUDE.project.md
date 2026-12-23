## Pictures: media-gallery

`src/blocks/media-gallery/` holds `MediaGallery`: the picture on show in a bestax `Carousel`,
thumbnails that pick it, and a `Lightbox` that opens it full screen.

- Each item gives `alt`, which names its thumbnail and reads in the viewer, and `picture`,
  whatever the page draws: a scene, or an `Image`. `thumb` draws the thumbnail another way, such
  as a closer crop.
- `thumbs="below"` puts the thumbnails in a row of `columns` under the picture at every width.
  `thumbs="side"` puts them in a column beside it from a tablet up, and on a phone the Carousel's
  dots and a swipe stand in for them.
- `badge` sits over the picture's top corner, `count` shows its place over the bottom one, and
  `zoom={false}` takes the full-screen button away.
- The viewer shows an image by its address. An item with a `src` shows that. One without is
  drawn to an SVG file in the browser's memory when the viewer opens (`pictureUrl`), so it shows
  the picture as it is then, such as in the color a visitor picked. That picture has to be one
  `<svg>` that carries its own colors, as a scene is: a CSS variable or `currentColor` reads
  nothing in a file.
- `value` and `onChange` hold the picture on show from outside, so picking an option elsewhere
  on the page can turn the gallery to its picture.
- A page with a layout of its own, such as a wall of pictures, takes the viewer alone:
  `useDrawnViewer(items)` gives `openAt(index)` and the props its `Lightbox` takes. Focus the
  pressed button before `openAt`, so closing the viewer lands back on it in Safari too.

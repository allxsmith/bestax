// A picture from the visitor's own device, made small enough for the browser
// to keep. It never leaves the browser.

/** The longest side it's drawn at, in pixels. */
const LONGEST = 1000;
/** The most it may take as text, in characters. */
const MOST = 180_000;

/** What a canvas gives when it can't make a picture. */
const NOTHING = 'data:,';

/** Whether a picture's name is one a visitor added, which is the picture itself. */
export const isOwnPicture = (picture: string) =>
  picture.startsWith('data:') && picture !== NOTHING;

/** The picture as a small JPEG in a data URL, or nothing if it can't be read. */
export async function shrink(file: File): Promise<string | undefined> {
  const address = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = address;
    await image.decode();
    for (const longest of [LONGEST, LONGEST * 0.7, LONGEST * 0.45]) {
      const scale = Math.min(
        1,
        longest / Math.max(image.naturalWidth, image.naturalHeight)
      );
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) return undefined;
      // A JPEG has no see-through parts, so they're drawn on white.
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.82, 0.6, 0.4]) {
        const made = canvas.toDataURL('image/jpeg', quality);
        if (isOwnPicture(made) && made.length <= MOST) return made;
      }
    }
    return undefined;
  } catch {
    // Not a picture, or a kind this browser doesn't draw.
    return undefined;
  } finally {
    URL.revokeObjectURL(address);
  }
}

---
title: QRCode
sidebar_label: QRCode
description: The `QRCode` component draws a link or other text as a QR code for a phone's camera to read.
keywords:
  - QR code
  - QR
  - barcode
  - two-factor
  - authenticator app
  - otpauth
  - scan
---

# QRCode

## Overview

<!-- bestax:generated overview -->

The `QRCode` component draws a link or other text as a QR code for a phone's camera to read.

<!-- /bestax:generated overview -->

Reach for it to move something from a computer to a phone: a link to open there, an app to
install, or the setup link for an authenticator app. It draws the code itself, as an SVG, with no
other package and no outside service, and renders on the server.

The code is always black on white, on a dark page too, with the white margin of four modules (the
small squares it's made of) that scanners need, so it can go on any background.

:::tip Put the link beside it
Not everyone can point a camera at the screen, and someone already on their phone can't scan it.
Show the same link, or the setup key, as text next to the code.
:::

:::info
Bulma has no QR code, so `QRCode` is a bestax extra. It brings no styles of its own.
:::

---

## Import

<!-- bestax:generated import -->

```tsx
import { QRCode } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Usage

Give it the `value` to encode and a `label` that says what the code is for, with the link beside it.

```tsx live
<>
  <QRCode value="https://bestax.io" label="QR code to open bestax.io" />
  <Paragraph mt="2">
    <Link href="https://bestax.io">bestax.io</Link>
  </Paragraph>
</>
```

### Setting Up an Authenticator App

Two-factor sign-in puts a secret in an `otpauth://` link, which your server makes. Show the secret
beside the code as the setup key, for someone whose authenticator is on the same device. The key
here is a made-up one.

```tsx live
function example() {
  const secret = 'JBSWY3DPEHPK3PXP';
  const link = `otpauth://totp/Example:demo%40example.com?secret=${secret}&issuer=Example`;
  return (
    <Box>
      <Paragraph mb="3">
        Scan this with your authenticator app, or type in the setup key.
      </Paragraph>
      <QRCode
        value={link}
        label="QR code to set up your authenticator app"
        size={220}
      />
      <Block mt="3" display="flex" flexWrap="wrap" alignItems="center" gap="3">
        <Code>{secret}</Code>
        <CopyButton
          value={secret}
          size="small"
          labels={{ copy: 'Copy setup key' }}
        />
      </Block>
    </Box>
  );
}
```

:::warning Treat the value as the secret it holds
Anyone who sees the code can read it. `QRCode` draws it on the page and sends and logs nothing, and
its warnings never repeat the value. Do the same in your app: don't make the code with an image
service, keep the link out of logs, analytics and session recordings, and stop showing it once
setup is done.
:::

### Size

`size` is the width and height in pixels, 168 by default, with the white margin included. Every
module gets the nearest whole number of pixels, which keeps the edges sharp, so the code comes out
near the size you ask rather than exactly at it: a few pixels off for a short link, and up to a
third larger or smaller for a long value.

```tsx live
<>
  <QRCode value="https://bestax.io" label="Small QR code" size={99} mr="4" />
  <QRCode value="https://bestax.io" label="Large QR code" size={264} />
</>
```

A longer value has more modules, so give it a larger `size`. With room for only a pixel a module,
few cameras can read the code, and it warns in development. It keeps its size in a narrow container rather than shrink out of a
camera's reach, so pick one that fits a phone's screen.

### Error Correction

`errorCorrection` sets how much of the code can be dirty, scratched or covered and still scan. A
higher level holds less, so the same value takes more and smaller modules.

| Level | Recovers about | Longest value |
| ----- | -------------- | ------------- |
| `L`   | 7%             | 2,953 bytes   |
| `M`   | 15%            | 2,331 bytes   |
| `Q`   | 25%            | 1,663 bytes   |
| `H`   | 30%            | 1,273 bytes   |

`M` is the default and suits a screen. Go up to `Q` or `H` for something printed that will get
worn.

```tsx live
<>
  <QRCode
    value="https://bestax.io/docs/api/elements/qrcode"
    label="QR code at level L"
    errorCorrection="L"
    mr="4"
  />
  <QRCode
    value="https://bestax.io/docs/api/elements/qrcode"
    label="QR code at level H"
    errorCorrection="H"
  />
</>
```

### A Value That Changes

The code is drawn again for each new value. With an empty value it renders nothing, so it can wait
for one that's still loading. A value too long for any code renders nothing too, rather than take
the page down, and warns in development. The text beside it is what's left then, so keep that
outside the code's own condition, and check the length first if people can type in anything.

```tsx live
function example() {
  const [value, setValue] = useState('https://bestax.io');
  return (
    <>
      <Field label="Link">
        <Input value={value} onChange={e => setValue(e.target.value)} />
      </Field>
      <QRCode value={value} label="QR code for the link above" />
    </>
  );
}
```

### What It Encodes

The text goes in as UTF-8 bytes, so accents, other scripts and emoji work, and an accented letter
or an emoji takes more than one byte of the length above. The format also has denser modes for
values that are all digits, all capitals or Japanese kanji. `QRCode` leaves those out, since a
link can't use them, so such a value makes a somewhat larger code here than in an encoder that
has them. It has no colors to set and no place for a logo in the middle: both make a code harder
to scan.

---

## Accessibility

- **Name:** the code is an `img` named by `label`, or by the element `aria-labelledby` points at.
  The types require one of the two, and a blank one warns in development. Say what the code is
  for, "QR code to set up your authenticator app", not only what it is.
- **An alternative:** the name isn't a way to use the code. Put the link or the setup key beside it
  as text, for a screen reader user, for someone who can't hold up a camera, and for someone
  already on their phone.
- **Color:** black on white in both color schemes, which is the contrast a scanner needs, whatever
  the page's own colors are.
- **Forced colors:** the code keeps its black and white, so it still scans.
- **Not live:** a new value announces nothing on its own.

---

## Related Components

- [`CopyButton`](./copybutton.md): Copies the link or the setup key beside the code.
- [`Link`](./link.md): The same destination, for someone already on the device.
- [`PinInput`](../form/pininput.md): For the code an authenticator app shows next.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing and the rest.

---

## Additional Resources

- [Storybook: QRCode Stories](https://bestax.io/storybook/?path=/story/elements-qrcode--default)
- [DENSO WAVE: about the QR code](https://www.qrcode.com/en/about/)
- [W3C: Complex images](https://www.w3.org/WAI/tutorials/images/complex/)

"QR Code" is a registered trademark of DENSO WAVE INCORPORATED in Japan and other countries.

---

## Props

<!-- bestax:generated props -->

| Prop              | Type                                                   | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------- | ------------------------------------------------------ | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `className`       | `string`                                               | —       | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `value`           | `string`                                               | —       | **Required.** The text the code holds, usually a link. It's encoded as UTF-8, so accents and emoji work, up to 2,953 bytes at `errorCorrection` `L` and 2,331 at the default `M`. Far less scans well from a screen, so keep it short. With an empty value, or one too long for any code, the component renders nothing rather than throw, and too long also warns in development. The code is drawn on the page, so a secret, such as a two-factor setup link, goes to no outside service. Keep it out of your own logs too.                                                                                         |
| `size`            | `number`                                               | `168`   | How wide and tall to draw it in pixels, with the white margin included. It stands in for the `width` and `height` of an `<svg>`, which this doesn't take. Each module, one of the code's small squares, gets the nearest whole number of pixels, so the code comes out near `size` rather than exactly at it: a few pixels off for a short link, and up to a third larger or smaller for a long value, which has many more modules. Give a long value more room. One with too little is drawn at a pixel a module, which few cameras can read, and warns in development. It doesn't shrink to fit a narrow container. |
| `errorCorrection` | `'L'` \| `'M'` \| `'Q'` \| `'H'`                       | `'M'`   | How much of the code can be dirty or covered and still scan: about 7% with `L`, 15% with `M`, 25% with `Q` and 30% with `H`. A higher level holds less and makes smaller modules. `M` suits a screen; go up for print that will get worn.                                                                                                                                                                                                                                                                                                                                                                             |
| `aria-labelledby` | `string`                                               | —       | The id of the element whose text names the code, in place of `label`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `label`           | `string`                                               | —       | What the code is for, such as "QR code to set up your authenticator app". Required, or `aria-labelledby` in its place, since a picture has no text for assistive tech to announce. It isn't shown: put the link or the setup key beside the code as text too, for anyone who can't scan it. A blank one warns in development.                                                                                                                                                                                                                                                                                         |
| `ref`             | `React.Ref<SVGSVGElement>`                             | —       | Ref forwarded to the `<svg>`. It's `null` while there's no code to draw.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `...`             | All standard `<svg>` attributes and Bulma helper props | —       | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

<!-- /bestax:generated props -->

/**
 * Type-level tests for QRCode's required name (#3378): `label`, or
 * `aria-labelledby` in its place. `icon-button.tsx` says why such tests live
 * in this directory.
 */
import React from 'react';
import { QRCode, type QRCodeProps } from '../elements/QRCode';

export const accepted = (
  <>
    <QRCode value="https://bestax.io" label="Open bestax.io" />
    <QRCode value="https://bestax.io" aria-labelledby="heading" />
    <QRCode
      value="https://bestax.io"
      label="Open bestax.io"
      size={240}
      errorCorrection="H"
      className="code"
      m="4"
      data-testid="code"
      ref={React.createRef<SVGSVGElement>()}
    />
  </>
);

export const rejected = (
  <>
    {/* @ts-expect-error a code with no name */}
    <QRCode value="https://bestax.io" />
    {/* @ts-expect-error both names: aria-labelledby would win silently */}
    <QRCode value="https://bestax.io" label="Open" aria-labelledby="heading" />
    {/* @ts-expect-error label is the one way to write a name */}
    <QRCode value="https://bestax.io" aria-label="Open bestax.io" />
    {/* @ts-expect-error nothing to encode */}
    <QRCode label="Open bestax.io" />
    {/* @ts-expect-error the colors are fixed */}
    <QRCode value="https://bestax.io" label="Open" color="primary" />
    {/* @ts-expect-error the size is `size` */}
    <QRCode value="https://bestax.io" label="Open" width={200} />
    {/* @ts-expect-error not one of the levels */}
    <QRCode value="https://bestax.io" label="Open" errorCorrection="high" />
  </>
);

/** A wrapper that takes the props keeps the name requirement. */
const Code = (props: QRCodeProps) => <QRCode {...props} size={240} />;
export const wrapped = (
  <>
    <Code value="https://bestax.io" label="Open bestax.io" />
    {/* @ts-expect-error the wrapper keeps the requirement */}
    <Code value="https://bestax.io" />
  </>
);

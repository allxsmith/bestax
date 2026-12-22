/**
 * A phone around a screen built from real components, for a page that shows
 * an app. The screen is laid out at a phone's own size and scaled to the
 * frame, so Buttons, Tags and Avatars keep their usual sizes inside it at
 * any width. It's a picture: a screen reader hears its name, and nothing in
 * it takes focus or a click.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './device-frame.css';
import type { CSSProperties, ReactNode } from 'react';
import { Flex, Icon, Span } from '@allxsmith/bestax-bulma';

/** The width a screen is laid out at, in pixels, whatever the frame's. */
export const SCREEN_WIDTH = 300;

/** The bezel's share of the frame's width, on each side. */
const BEZEL = 0.036;

export interface PhoneFrameProps {
  /** What the picture shows, such as "Rainpip's list for today". */
  label: string;
  /** The app's screen. It fills the space under the status bar, in a column. */
  children: ReactNode;
  /** The frame's width in pixels. Its height follows from it. */
  width?: number;
  /** The clock in the status bar. */
  time?: string;
  className?: string;
}

export function PhoneFrame({
  label,
  children,
  width = 270,
  time = '9:41',
  className,
}: PhoneFrameProps) {
  const sizes = {
    '--device-frame-width': `${width}px`,
    '--device-frame-bezel': `${Math.round(width * BEZEL)}px`,
    '--device-frame-screen': `${SCREEN_WIDTH}px`,
    '--device-frame-scale':
      (width - 2 * Math.round(width * BEZEL)) / SCREEN_WIDTH,
  } as CSSProperties;
  return (
    <div
      role="img"
      aria-label={label}
      className={['device-frame', className].filter(Boolean).join(' ')}
      style={sizes}
    >
      <div className="device-frame-glass">
        <div className="device-frame-screen" inert>
          <Flex
            justifyContent="space-between"
            alignItems="center"
            px="5"
            flexShrink="0"
            className="device-frame-status"
          >
            <Span textWeight="semibold">{time}</Span>
            <span className="device-frame-island" />
            <Flex gap="1" textSize="7">
              <Icon name="signal" size="small" />
              <Icon name="wifi" size="small" />
              <Icon name="battery-three-quarters" size="small" />
            </Flex>
          </Flex>
          <div className="device-frame-app">{children}</div>
          <span className="device-frame-bar" />
        </div>
      </div>
    </div>
  );
}

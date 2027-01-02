/**
 * The window a browser extension opens from its button in the toolbar.
 *
 * `ToolbarWindow` is the window alone, for the page the extension opens:
 * a `popup.html` beside `index.html`, which this block's vite.config.ts
 * builds too. `isFramed` draws the browser's toolbar over it, for a page that
 * shows people the extension. What is in it works in both.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './toolbar-window.css';
import type { ReactNode } from 'react';
import { Flex, Icon } from '@allxsmith/bestax-bulma';

export interface ToolbarWindowProps {
  /** What the window shows. It scrolls when it's taller than the window. */
  children: ReactNode;
  /** Draws a browser's toolbar over the window, with `mark` as its button. */
  isFramed?: boolean;
  /** The extension's mark, as a small picture. */
  mark?: ReactNode;
  className?: string;
}

export function ToolbarWindow({
  children,
  isFramed = false,
  mark,
  className,
}: ToolbarWindowProps) {
  const window = (
    <div className={['toolbar-window', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
  if (!isFramed) return window;
  return (
    <div className="toolbar-window-frame">
      <Flex
        aria-hidden
        alignItems="center"
        gap="1"
        px="3"
        py="2"
        className="toolbar-window-bar"
      >
        <span className="toolbar-window-address is-flex-grow-1" />
        <Icon name="puzzle-piece" className="toolbar-window-puzzle" />
        {mark && <span className="toolbar-window-button">{mark}</span>}
      </Flex>
      {window}
    </div>
  );
}

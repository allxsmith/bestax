import type { CSSProperties, ReactNode } from 'react';
import { Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from '../blocks/color-scheme';
import { usePalette } from '../palette.ts';
import { shade } from '../scenes/scene-kit';

/** The page or the extension's window, in the visitor's scheme, with the purse's colors. */
export function Surface({ children }: { children: ReactNode }) {
  const { mode } = useColorMode();
  const palette = usePalette();
  const art = {
    '--leather': palette.body[1],
    '--leather-deep': palette.body[2],
    '--stitch': shade(palette.body[0], 0.3),
    '--brass': palette.glow,
    '--bronze': shade(palette.glow, -0.36),
    '--on-leather': '#f3f4e2',
    '--own': palette.body[0],
    '--within': palette.warm,
  } as CSSProperties;
  return (
    <Theme isRoot colorMode={mode}>
      <div className="purslet" style={art}>
        {children}
      </div>
    </Theme>
  );
}

import '@allxsmith/bestax-bulma/bestax.css';
import '@fontsource-variable/bricolage-grotesque/opsz.css';
import '@fontsource-variable/hanken-grotesk';
import '@fontsource-variable/jetbrains-mono';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ToolbarWindow } from './blocks/toolbar-window';
import { PopupApp } from './composites/PopupApp.tsx';
import { Surface } from './composites/Surface.tsx';
import { PurseProvider } from './purse.tsx';
import { wallet } from './wallet/index.ts';

// The window the extension opens from the toolbar, which popup.html loads.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Surface>
      <PurseProvider wallet={wallet}>
        <ToolbarWindow>
          <PopupApp />
        </ToolbarWindow>
      </PurseProvider>
    </Surface>
  </StrictMode>
);

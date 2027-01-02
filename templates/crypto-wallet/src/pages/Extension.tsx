import { useState } from 'react';
import {
  Button,
  Code,
  ListItem,
  OrderedList,
  Paragraph,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { ToolbarWindow } from '../blocks/toolbar-window';
import { Mark } from '../composites/marks.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { PopupApp } from '../composites/PopupApp.tsx';
import { PurseProvider } from '../purse.tsx';
import { createMockWallet } from '../wallet/mock-wallet.ts';

const STEPS = [
  { title: 'Build it', text: <Code>npm run build</Code> },
  {
    title: 'Open your browser’s extensions page',
    text: 'Turn on its developer mode',
  },
  {
    title: 'Load the unpacked extension',
    text: (
      <>
        Pick the <Code>dist</Code> folder
      </>
    ),
  },
];

/** The window itself, working, with a demo wallet of its own. */
function Window() {
  const [wallet] = useState(() => createMockWallet({ isOpen: true }));
  return (
    <PurseProvider wallet={wallet}>
      <PopupApp start="ask" titleAs="p" />
    </PurseProvider>
  );
}

export function Extension() {
  const [round, setRound] = useState(0);
  return (
    <>
      <PageHead title="The same purse, in your toolbar">
        One build makes this site and a browser extension. This is the
        extension’s window, drawn by the same code.
      </PageHead>
      <div className="extension">
        <section aria-label="The extension’s window">
          <ToolbarWindow isFramed mark={<Mark size={24} />}>
            <Window key={round} />
          </ToolbarWindow>
          <Button
            color="ghost"
            size="small"
            onClick={() => setRound(round + 1)}
          >
            Start the window over
          </Button>
        </section>
        <div>
          <Title as="h2">Try it yourself</Title>
          <OrderedList className="steps-list">
            {STEPS.map(({ title, text }) => (
              <ListItem key={title}>
                <Strong>{title}</Strong>
                <div>{text}</div>
              </ListItem>
            ))}
          </OrderedList>
          <div className="facts">
            <Paragraph>
              <Strong>It asks for no permissions.</Strong> It can’t see the
              pages you visit.
            </Paragraph>
            <Paragraph>
              <Strong>It has demo data of its own,</Strong> apart from this
              site’s.
            </Paragraph>
            <Paragraph>
              <Strong>Its request is a made-up one.</Strong> The README shows
              what a real one needs.
            </Paragraph>
          </div>
        </div>
      </div>
    </>
  );
}

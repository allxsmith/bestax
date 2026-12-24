// The demo's own terms and notices. They say what this is, in plain words: a
// template with real customers replaces them with ones a lawyer wrote.
import { FEE_TEXT } from './costs';
import { SEND_FEE_TEXT } from './moves';

export interface LegalPage {
  path: string;
  tab: string;
  title: string;
  lead: string;
  sections: [title: string, text: string][];
}

export const LEGAL: LegalPage[] = [
  {
    path: '/legal/terms',
    tab: 'Terms',
    title: 'Terms of service',
    lead: 'These describe a demo. There is no exchange, no company and no contract behind them.',
    sections: [
      [
        'What Comettrail is',
        "A demo from the bestax template gallery. It looks like an exchange, and it isn't one: no coin here exists, and no money moves.",
      ],
      [
        'What you may do',
        'Open demo accounts, place orders, freeze the card and break things. Reset the data puts the coins, orders and card back.',
      ],
      [
        'What not to type',
        'A password you use anywhere else, a real card or account number, or anything else you would mind losing.',
      ],
      [
        'When it changes',
        'The demo changes whenever the template does, and what you kept in it may go.',
      ],
    ],
  },
  {
    path: '/legal/privacy',
    tab: 'Privacy',
    title: 'Privacy policy',
    lead: 'What you enter stays in your own browser. No server receives it.',
    sections: [
      [
        'What is kept, and where',
        "Your demo accounts, orders and settings, in this browser's storage. Nobody else can open them, and we can't either.",
      ],
      [
        'Messages',
        'The demo sends no email and no text message. Its inbox shows what it would have sent.',
      ],
      [
        'Passkeys',
        "Your device or password manager saves a passkey under this site's address, as it does for any site. You can delete it there at any time.",
      ],
      [
        'Removing it all',
        'Clear this site’s data in your browser. Deleting an account under Security removes that account only, and Reset the data puts the orders, coins and card back to how they started.',
      ],
    ],
  },
  {
    path: '/legal/card',
    tab: 'Card',
    title: 'Card terms',
    lead: 'Terms for cards that are only drawings. Nobody can apply for one that works.',
    sections: [
      [
        'What it spends',
        'Demo dollars. No bank issues it, no shop takes it, and it carries no credit.',
      ],
      [
        'What it pays back',
        'A share of each invented purchase, in the coin you pick, at that day’s invented price: 2% on the Comettrail card, and what Compare the cards says for the other two. A new pick counts from the next purchase on.',
      ],
      [
        'What it costs',
        'Nothing for the Comettrail card and Short Tail, and 6 demo dollars a month for Long Tail. Freezing or replacing one is free.',
      ],
      [
        'If you lose it',
        'Freeze it on the Card page. A frozen card stays frozen until you turn the switch off. Replace the card gives you one with a new number.',
      ],
    ],
  },
  {
    path: '/legal/risk',
    tab: 'Risk',
    title: 'About risk',
    lead: 'Nothing here can gain or lose you money. Real coins can, and this demo says nothing about them.',
    sections: [
      [
        'These prices mean nothing',
        'Each comes from a number picked for the coin. A rise here is not a sign of anything, here or elsewhere.',
      ],
      [
        'None of this is advice',
        'No page here suggests buying, selling or keeping anything real. The words are there to fill a template.',
      ],
      [
        'What a demo leaves out',
        `The only costs here are the ${FEE_TEXT} fee on a trade and the ${SEND_FEE_TEXT} fee for sending a coin out, and every order fills in full at its price. Don't expect either of a real market.`,
      ],
    ],
  },
];

/** A section's address on its page. */
export const sectionId = (title: string) =>
  title.toLowerCase().replace(/[^a-z]+/g, '-');

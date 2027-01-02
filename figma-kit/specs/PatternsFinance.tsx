import FintechKit from '../../templates/_blocks/fintech-kit/preview/App';
import CardDialogs from '../../templates/_blocks/card-dialogs/preview/App';
import PriceHistory from '../../templates/_blocks/price-history/preview/App';
import OrderBook from '../../templates/_blocks/order-book/preview/App';
import OrderTicket from '../../templates/_blocks/order-ticket/preview/App';
import { kit } from 'kit';
import { say, screen } from './_screens';
// this demo sets a purple of its own; in the kit it has the kit's colors
const plain = () => {
  const e = document.getElementById('bestax-bulma-theme-vars');
  if (e) e.textContent = '';
};
const click =
  (...words: string[]) =>
  async (h: Element) => {
    plain();
    for (const w of words) {
      [...h.querySelectorAll('button')]
        .find(
          b => b.textContent!.trim() === w || b.getAttribute('aria-label') === w
        )
        ?.click();
      await new Promise(r => setTimeout(r, 300));
    }
  };
// Each screen is a block's own demo, as bestax.io/templates/blocks shows it. Where the demo talks about the block, the screen says what a site would say.
export default kit({
  name: 'PatternsFinance',
  group: 'Patterns',
  page: 'Finance',
  sets: [],
  screens: [
    screen('Fintech kit', () => <FintechKit />, {
      act: say(
        {
          'Card ••0001. The store keeps this across a reload.':
            'Card ••0001. It pays online, in shops and abroad.',
          'Groceries · Today, 9:41': 'Groceries · Today, 9:41 AM',
          Demo: 'Debit',
          'Demo, no real money': 'Going away?',
          'Every account, card and figure is made up in your browser.':
            'Tell us where and when, so your card works there.',
          'Reset the data': 'Add a trip',
          'fa-flask': 'fa-credit-card,fa-plane',
          'fa-rotate-left': 'fa-plus',
        },
        h => h.querySelector('[aria-label="Demo notice"]')!.remove()
      ),
    }),
    screen('Card dialogs', () => <CardDialogs />, { act: async () => plain() }),
    screen('Card dialogs, limits', () => <CardDialogs />, {
      height: 900,
      act: click('Limits'),
    }),
    screen('Card dialogs, replace the card', () => <CardDialogs />, {
      height: 900,
      act: click('Replace the card'),
    }),
    screen('Card dialogs, travel', () => <CardDialogs />, {
      height: 900,
      act: click('Travel'),
    }),
    screen('Price history', () => <PriceHistory />, {
      act: say({
        'Candles of 15m, with volume':
          'BMTH in DDLR, a candle for every 15 minutes',
        'Invented prices, drawn from a seed.':
          'Prices update every few seconds.',
      }),
    }),
    screen('Order book', () => <OrderBook />),
    screen('Order ticket', () => <OrderTicket />, {
      act: say({
        'Demo, no real money.': 'Good to know.',
        "Orders fill against the demo's own book, and the coins are invented.":
          'A limit order stays open until it fills or you cancel it.',
        'fa-flask': 'fa-circle-info',
      }),
    }),
  ],
});

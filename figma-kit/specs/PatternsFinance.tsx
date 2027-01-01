import FintechKit from '../../templates/_blocks/fintech-kit/preview/App';
import CardDialogs from '../../templates/_blocks/card-dialogs/preview/App';
import PriceHistory from '../../templates/_blocks/price-history/preview/App';
import OrderBook from '../../templates/_blocks/order-book/preview/App';
import OrderTicket from '../../templates/_blocks/order-ticket/preview/App';
import { kit } from 'kit';
import { screen } from './_screens';
// this demo sets a purple of its own; in the kit it has the kit's colors
const plain = () => { const e = document.getElementById('bestax-bulma-theme-vars'); if (e) e.textContent = ''; };
const click = (...words: string[]) => async (h: Element) => { plain(); for (const w of words) { [...h.querySelectorAll('button')].find(b => b.textContent!.trim() === w || b.getAttribute('aria-label') === w)?.click(); await new Promise(r => setTimeout(r, 300)); } };
// Each screen is a block's own demo, whole, as bestax.io/templates/blocks shows it.
export default kit({
  name: 'PatternsFinance', group: 'Patterns', page: 'Finance', sets: [],
  screens: [
    screen("Fintech kit", () => <FintechKit />),
    screen("Card dialogs", () => <CardDialogs />, { act: async () => plain() }),
    screen("Card dialogs, limits", () => <CardDialogs />, { height: 900, act: click("Limits") }),
    screen("Card dialogs, replace the card", () => <CardDialogs />, { height: 900, act: click("Replace the card") }),
    screen("Card dialogs, travel", () => <CardDialogs />, { height: 900, act: click("Travel") }),
    screen("Price history", () => <PriceHistory />),
    screen("Order book", () => <OrderBook />),
    screen("Order ticket", () => <OrderTicket />),
  ],
});

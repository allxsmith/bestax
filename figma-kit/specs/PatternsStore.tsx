import ProductCard from '../../templates/_blocks/product-card/preview/App';
import VariantPicker from '../../templates/_blocks/variant-picker/preview/App';
import MediaGallery from '../../templates/_blocks/media-gallery/preview/App';
import Cart from '../../templates/_blocks/cart/preview/App';
import Checkout from '../../templates/_blocks/checkout/preview/App';
import { cart, fillCart } from '../../templates/_blocks/checkout/preview/shop';
import Reviews from '../../templates/_blocks/reviews/preview/App';
import { ConfigProvider } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { drop, say, screen } from './_screens';
const fill = async (h: Element, from = 0, to = 2) => {
  for (const b of [...h.querySelectorAll('button')]
    .filter(b => b.textContent!.trim() === 'Add')
    .slice(from, to)) {
    b.click();
    await new Promise(r => setTimeout(r, 400));
  }
};
/** The cart is kept from one run to the next, so each one starts with none. */
const empty = async (h: Element) => {
  for (
    let b;
    (b = [...h.querySelectorAll('button')].find(
      b => b.textContent!.trim() === 'Remove'
    ));
  ) {
    b.click();
    await new Promise(r => setTimeout(r, 200));
  }
};
// Each screen is a block's own demo, as bestax.io/templates/blocks shows it. Where the demo talks about the block, the screen says what a site would say.
export default kit({
  name: 'PatternsStore',
  group: 'Patterns',
  page: 'Store',
  sets: [],
  screens: [
    screen('Product card', () => <ProductCard />),
    screen('Variant picker', () => <VariantPicker />),
    screen('Media gallery', () => <MediaGallery />),
    screen('Cart', () => <Cart />, {
      act: say(
        {
          'A demo: nothing is charged and nothing is sent.':
            'Free returns for 30 days.',
        },
        async h => {
          await empty(h);
          await fill(h);
          document.querySelector<HTMLElement>('[aria-label="Close"]')?.click();
          await new Promise(r => setTimeout(r, 500));
        }
      ),
    }),
    screen(
      'Cart, just added',
      () => (
        <div
          data-kit-name="page"
          style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}
        >
          <ConfigProvider portalContainer=".screen">
            <Cart />
          </ConfigProvider>
        </div>
      ),
      {
        height: 900,
        css: '.screen{height:900px;overflow:hidden}',
        act: say(
          {
            'A demo: nothing is charged and nothing is sent.':
              'Free returns for 30 days.',
          },
          async h => {
            await empty(h);
            await fill(h, 0, 3);
          }
        ),
      }
    ),
    screen('Checkout', () => <Checkout />, {
      act: say(
        {
          'Demo, no real orders': 'Order by noon, sent today',
          'Tinker & Kettle is invented. Nothing you type here leaves your browser, and only test card numbers work.':
            'Orders placed before 12 PM leave the shop the same day.',
          'Test cards only': 'Secure payment',
          'fa-flask': 'fa-truck,fa-lock',
          'A demo: placing it charges nothing and sends nothing.':
            'You can change or cancel an order until it ships.',
        },
        async h => {
          cart.clear();
          fillCart();
          await new Promise(r => setTimeout(r, 300));
          drop(h, 'Test numbers', '.box');
        }
      ),
    }),
    screen('Reviews', () => <Reviews />),
  ],
});

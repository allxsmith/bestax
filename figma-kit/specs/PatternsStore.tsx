import ProductCard from '../../templates/_blocks/product-card/preview/App';
import VariantPicker from '../../templates/_blocks/variant-picker/preview/App';
import MediaGallery from '../../templates/_blocks/media-gallery/preview/App';
import Cart from '../../templates/_blocks/cart/preview/App';
import Checkout from '../../templates/_blocks/checkout/preview/App';
import { fillCart } from '../../templates/_blocks/checkout/preview/shop';
import Reviews from '../../templates/_blocks/reviews/preview/App';
import { ConfigProvider } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { screen } from './_screens';
const fill = async (h: Element, from = 0, to = 2) => { for (const b of [...h.querySelectorAll('button')].filter(b => b.textContent!.trim() === 'Add').slice(from, to)) { b.click(); await new Promise(r => setTimeout(r, 400)); } };
// Each screen is a block's own demo, whole, as bestax.io/templates/blocks shows it.
export default kit({
  name: 'PatternsStore', group: 'Patterns', page: 'Store', sets: [],
  screens: [
    screen("Product card", () => <ProductCard />),
    screen("Variant picker", () => <VariantPicker />),
    screen("Media gallery", () => <MediaGallery />),
    screen("Cart", () => <Cart />, { act: async h => { await fill(h); document.querySelector<HTMLElement>('[aria-label="Close"]')?.click(); await new Promise(r => setTimeout(r, 500)); } }),
    screen('Cart, just added', () => <div data-kit-name="page" style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}><ConfigProvider portalContainer=".screen"><Cart /></ConfigProvider></div>, { height: 900, css: '.screen{height:900px;overflow:hidden}', act: h => fill(h, 2, 3) }),
    screen("Checkout", () => <Checkout />, { act: async () => { fillCart(); await new Promise(r => setTimeout(r, 300)); } }),
    screen("Reviews", () => <Reviews />),
  ],
});

import { Block } from '@allxsmith/bestax-bulma';
import { SiteFooter } from '../blocks/site-footer';
import { SHOP } from '../data/store';
import { Brand } from './Brand';

export function Footer() {
  return (
    <Block className="shop-footer" mb="0">
      <SiteFooter
        brand={<Brand />}
        about={SHOP.about}
        columns={[
          {
            title: 'Shop',
            items: [
              { label: 'New in', to: '/shop/new' },
              { label: 'Women', to: '/shop/women' },
              { label: 'Men', to: '/shop/men' },
              { label: 'Accessories', to: '/shop/accessories' },
              { label: 'Sale', to: '/shop/sale' },
              { label: 'Gift cards', to: '/gift-cards' },
            ],
          },
          {
            title: 'Help',
            items: [
              { label: 'Track an order', to: '/track' },
              { label: 'Shipping', to: '/help?topic=Shipping' },
              { label: 'Returns', to: '/help?topic=Returns' },
              { label: 'Sizing', to: '/help?topic=Sizing' },
              { label: 'Repairs', to: '/repairs' },
              { label: 'Contact us', to: '/help#write' },
            ],
          },
          {
            title: 'Hemlark',
            items: [
              { label: 'About us', to: '/about' },
              { label: 'Orders', to: '/account/orders' },
              { label: 'Saved pieces', to: '/saved' },
              { label: 'Security', to: '/account/security' },
              { label: SHOP.email, href: `mailto:${SHOP.email}` },
            ],
          },
        ]}
        copyright={`© 2026 ${SHOP.name}, an invented label. A bestax template.`}
      />
    </Block>
  );
}

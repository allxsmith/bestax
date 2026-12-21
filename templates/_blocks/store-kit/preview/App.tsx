import {
  Box,
  Button,
  Buttons,
  Container,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  Price,
  cartTotals,
  createCartStore,
  formatMoney,
  useCart,
} from './blocks/store-kit';

// An invented stationer's cart, kept under a key of the preview's own.
const cart = createCartStore('store-kit-preview-cart');

const NOTEBOOK = {
  id: 'notebook:grid',
  productId: 'notebook',
  name: 'Grid notebook',
  price: 1450,
  details: ['Grid'],
};

// The kit on its own: a price and a sale price, and a cart that counts up,
// adds up and is still here after a reload.
export default function App() {
  const { lines, count } = useCart(cart);
  const totals = cartTotals(cart.getState(), {
    shipping: 500,
    freeShippingOver: 5000,
  });
  return (
    <Section>
      <Container>
        <Title as="h1" textSize="3" textWeight="bold">
          Store kit
        </Title>
        <Paragraph>
          A price: <Price amount={12800} />
        </Paragraph>
        <Paragraph>
          On sale: <Price amount={7200} was={9600} />
        </Paragraph>
        <Paragraph>
          On a product page: <Price amount={239000} size="large" />
        </Paragraph>
        <Box mt="5">
          <Title as="h2" textSize="5">
            The cart
          </Title>
          <Paragraph data-testid="count">
            {count === 1 ? '1 notebook' : `${count} notebooks`} in the cart
          </Paragraph>
          <Paragraph data-testid="total">
            {formatMoney(totals.subtotal, { cents: 'always' })} and{' '}
            {formatMoney(totals.shipping ?? 0, { cents: 'always' })} shipping
          </Paragraph>
          <Buttons mt="4">
            <Button color="primary" onClick={() => cart.add(NOTEBOOK)}>
              Add a notebook
            </Button>
            <Button
              disabled={lines.length === 0}
              onClick={() => cart.remove(NOTEBOOK.id)}
            >
              Take them out
            </Button>
          </Buttons>
        </Box>
      </Container>
    </Section>
  );
}

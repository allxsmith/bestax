import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Flex,
  Input,
  Paragraph,
  RadioCard,
  Radios,
  Section,
  Strong,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { addressBook, addressesOf } from '../addresses';
import { nextId, repairs, returnable, type Repair } from '../aftercare';
import { api } from '../api';
import { useSession } from '../blocks/auth-kit';
import { OrderSummary } from '../blocks/cart';
import { CheckoutSection } from '../blocks/checkout';
import { ErrorSummary, type FormProblem } from '../blocks/inquiry-form';
import { Crumbs } from '../composites/Crumbs';
import { DisplayTitle } from '../composites/DisplayTitle';
import { linePicture } from '../composites/Pictures';
import { soft } from '../composites/soft';
import { FAULTS } from '../data/repairs';
import { dayWords, daysFrom } from '../data/store';
import { isEmail } from '../forms';
import { findOrder, ordersOf } from '../stores';

const OTHER = 'other';

/** Books a repair, for a piece from an order or one bought anywhere. */
export function RepairBooking() {
  const navigate = useNavigate();
  const user = useSession()?.user;
  const [params] = useSearchParams();
  const from = findOrder(params.get('order') ?? '');
  const orders = from ? [from] : user ? ordersOf(user.email) : [];
  const owned = orders
    .flatMap(order =>
      returnable(order).map(line => ({ key: `${order.id}/${line.id}`, line }))
    )
    // All of one order, or the latest of everything they own.
    .slice(0, from ? undefined : 5);
  const home =
    from?.address ??
    addressesOf(addressBook.get(), user?.email ?? '')[0]?.address;

  const [picked, setPicked] = useState(owned[0]?.key ?? OTHER);
  const [batch, setBatch] = useState('');
  const [fault, setFault] = useState(FAULTS[0]);
  const [text, setText] = useState('');
  const [look, setLook] = useState<Repair['look']>('hide');
  const [email, setEmail] = useState(from?.email ?? user?.email ?? '');
  const [address, setAddress] = useState(
    home ? `${home.street}, ${home.city}, ${home.region} ${home.postal}` : ''
  );
  const [problems, setProblems] = useState<FormProblem[]>([]);
  const [booking, setBooking] = useState(false);
  const wrong = (id: string) => {
    const message = problems.find(each => each.field === id)?.message;
    return {
      id,
      message,
      messageColor: 'danger' as const,
      color: message ? ('danger' as const) : undefined,
      'aria-invalid': message ? true : undefined,
    };
  };
  const line = owned.find(each => each.key === picked)?.line;
  const back = dayWords(daysFrom(new Date(), fault.days));

  const book = (event: FormEvent) => {
    event.preventDefault();
    const found: FormProblem[] = [];
    if (!line && !batch.trim())
      found.push({
        field: 'repair-batch',
        message: 'Give the batch number, or say what the piece is.',
      });
    if (text.trim().length < 5)
      found.push({
        field: 'repair-text',
        message: 'Say where it is and how big, in a few words.',
      });
    if (address.trim().length < 8)
      found.push({
        field: 'repair-address',
        message: 'Enter the address it goes home to.',
      });
    if (!isEmail(email))
      found.push({
        field: 'repair-email',
        message: 'Enter an email like name@example.com.',
      });
    setProblems(found);
    if (found.length > 0) return;
    setBooking(true);
    const held = repairs.get();
    const made: Repair = {
      id: nextId('M', 3107, held),
      bookedAt: new Date().toISOString(),
      email: email.trim(),
      piece: line
        ? `${line.name}, ${line.details?.join(', ') ?? ''}`
        : batch.trim(),
      what: fault.name,
      text: text.trim(),
      look,
      address: address.trim(),
    };
    repairs.set([made, ...held]);
    // The booking stands without its email, as it would in a real store.
    void api
      .question({
        to: made.email,
        subject: `Your repair ${made.id} is booked`,
        text: `Mail us the piece with the prepaid label: ${made.piece}. It should be back with you about ${back}. This is a demo, so nothing is mended.`,
        link: `/repairs/${made.id}`,
      })
      .catch(() => undefined);
    void navigate(`/repairs/${made.id}`);
  };

  return (
    <Section bgColor="scheme-main-bis">
      <Container>
        <Crumbs
          items={[
            { label: 'Repairs', to: '/repairs' },
            { label: 'Book a repair', to: '/repairs/book' },
          ]}
        />
        <DisplayTitle as="h1" textSize="1" mb="5">
          Book a repair
        </DisplayTitle>
        <ErrorSummary problems={problems} />
        <form noValidate onSubmit={book}>
          <Columns isDesktop gap="5">
            <Column>
              <Box>
                <CheckoutSection n={1} title="Which piece?">
                  <Radios
                    name="repair-piece"
                    label="Which piece?"
                    labelProps={{ className: 'is-sr-only' }}
                    value={picked}
                    onChange={setPicked}
                  >
                    <Columns isMultiline gap="3" flexGrow="1">
                      {owned.map(({ key, line: each }) => (
                        <Column key={key} sizeTablet="half">
                          <RadioCard
                            value={key}
                            hasIndicator
                            color="primary"
                            title={each.name}
                            description={
                              <Flex gap="3" alignItems="center" mt="2">
                                <Block mb="0" className="return-picture">
                                  {linePicture(each)}
                                </Block>
                                {each.details?.join(', ')}
                              </Flex>
                            }
                          />
                        </Column>
                      ))}
                      <Column sizeTablet="half">
                        <RadioCard
                          value={OTHER}
                          hasIndicator
                          color="primary"
                          title="Another piece"
                          description="Not in your orders? Give us its batch number."
                        />
                      </Column>
                    </Columns>
                  </Radios>
                  {!line && (
                    <Input
                      label="Batch number, or what it is"
                      placeholder="On the label inside, such as B-0419"
                      {...wrong('repair-batch')}
                      value={batch}
                      onChange={event => setBatch(event.target.value)}
                    />
                  )}
                </CheckoutSection>
                <CheckoutSection n={2} title="What happened to it?">
                  <Buttons role="group" aria-label="What happened to it?">
                    {FAULTS.map(each => {
                      const on = each.name === fault.name;
                      return (
                        <Button
                          key={each.name}
                          type="button"
                          isRounded
                          {...(on ? soft('primary') : undefined)}
                          aria-pressed={on}
                          onClick={() => setFault(each)}
                        >
                          {each.name}
                        </Button>
                      );
                    })}
                  </Buttons>
                  <TextArea
                    label="Where, and how big?"
                    rows={3}
                    placeholder="Left chest pocket, the corner has torn away. About an inch."
                    {...wrong('repair-text')}
                    value={text}
                    onChange={event => setText(event.target.value)}
                  />
                  <Radios
                    name="repair-look"
                    label="How should the mend look?"
                    value={look}
                    onChange={next => setLook(next as Repair['look'])}
                  >
                    <Columns gap="3" flexGrow="1">
                      <Column>
                        <RadioCard
                          value="hide"
                          hasIndicator
                          color="primary"
                          title="Hide it"
                          description="Matched thread, as close as we can"
                        />
                      </Column>
                      <Column>
                        <RadioCard
                          value="show"
                          hasIndicator
                          color="primary"
                          title="Show it off"
                          description="Contrast stitching, our pick of color"
                        />
                      </Column>
                    </Columns>
                  </Radios>
                </CheckoutSection>
                <CheckoutSection n={3} title="Where does it go home to?">
                  <Input
                    label="Address"
                    iconLeftName="location-dot"
                    autoComplete="street-address"
                    {...wrong('repair-address')}
                    value={address}
                    onChange={event => setAddress(event.target.value)}
                  />
                  <Input
                    label="Email, for the label"
                    type="email"
                    iconLeftName="envelope"
                    autoComplete="email"
                    {...wrong('repair-email')}
                    value={email}
                    onChange={event => setEmail(event.target.value)}
                  />
                </CheckoutSection>
              </Box>
            </Column>
            <Column sizeDesktop="4">
              <Block className="stays-in-view">
                <OrderSummary
                  title="Your repair"
                  totalLabel="Back with you"
                  total={<Strong textSize="5">About {back}</Strong>}
                  rows={[
                    {
                      label: `${line?.name ?? 'Your piece'}, ${fault.name.toLowerCase()}`,
                      value: 'Free',
                    },
                    { label: 'Shipping, both ways', value: 'Free' },
                  ]}
                >
                  <Button
                    type="submit"
                    color="primary"
                    size="medium"
                    isFullwidth
                    isLoading={booking}
                    mt="4"
                  >
                    Book it
                  </Button>
                  <Paragraph textSize="7" textColor="grey" mt="3">
                    We email a prepaid label. In this demo it lands in the page
                    viewer’s inbox.
                  </Paragraph>
                </OrderSummary>
              </Block>
            </Column>
          </Columns>
        </form>
      </Container>
    </Section>
  );
}

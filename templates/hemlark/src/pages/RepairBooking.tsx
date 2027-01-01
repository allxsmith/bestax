import { useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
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
import { Form, FormField, FormSubmit, useForm } from '@allxsmith/bestax-forms';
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
import { problemsIn } from '../composites/problemsIn';
import { soft } from '../composites/soft';
import { FAULTS } from '../data/repairs';
import { dayWords, daysFrom } from '../data/store';
import { emailField } from '../forms';
import { findOrder, ordersOf } from '../stores';

const OTHER = 'other';

/** What a repair has to have, with what to say when it doesn't. */
const schema = z
  .object({
    piece: z.string(),
    batch: z.string().trim(),
    fault: z.string(),
    text: z
      .string()
      .trim()
      .min(5, 'Say where it is and how big, in a few words.'),
    look: z.enum(['hide', 'show']),
    address: z.string().trim().min(8, 'Enter the address it goes home to.'),
    email: emailField,
  })
  .superRefine(({ piece, batch }, context) => {
    if (piece !== OTHER || batch) return;
    context.addIssue({
      code: 'custom',
      path: ['batch'],
      message: 'Give the batch number, or say what the piece is.',
    });
  });

/** The fields that can need another look, in the order the form asks. */
const CHECKED = ['batch', 'text', 'address', 'email'] as const;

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

  const form = useForm({
    schema,
    defaultValues: {
      piece: owned[0]?.key ?? OTHER,
      batch: '',
      fault: FAULTS[0].name,
      text: '',
      look: 'hide',
      address: home
        ? `${home.street}, ${home.city}, ${home.region} ${home.postal}`
        : '',
      email: from?.email ?? user?.email ?? '',
    },
    // The summary takes the focus, not the first field.
    shouldFocusError: false,
  });
  const [problems, setProblems] = useState<FormProblem[]>([]);
  const [picked, faultName] = useWatch({
    control: form.control,
    name: ['piece', 'fault'],
  });
  const line = owned.find(each => each.key === picked)?.line;
  const fault = FAULTS.find(each => each.name === faultName) ?? FAULTS[0];
  const back = dayWords(daysFrom(new Date(), fault.days));

  const book = async ({
    batch,
    text,
    look,
    address,
    email,
  }: z.output<typeof schema>) => {
    setProblems([]);
    const held = repairs.get();
    const made: Repair = {
      id: nextId('M', 3107, held),
      bookedAt: new Date().toISOString(),
      email,
      piece: line ? `${line.name}, ${line.details?.join(', ') ?? ''}` : batch,
      what: fault.name,
      text,
      look,
      address,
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
    await navigate(`/repairs/${made.id}`);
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
        <Form
          form={form}
          onSubmit={book}
          onInvalid={errors =>
            setProblems(problemsIn(errors, CHECKED, 'repair-'))
          }
        >
          <Columns isDesktop gap="5">
            <Column>
              <Box>
                <CheckoutSection n={1} title="Which piece?">
                  <Radios
                    bind={form.field('piece')}
                    // A pick clears the batch number's problem, so its box
                    // opens with nothing wrong yet.
                    onChange={() => form.clearErrors('batch')}
                    label="Which piece?"
                    labelProps={{ className: 'is-sr-only' }}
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
                      id="repair-batch"
                      bind={form.field('batch')}
                    />
                  )}
                </CheckoutSection>
                <CheckoutSection n={2} title="What happened to it?">
                  <FormField
                    name="fault"
                    control={form.control}
                    render={({ field: { value, onChange } }) => (
                      <Buttons role="group" aria-label="What happened to it?">
                        {FAULTS.map(each => {
                          const on = each.name === value;
                          return (
                            <Button
                              key={each.name}
                              type="button"
                              isRounded
                              {...(on ? soft('primary') : undefined)}
                              aria-pressed={on}
                              onClick={() => onChange(each.name)}
                            >
                              {each.name}
                            </Button>
                          );
                        })}
                      </Buttons>
                    )}
                  />
                  <TextArea
                    label="Where, and how big?"
                    rows={3}
                    placeholder="Left chest pocket, the corner has torn away. About an inch."
                    id="repair-text"
                    bind={form.field('text')}
                  />
                  <Radios
                    bind={form.field('look')}
                    label="How should the mend look?"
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
                    id="repair-address"
                    bind={form.field('address')}
                  />
                  <Input
                    label="Email, for the label"
                    type="email"
                    iconLeftName="envelope"
                    autoComplete="email"
                    id="repair-email"
                    bind={form.field('email')}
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
                  <FormSubmit
                    // Busy until the next page takes over, so a second press can't send twice.
                    isLoading={form.formState.isSubmitSuccessful}
                    color="primary"
                    size="medium"
                    isFullwidth
                    mt="4"
                  >
                    Book it
                  </FormSubmit>
                  <Paragraph textSize="7" textColor="grey" mt="3">
                    We email a prepaid label. In this demo it lands in the page
                    viewer’s inbox.
                  </Paragraph>
                </OrderSummary>
              </Block>
            </Column>
          </Columns>
        </Form>
      </Container>
    </Section>
  );
}

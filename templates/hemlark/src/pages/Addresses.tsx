import { useState } from 'react';
import { z } from 'zod';
import {
  Block,
  Box,
  Button,
  Buttons,
  Checkbox,
  Column,
  Columns,
  EmptyState,
  Flex,
  Icon,
  Input,
  Modal,
  Paragraph,
  Select,
  Strong,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import {
  addressBook,
  addressesOf,
  removeAddress,
  saveAddress,
  type SavedAddress,
} from '../addresses';
import { useSession } from '../blocks/auth-kit';
import { EMPTY_ADDRESS, US_REGIONS, addressProblems } from '../blocks/checkout';
import { IconTile } from '../blocks/marketing-kit';
import { AccountShell } from '../composites/AccountShell';
import { DisplayTitle } from '../composites/DisplayTitle';
import { focusOn, useFocusAfterRemoval } from '../composites/focus';
import { problemsIn } from '../composites/problemsIn';
import { SoftTag } from '../composites/SoftTag';
import { useSay } from '../composites/useSay';
import { useKept } from '../list';

const FORM = 'address-form';
const TITLE = 'addresses-title';

/** What a saved address has to have. The checkout's own words say what's wrong with its lines. */
const schema = z
  .object({
    name: z.string().trim().min(1, 'Give it a name, such as Home.'),
    firstName: z.string().trim(),
    lastName: z.string().trim(),
    street: z.string().trim(),
    city: z.string().trim(),
    region: z.string(),
    postal: z.string().trim(),
    phone: z.string().trim(),
    asDefault: z.boolean(),
  })
  .superRefine((values, context) => {
    for (const { field = '', message } of addressProblems(values))
      context.addIssue({ code: 'custom', path: [field], message });
  });

/** The fields that can need another look, in the order the form asks. */
const CHECKED = [
  'name',
  'firstName',
  'lastName',
  'street',
  'city',
  'region',
  'postal',
  'phone',
] as const;

/** The dialog an address is added or changed in. */
function AddressDialog({
  saved,
  isDefault,
  isNew,
  onSave,
  onClose,
}: {
  saved: SavedAddress;
  isDefault: boolean;
  isNew: boolean;
  onSave: (saved: SavedAddress, isDefault: boolean) => void;
  onClose: () => void;
}) {
  const form = useForm({
    schema,
    defaultValues: {
      ...saved.address,
      name: saved.name,
      asDefault: isDefault,
    },
    // Moved with what is said, below.
    shouldFocusError: false,
  });
  const [say, said] = useSay();

  return (
    <Modal
      type="card"
      active
      onClose={onClose}
      modalCardTitle={isNew ? 'Add an address' : 'Edit address'}
      modalCardFoot={
        <Buttons isRight mb="0">
          <Button type="button" onClick={onClose}>
            Cancel
          </Button>
          <FormSubmit control={form.control} form={FORM} color="primary">
            Save address
          </FormSubmit>
        </Buttons>
      }
    >
      <Form
        id={FORM}
        form={form}
        onSubmit={({ name, asDefault, ...address }) =>
          onSave({ ...saved, name, address }, asDefault)
        }
        onInvalid={errors => {
          const [first] = problemsIn(errors, CHECKED, 'address-');
          say(first.message);
          focusOn(first.field);
        }}
      >
        {said}
        <Columns isMultiline gap="3">
          <Column size="full">
            <Input
              label="Call it"
              placeholder="Home"
              id="address-name"
              bind={form.field('name')}
            />
          </Column>
          <Column sizeTablet="half">
            <Input
              label="First name"
              id="address-firstName"
              bind={form.field('firstName')}
              autoComplete="given-name"
            />
          </Column>
          <Column sizeTablet="half">
            <Input
              label="Last name"
              id="address-lastName"
              bind={form.field('lastName')}
              autoComplete="family-name"
            />
          </Column>
          <Column size="full">
            <Input
              label="Street address"
              iconLeftName="location-dot"
              id="address-street"
              bind={form.field('street')}
              autoComplete="street-address"
            />
          </Column>
          <Column sizeTablet="5">
            <Input
              label="City"
              id="address-city"
              bind={form.field('city')}
              autoComplete="address-level2"
            />
          </Column>
          <Column sizeTablet="4">
            <Select
              label="State"
              isFullwidth
              id="address-region"
              bind={form.field('region')}
              autoComplete="address-level1"
            >
              <option value="">Pick a state</option>
              {US_REGIONS.map(each => (
                <option key={each.value} value={each.value}>
                  {each.label}
                </option>
              ))}
            </Select>
          </Column>
          <Column sizeTablet="3">
            <Input
              label="ZIP code"
              inputMode="numeric"
              id="address-postal"
              bind={form.field('postal')}
              autoComplete="postal-code"
            />
          </Column>
          <Column size="full">
            <Input
              label="Phone, for the courier"
              type="tel"
              iconLeftName="phone"
              id="address-phone"
              bind={form.field('phone')}
              autoComplete="tel"
            />
          </Column>
        </Columns>
        {/* The default stays the default until another one takes its place. */}
        {!isDefault && (
          <Checkbox bind={form.field('asDefault')}>
            {' '}
            Use this one by default
          </Checkbox>
        )}
      </Form>
    </Modal>
  );
}

/** The account's addresses, the default one first. */
export function Addresses() {
  const user = useSession()?.user;
  const list = addressesOf(useKept(addressBook), user?.email ?? '');
  const [editing, setEditing] = useState<SavedAddress>();
  useFocusAfterRemoval(list.length, TITLE);
  if (!user) return null;
  const add = () =>
    setEditing({ id: crypto.randomUUID(), name: '', address: EMPTY_ADDRESS });
  return (
    <AccountShell current="Addresses">
      <Flex
        alignItems="flex-end"
        justifyContent="space-between"
        flexWrap="wrap"
        gap="3"
        mb="5"
      >
        <Block mb="0">
          <DisplayTitle as="h1" id={TITLE} tabIndex={-1} textSize="2" mb="2">
            Addresses
          </DisplayTitle>
          <Paragraph>Checkout fills itself in from the default one.</Paragraph>
        </Block>
        <Button color="primary" onClick={add}>
          <Icon name="plus" />
          <span>Add address</span>
        </Button>
      </Flex>
      {list.length === 0 && (
        <Box>
          <EmptyState
            icon={<Icon name="location-dot" size="large" />}
            color="primary"
            title="No addresses yet"
            titleAs="h2"
            description="Keep one here and the checkout fills itself in."
          />
        </Box>
      )}
      <Columns isDesktop isMultiline gap="4">
        {list.map((saved, index) => {
          const { address } = saved;
          const about = (what: string) => `${what} ${saved.name}`;
          return (
            <Column key={saved.id} sizeDesktop="half">
              <Box fullHeight>
                <Flex alignItems="center" gap="3" mb="3">
                  <IconTile
                    name={/home/i.test(saved.name) ? 'house' : 'location-dot'}
                  />
                  <Strong textSize="5" flexGrow="1">
                    {saved.name}
                  </Strong>
                  {index === 0 && (
                    <SoftTag color="primary" isRounded>
                      <Icon name="check" size="small" />
                      Default
                    </SoftTag>
                  )}
                </Flex>
                <Paragraph mb="4">
                  {address.firstName} {address.lastName}
                  <br />
                  {address.street}
                  <br />
                  {address.city}, {address.region} {address.postal}
                  <br />
                  {address.phone}
                </Paragraph>
                <Buttons mb="0">
                  <Button
                    size="small"
                    aria-label={about('Edit')}
                    onClick={() => setEditing(saved)}
                  >
                    <Icon name="pen" />
                    <span>Edit</span>
                  </Button>
                  {index > 0 && (
                    <Button
                      size="small"
                      aria-label={about('Make default:')}
                      onClick={() => {
                        saveAddress(user.email, saved, true);
                        focusOn(TITLE);
                      }}
                    >
                      Make default
                    </Button>
                  )}
                  <Button
                    size="small"
                    color="text"
                    aria-label={about('Remove')}
                    onClick={() => removeAddress(user.email, saved.id)}
                  >
                    <Icon name="trash-can" />
                    <span>Remove</span>
                  </Button>
                </Buttons>
              </Box>
            </Column>
          );
        })}
      </Columns>
      {editing && (
        <AddressDialog
          key={editing.id}
          saved={editing}
          isNew={!list.some(each => each.id === editing.id)}
          isDefault={list.length === 0 || list[0].id === editing.id}
          onClose={() => setEditing(undefined)}
          onSave={(saved, isDefault) => {
            saveAddress(user.email, saved, isDefault);
            setEditing(undefined);
          }}
        />
      )}
    </AccountShell>
  );
}

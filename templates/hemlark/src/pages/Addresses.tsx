import { useState, type FormEvent } from 'react';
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
import {
  addressBook,
  addressesOf,
  removeAddress,
  saveAddress,
  type SavedAddress,
} from '../addresses';
import { useSession } from '../blocks/auth-kit';
import {
  EMPTY_ADDRESS,
  US_REGIONS,
  addressProblems,
  type AddressKey,
} from '../blocks/checkout';
import { IconTile } from '../blocks/marketing-kit';
import { AccountShell } from '../composites/AccountShell';
import { DisplayTitle } from '../composites/DisplayTitle';
import { focusOn, useFocusAfterRemoval } from '../composites/focus';
import { SoftTag } from '../composites/SoftTag';
import { useSay } from '../composites/useSay';
import { useKept } from '../list';

const FORM = 'address-form';
const TITLE = 'addresses-title';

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
  const [name, setName] = useState(saved.name);
  const [address, setAddress] = useState(saved.address);
  const [asDefault, setAsDefault] = useState(isDefault);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [say, said] = useSay();

  const save = (event: FormEvent) => {
    event.preventDefault();
    const found = Object.fromEntries(
      addressProblems(address).map(({ field = '', message }) => [
        field,
        message,
      ])
    );
    if (!name.trim()) found.name = 'Give it a name, such as Home.';
    setProblems(found);
    const first = ['name', ...Object.keys(EMPTY_ADDRESS)].find(
      each => each in found
    );
    if (first) {
      say(found[first]);
      focusOn(`address-${first}`);
    } else onSave({ ...saved, name: name.trim(), address }, asDefault);
  };
  const wrong = (key: string) => ({
    id: `address-${key}`,
    message: problems[key],
    messageColor: 'danger' as const,
    color: problems[key] ? ('danger' as const) : undefined,
    'aria-invalid': problems[key] ? true : undefined,
  });
  const field = (key: AddressKey, autoComplete: string) => ({
    ...wrong(key),
    autoComplete,
    value: address[key],
    onChange: (event: { target: { value: string } }) => {
      setAddress({ ...address, [key]: event.target.value });
      setProblems({ ...problems, [key]: '' });
    },
  });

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
          <Button type="submit" form={FORM} color="primary">
            Save address
          </Button>
        </Buttons>
      }
    >
      <form id={FORM} noValidate onSubmit={save}>
        {said}
        <Columns isMultiline gap="3">
          <Column size="full">
            <Input
              label="Call it"
              placeholder="Home"
              {...wrong('name')}
              value={name}
              onChange={event => {
                setName(event.target.value);
                setProblems({ ...problems, name: '' });
              }}
            />
          </Column>
          <Column sizeTablet="half">
            <Input label="First name" {...field('firstName', 'given-name')} />
          </Column>
          <Column sizeTablet="half">
            <Input label="Last name" {...field('lastName', 'family-name')} />
          </Column>
          <Column size="full">
            <Input
              label="Street address"
              iconLeftName="location-dot"
              {...field('street', 'street-address')}
            />
          </Column>
          <Column sizeTablet="5">
            <Input label="City" {...field('city', 'address-level2')} />
          </Column>
          <Column sizeTablet="4">
            <Select
              label="State"
              isFullwidth
              {...field('region', 'address-level1')}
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
              {...field('postal', 'postal-code')}
            />
          </Column>
          <Column size="full">
            <Input
              label="Phone, for the courier"
              type="tel"
              iconLeftName="phone"
              {...field('phone', 'tel')}
            />
          </Column>
        </Columns>
        {/* The default stays the default until another one takes its place. */}
        {!isDefault && (
          <Checkbox
            checked={asDefault}
            onChange={event => setAsDefault(event.target.checked)}
          >
            {' '}
            Use this one by default
          </Checkbox>
        )}
      </form>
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

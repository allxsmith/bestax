import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Breadcrumb,
  Button,
  Buttons,
  Checkbox,
  Column,
  Columns,
  DescriptionList,
  Icon,
  Input,
  Notification,
  Paragraph,
  Radio,
  Radios,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { SectionBox } from '../blocks/section-box';
import { portalApi } from '../api';
import { KIDS, type Slip } from '../data/seed';
import { shortDay } from '../dates';
import { usePortal } from '../composites/usePortal';
import { useSend } from '../composites/useSend';

const TRIP: [string, string][] = [
  ['Where', 'Kitefield Science Center'],
  ['Day', 'Thursday, January 14'],
  ['Bus leaves', '9:00 AM'],
  ['Back by', '2:15 PM'],
  ['Costs', '$8, on your school account'],
];

type Wrong = Partial<Record<'going' | 'phone' | 'name', string>>;

function Signed({ slip }: { slip: Slip }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <Box p="6" mx="auto">
      <Icon
        name="circle-check"
        size="large"
        textColor="success"
        colorShade="on-scheme"
      />
      <Title as="h1" textSize="4" ref={heading} tabIndex={-1}>
        {slip.going
          ? 'Signed. Ollie’s going to the Science Center.'
          : 'Signed. Ollie will stay at school that day.'}
      </Title>
      <Paragraph mb="5">
        {KIDS.ollie.teacher} will see it in the morning, and there’s a copy
        under Forms.
      </Paragraph>
      <DescriptionList orientation="horizontal" mb="5">
        <DescriptionList.Item label="Day" value="Thursday, January 14" />
        {slip.going && (
          <DescriptionList.Item label="Lunch" value={slip.lunch} />
        )}
        <DescriptionList.Item
          label="Chaperone"
          value={slip.chaperone ? 'Yes, you offered to help' : 'No'}
        />
        <DescriptionList.Item
          label="Signed"
          value={`${slip.name}, ${shortDay(slip.on)}`}
        />
      </DescriptionList>
      <Button as={Link} to="/app/forms" color="primary">
        Back to forms
      </Button>
    </Box>
  );
}

function SlipForm() {
  const { parent } = usePortal();
  const [send, problem] = useSend();
  const [wrong, setWrong] = useState<Wrong>({});
  const [busy, setBusy] = useState(false);
  // Each try shows its own error, so each moves focus to it.
  const [tries, setTries] = useState(0);
  const alert = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (tries) alert.current?.focus();
  }, [tries]);
  const count = Object.keys(wrong).length;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '').trim();
    const found: Wrong = {
      ...(!text('going') && { going: 'Pick yes or no.' }),
      ...(text('phone').replace(/\D/g, '').length !== 10 && {
        phone: 'Enter all ten digits, such as (555) 014-2290.',
      }),
      ...(text('name').toLowerCase() !== parent.toLowerCase() && {
        name: `Type your name as it is on your account: ${parent}.`,
      }),
    };
    setWrong(found);
    if (Object.keys(found).length) {
      setTries(n => n + 1);
      return;
    }
    setBusy(true);
    await send(() =>
      portalApi.signSlip({
        going: text('going') === 'yes',
        lunch: text('lunch'),
        chaperone: form.get('chaperone') === 'on',
        phone: text('phone'),
        name: parent,
      })
    );
    setBusy(false);
  };

  return (
    <Box>
      <Title as="h1" textSize="4" mb="1">
        Grade 4 trip: Kitefield Science Center
      </Title>
      <Paragraph mb="5">
        For {KIDS.ollie.full}. Sign by Friday, December 18.
      </Paragraph>
      {count > 0 && (
        <Notification
          color="danger"
          isLight
          role="alert"
          tabIndex={-1}
          ref={alert}
          mb="5"
        >
          {count === 1
            ? 'One answer needs a look before you can sign.'
            : `${count} answers need a look before you can sign.`}
        </Notification>
      )}
      <form onSubmit={submit} noValidate>
        <Radios
          as="fieldset"
          label="May Ollie go on this trip?"
          name="going"
          message={wrong.going}
          messageColor="danger"
        >
          <Radio value="yes">Yes, he may go</Radio>
          <Radio value="no">No, he’ll stay at school</Radio>
        </Radios>
        <Radios
          as="fieldset"
          label="Lunch on the day"
          name="lunch"
          defaultValue="Packed from home"
        >
          <Radio value="Packed from home">Packed from home</Radio>
          <Radio value="A packed lunch from school">
            A packed lunch from school
          </Radio>
        </Radios>
        <Input
          label="A phone number for the day"
          name="phone"
          type="tel"
          autoComplete="tel"
          iconLeftName="phone"
          color={wrong.phone ? 'danger' : undefined}
          message={wrong.phone}
          messageColor="danger"
        />
        <Input
          label="Type your full name to sign"
          name="name"
          autoComplete="name"
          iconLeftName="pen-nib"
          color={wrong.name ? 'danger' : undefined}
          message={wrong.name}
          messageColor="danger"
        />
        <Checkbox name="chaperone" mb="5">
          I can help as a chaperone. {KIDS.ollie.teacher} needs four grown-ups.
        </Checkbox>
        <Buttons mt="5">
          <Button color="primary" type="submit" isLoading={busy}>
            <Icon name="pen-nib" />
            <Span>Sign the slip</Span>
          </Button>
          <Button as={Link} to="/app/forms">
            Not now
          </Button>
        </Buttons>
      </form>
      {problem}
    </Box>
  );
}

export function TripSlip() {
  const { slip } = usePortal();
  return (
    <>
      <Breadcrumb mb="4">
        <li>
          <Link to="/app/forms">Forms</Link>
        </li>
        <li className="is-active">
          <a aria-current="page">Grade 4 trip</a>
        </li>
      </Breadcrumb>
      {slip ? (
        <Signed slip={slip} />
      ) : (
        <Columns isDesktop>
          <Column sizeDesktop="two-thirds">
            <SlipForm />
          </Column>
          <Column>
            <SectionBox icon="circle-info" title="About the trip">
              <DescriptionList mb="4">
                {TRIP.map(([label, value]) => (
                  <DescriptionList.Item
                    key={label}
                    label={label}
                    value={value}
                  />
                ))}
              </DescriptionList>
              <Paragraph>
                The class sees the river habitats hall and takes part in a
                fossil workshop. Bring a coat, since part of the visit is
                outside.
              </Paragraph>
            </SectionBox>
          </Column>
        </Columns>
      )}
    </>
  );
}

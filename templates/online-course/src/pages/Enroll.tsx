import { useId, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Checkbox,
  Column,
  Columns,
  Flex,
  Input,
  Link,
  ListItem,
  Message,
  Paragraph,
  RadioCard,
  Radios,
  Span,
  Strong,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { isEmail, problemProps } from '../blocks/booking-form';
import { Band } from '../blocks/marketing-kit';
import { Crumbs } from '../composites/Crumbs';
import { IconLine } from '../composites/IconRow';
import { PLANS, planOf, SITE } from '../content';
import { enroll } from '../course';

const EMPTY = { name: '', email: '', friend: '', friendEmail: '' };
type Key = keyof typeof EMPTY | 'terms';
type Problems = Partial<Record<Key, string>>;

const EMAIL = 'Enter an email address, like name@example.com';

/** Choosing a plan and signing up. Nothing is charged: add your payment provider. */
export function Enroll() {
  const id = useId();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [key, setKey] = useState<string>(() => planOf(params.get('plan')).key);
  const [gift, setGift] = useState(() => params.has('gift'));
  const [details, setDetails] = useState(EMPTY);
  const [agreed, setAgreed] = useState(false);
  const [problems, setProblems] = useState<Problems>({});
  // A link on this page, such as the footer's gift, changes the address alone.
  const search = params.toString();
  const [answered, setAnswered] = useState(search);
  if (search !== answered) {
    setAnswered(search);
    if (params.has('plan')) setKey(planOf(params.get('plan')).key);
    setGift(params.has('gift'));
    setProblems({});
  }
  const boxRef = useRef<HTMLDivElement>(null);
  const plan = planOf(key);
  const found = Object.entries(problems) as [Key, string][];

  const settle = (...keys: Key[]) =>
    setProblems(all => {
      const next = { ...all };
      for (const one of keys) delete next[one];
      return next;
    });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Problems = {};
    if (!details.name.trim()) next.name = 'Enter your name';
    if (!isEmail(details.email.trim())) next.email = EMAIL;
    if (gift && !details.friend.trim())
      next.friend = 'Enter the name of who it’s for';
    if (gift && !isEmail(details.friendEmail.trim()))
      next.friendEmail = `${EMAIL}, for who it’s for`;
    if (!agreed) next.terms = 'Agree to the terms';
    setProblems(next);
    if (Object.keys(next).length) {
      requestAnimationFrame(() => boxRef.current?.focus());
      return;
    }
    enroll({
      name: details.name.trim(),
      email: details.email.trim(),
      plan: plan.key,
      gift: gift
        ? { name: details.friend.trim(), email: details.friendEmail.trim() }
        : undefined,
    });
    navigate('/enrolled');
  };

  const goTo = (to: Key) => {
    const target = document.getElementById(`${id}-${to}`);
    target?.scrollIntoView({ block: 'center' });
    target?.focus({ preventScroll: true });
  };

  const field = (
    name: keyof typeof EMPTY,
    label: string,
    more: { type?: string; autoComplete: string; help?: string }
  ) => (
    <Column sizeTablet="half">
      <Input
        label={label}
        type={more.type}
        autoComplete={more.autoComplete}
        required
        value={details[name]}
        onChange={event => {
          const { value } = event.target;
          setDetails(all => ({ ...all, [name]: value }));
          settle(name);
        }}
        {...problemProps(`${id}-${name}`, problems[name])}
        {...(!problems[name] && more.help
          ? { message: more.help, messageColor: undefined }
          : {})}
      />
    </Column>
  );

  return (
    <Band>
      <Crumbs under="The course" to="/" here="Enroll" />
      <Title as="h1" textSize="2">
        Enroll
      </Title>
      <form noValidate onSubmit={submit} aria-label="Enroll">
        <Columns isDesktop gap="6">
          <Column sizeDesktop="8">
            {found.length > 0 && (
              <div ref={boxRef} tabIndex={-1} role="alert">
                <Message
                  color="danger"
                  mb="5"
                  title={
                    found.length === 1
                      ? 'Check one thing and try again'
                      : `Check ${found.length} things and try again`
                  }
                >
                  <UnorderedList>
                    {found.map(([one, words]) => (
                      <ListItem key={one}>
                        <Link
                          href={`#${id}-${one}`}
                          textColor="inherit"
                          onClick={event => {
                            // Go there without the address changing.
                            event.preventDefault();
                            goTo(one);
                          }}
                        >
                          <Span textTransform="underlined">{words}</Span>
                        </Link>
                      </ListItem>
                    ))}
                  </UnorderedList>
                </Message>
              </div>
            )}
            <Title as="h2" textSize="4" id={`${id}-plans`}>
              How do you want to take it?
            </Title>
            <Radios
              aria-labelledby={`${id}-plans`}
              value={key}
              onChange={setKey}
              mb="5"
            >
              <Columns isMultiline gap="3" flexGrow="1">
                {PLANS.map(one => (
                  <Column key={one.key} sizeTablet="one-third">
                    <RadioCard
                      value={one.key}
                      color="primary"
                      fullHeight
                      title={one.name}
                      description={
                        <>
                          {one.blurb}
                          <Strong display="block" mt="1">
                            ${one.price}
                          </Strong>
                        </>
                      }
                    />
                  </Column>
                ))}
              </Columns>
            </Radios>

            <Title as="h2" textSize="4">
              {gift ? 'Who’s it from?' : 'Who’s taking it?'}
            </Title>
            <Columns isMultiline>
              {field('name', 'Your name', {
                autoComplete: 'name',
                help: gift
                  ? 'As it should read on the card.'
                  : 'As it should read on your certificate.',
              })}
              {field('email', 'Email', {
                type: 'email',
                autoComplete: 'email',
              })}
            </Columns>
            <Block mb="4">
              <Checkbox
                checked={gift}
                onChange={event => {
                  setGift(event.target.checked);
                  settle('friend', 'friendEmail');
                }}
              >
                {' '}
                It’s a gift. Send it to someone else.
              </Checkbox>
            </Block>
            {gift && (
              <Columns isMultiline>
                {field('friend', 'Their name', {
                  autoComplete: 'off',
                  help: 'As it should read on their certificate.',
                })}
                {field('friendEmail', 'Their email', {
                  type: 'email',
                  autoComplete: 'off',
                })}
              </Columns>
            )}
            <Block mb="5">
              <Checkbox
                id={`${id}-terms`}
                checked={agreed}
                aria-invalid={problems.terms ? true : undefined}
                aria-describedby={
                  problems.terms ? `${id}-terms-wrong` : undefined
                }
                onChange={event => {
                  setAgreed(event.target.checked);
                  settle('terms');
                }}
              >
                {' '}
                I agree to the terms: it’s for learning, and I’ll use this
                year’s almanac at sea.
              </Checkbox>
              {problems.terms && (
                <Paragraph
                  id={`${id}-terms-wrong`}
                  textSize="7"
                  textColor="danger"
                  colorShade="on-scheme"
                >
                  Agree to the terms to go on.
                </Paragraph>
              )}
            </Block>
            <Message color="primary" mb="5" title="This is a demo">
              Nothing is charged, so it doesn’t ask for a card. Add your payment
              provider here.
            </Message>
            <Button type="submit" color="primary" size="medium">
              {gift ? 'Give it' : 'Enroll'} for {`$${plan.price}`}
            </Button>
          </Column>
          <Column>
            <Box className="noon-sticky">
              <Title as="h2" textSize="5" mb="4">
                Your order
              </Title>
              <Flex justifyContent="space-between" mb="3">
                <div>
                  <Strong display="block">{SITE.name}</Strong>
                  <Span textSize="7">
                    {plan.name}
                    {gift && ', as a gift'}
                  </Span>
                </div>
                <Strong>${plan.price}</Strong>
              </Flex>
              <Flex
                justifyContent="space-between"
                mb="4"
                py="3"
                className="noon-total"
              >
                <Strong textSize="5">Total</Strong>
                <Strong textSize="5">${plan.price}</Strong>
              </Flex>
              {[
                'Starts as soon as you enroll',
                'All your money back within 30 days',
                'Yours to keep',
              ].map(line => (
                <IconLine key={line} icon="check">
                  {line}
                </IconLine>
              ))}
            </Box>
          </Column>
        </Columns>
      </form>
    </Band>
  );
}

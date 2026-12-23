import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  CheckboxCard,
  Column,
  Columns,
  EmptyState,
  Group,
  Icon,
  Input,
  Paragraph,
  Progress,
  Span,
  StatusRegion,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { problemProps } from '../blocks/booking-form';
import { Band } from '../blocks/marketing-kit';
import { formatMoney } from '../blocks/store-kit';
import { SofaPicture } from '../composites/Pictures';
import { sayIt, useSay } from '../composites/say';
import { useShop } from '../composites/shop';
import { FABRICS, STORE, WEAVES } from '../data';
import { fabricOf } from '../sofa';
import { inbox } from '../store';

const MOST = 6;
const FIELDS = [
  { key: 'name', label: 'Name', auto: 'name', problem: 'Type your name.' },
  {
    key: 'street',
    label: 'Street address',
    auto: 'street-address',
    problem: 'Type where to post them.',
  },
  {
    key: 'city',
    label: 'City and state',
    auto: 'address-level2',
    problem: 'Type your city and state.',
  },
  {
    key: 'zip',
    label: 'ZIP code',
    auto: 'postal-code',
    problem: 'Type a five-digit ZIP code.',
  },
] as const;
type Key = (typeof FIELDS)[number]['key'];

const EMPTY: Record<Key, string> = { name: '', street: '', city: '', zip: '' };

const holds = (key: Key, value: string) =>
  key === 'zip' ? /^\d{5}$/.test(value.trim()) : value.trim() !== '';

/** Up to six free swatches, posted to an address. A mock: it only writes a message. */
export function Swatches() {
  // A link to this page while it says thank you starts it again.
  return <SwatchOrder key={useLocation().key} />;
}

function SwatchOrder() {
  const { config } = useShop();
  const [picked, setPicked] = useState<string[]>([config.fabric]);
  const [to, setTo] = useState(EMPTY);
  const [problems, setProblems] = useState<Partial<Record<Key, string>>>({});
  // A new object for each refusal, so the same field takes the focus again.
  const [refused, setRefused] = useState<{ key: Key }>();
  // After the render, so the field has its problem when the focus gets there.
  useEffect(() => {
    if (refused) document.getElementById(`swatches-${refused.key}`)?.focus();
  }, [refused]);
  const [said, say] = useSay();
  const [sent, setSent] = useState(false);
  // The form goes once it's sent, and the focus with it.
  const sentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (sent) sentRef.current?.focus();
  }, [sent]);
  const names = picked.map(id => fabricOf(id).name);
  const count = `${picked.length} ${picked.length === 1 ? 'swatch' : 'swatches'}`;

  const toggle = (id: string) =>
    setPicked(now =>
      now.includes(id) ? now.filter(each => each !== id) : [...now, id]
    );

  const send = (event: FormEvent) => {
    event.preventDefault();
    const wrong = FIELDS.filter(({ key }) => !holds(key, to[key]));
    setProblems(
      Object.fromEntries(wrong.map(({ key, problem }) => [key, problem]))
    );
    if (wrong.length > 0) {
      const field = document.getElementById(`swatches-${wrong[0].key}`);
      // Enter leaves the focus where it is, so a field that has it already
      // wouldn't have its problem read out.
      if (field === document.activeElement) say(wrong[0].problem);
      else setRefused({ key: wrong[0].key });
      return;
    }
    if (picked.length === 0) return;
    inbox.send({
      channel: 'email',
      to: to.name,
      subject: `Your ${count} from ${STORE.name}`,
      text: `${names.join(', ')}, to ${to.street}, ${to.city} ${to.zip}. They usually take 3 to 5 days. This is a demo, so nothing is posted.`,
    });
    setSent(true);
    window.scrollTo(0, 0);
  };

  if (sent)
    return (
      <Band tone="muted">
        <div
          ref={sentRef}
          tabIndex={-1}
          role="group"
          aria-label={`${count} on the way`}
        >
          <Box>
            <EmptyState
              color="success"
              icon="check"
              titleAs="h1"
              title={`${count} on the way`}
              description={`${names.join(', ')}, to ${to.name}, ${to.street}, ${to.city}. They usually take 3 to 5 days. In this demo nothing is posted.`}
            >
              <EmptyState.Actions>
                <Button as={Link} to="/" color="primary">
                  Back to the sofa
                </Button>
                <Button as={Link} to="/#dimensions">
                  Check the dimensions
                </Button>
              </EmptyState.Actions>
            </EmptyState>
          </Box>
        </div>
      </Band>
    );

  return (
    <Band>
      <Title as="h1" textSize="2" mb="2">
        Feel the fabric first
      </Title>
      <Paragraph mb="6">
        Pick up to six swatches. We post them free, each a hand-sized square
        with its name and care on the back.
      </Paragraph>
      <Columns isDesktop gap="6">
        <Column>
          {WEAVES.map(weave => (
            <section key={weave.id} aria-labelledby={`weave-${weave.id}`}>
              <Title as="h2" id={`weave-${weave.id}`} textSize="4" mb="1">
                {weave.label}
                {weave.extra > 0 && ` (+${formatMoney(weave.extra)})`}
              </Title>
              <Paragraph mb="4">{weave.feel}</Paragraph>
              <Columns isMobile isMultiline gap="3" mb="5">
                {FABRICS.filter(fabric => fabric.weave === weave.id).map(
                  fabric => (
                    <Column
                      key={fabric.id}
                      sizeMobile="half"
                      sizeTablet="one-third"
                    >
                      <CheckboxCard
                        className="swatch-card"
                        fullHeight
                        color="primary"
                        title={fabric.name}
                        description={fabric.looks}
                        checked={picked.includes(fabric.id)}
                        disabled={
                          picked.length >= MOST && !picked.includes(fabric.id)
                        }
                        onChange={() => toggle(fabric.id)}
                      >
                        <Span display="block" className="swatch-picture">
                          <SofaPicture
                            config={{ ...config, fabric: fabric.id }}
                            view="fabric"
                            label=""
                          />
                        </Span>
                      </CheckboxCard>
                    </Column>
                  )
                )}
              </Columns>
            </section>
          ))}
        </Column>
        <Column sizeDesktop="4">
          <Box>
            <Title as="h2" id="your-swatches" tabIndex={-1} textSize="5" mb="2">
              Your swatches
            </Title>
            <Paragraph textSize="7" mb="2" role="status">
              {picked.length} of {MOST}
            </Paragraph>
            <Progress
              size="small"
              color="primary"
              value={picked.length}
              max={MOST}
              aria-label="Swatches picked"
            />
            <Group gap="2" mb="5">
              {picked.map(id => (
                <Tags key={id} hasAddons mb="0">
                  <Tag isRounded>{fabricOf(id).name}</Tag>
                  <Tag
                    isRounded
                    isDelete
                    aria-label={`Remove ${fabricOf(id).name}`}
                    onDelete={() => {
                      toggle(id);
                      // The button goes with its tag, so the focus moves on.
                      document.getElementById('your-swatches')?.focus();
                    }}
                  />
                </Tags>
              ))}
            </Group>
            <form onSubmit={send} noValidate>
              {FIELDS.map(({ key, label, auto }) => (
                <Input
                  key={key}
                  label={label}
                  autoComplete={auto}
                  inputMode={key === 'zip' ? 'numeric' : undefined}
                  required
                  value={to[key]}
                  onChange={event => {
                    const { value } = event.target;
                    setTo(now => ({ ...now, [key]: value }));
                    setProblems(now => ({ ...now, [key]: undefined }));
                  }}
                  {...problemProps(`swatches-${key}`, problems[key])}
                />
              ))}
              <Buttons mt="4">
                <Button
                  type="submit"
                  color="primary"
                  isFullwidth
                  disabled={picked.length === 0}
                >
                  <Icon name="envelope" />
                  <span>Send my swatches</span>
                </Button>
              </Buttons>
            </form>
            <StatusRegion items={said} describe={sayIt} />
            <Paragraph textSize="7" textColor="grey" mt="3">
              Free, no card needed. A demo: nothing is posted.
            </Paragraph>
          </Box>
        </Column>
      </Columns>
    </Band>
  );
}

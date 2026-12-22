import { useMemo, useState, type FormEvent } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Box,
  Button,
  Field,
  Flex,
  Icon,
  IconText,
  Input,
  Paragraph,
  Progress,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { Countdown, fromToday } from '../blocks/countdown';
import { ErrorPage } from '../blocks/error-page';
import { ErrorNav } from '../composites/ErrorNav';
import { Probe } from '../composites/Probe';
import { MAINTENANCE } from '../content';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DURING: Array<
  [icon: string, color: 'success' | 'warning' | 'danger', text: string]
> = [
  ['circle-check', 'success', 'Incoming events are queued'],
  ['clock', 'warning', 'Webhooks go out when we’re back'],
  ['circle-xmark', 'danger', 'The dashboard and API are off'],
];

export function Maintenance() {
  // The demo is always 38 minutes from the end of an hour's work.
  const back = useMemo(() => fromToday({ minutes: 38 }), []);
  const [email, setEmail] = useState('');
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [tries, setTries] = useState(0);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTries(tries + 1);
    setNote(
      EMAIL.test(email.trim())
        ? {
            ok: true,
            text: `We’ll email ${email.trim()} the moment we’re back.`,
          }
        : {
            ok: false,
            text: 'Enter an email address, like sam@pinecove.example',
          }
    );
  };
  return (
    <ErrorPage
      header={<ErrorNav />}
      scene={<Probe palette="dusk" seed={58} />}
      code="Planned maintenance"
      icon="screwdriver-wrench"
      color="link"
      title="We’re upgrading our database"
      text="Driftwire is down for planned work. Your events are queued, not lost: they’ll be delivered in order the moment we’re back."
      actions={
        <Button as={RouterLink} to="/" color="primary" size="medium">
          <Icon name="signal" />
          <span>Status page</span>
        </Button>
      }
    >
      <Box>
        <Countdown
          to={back}
          units={['hours', 'minutes', 'seconds']}
          caps={false}
          until="until Driftwire is back"
          reached={<Strong>Any moment now. Reload the page to check.</Strong>}
          label={
            <Flex justifyContent="space-between" alignItems="baseline" gap="1">
              <Strong>Back in about</Strong>
              <Span textSize="7" textColor="grey">
                {MAINTENANCE.window}
              </Span>
            </Flex>
          }
        />
        <Progress
          value={37}
          max={100}
          size="small"
          color="primary"
          mt="4"
          aria-label="37% of the upgrade is done"
        />
        {DURING.map(([icon, color, text]) => (
          <IconText
            flexWrap="nowrap"
            key={text}
            gap="1"
            display="flex"
            mt="2"
            iconProps={{
              name: icon,
              textColor: color,
              colorShade: 'on-scheme',
            }}
          >
            {text}
          </IconText>
        ))}
      </Box>
      <form noValidate onSubmit={submit}>
        <Field label="Email me when it’s back">
          <Field hasAddons mb="2">
            <Field.Control isExpanded>
              <Input
                type="email"
                aria-label="Email me when it’s back"
                autoComplete="email"
                iconLeftName="envelope"
                placeholder="you@company.example"
                value={email}
                onChange={event => setEmail(event.target.value)}
              />
            </Field.Control>
            <Field.Control>
              <Button type="submit">Notify me</Button>
            </Field.Control>
          </Field>
        </Field>
        <Paragraph
          role="status"
          textSize="7"
          textColor={note ? (note.ok ? 'success' : 'danger') : undefined}
          colorShade="on-scheme"
        >
          {/* New each time, so the same words are read again. */}
          {note && <span key={tries}>{note.text}</span>}
        </Paragraph>
      </form>
    </ErrorPage>
  );
}

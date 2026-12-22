import { useState, type FormEvent } from 'react';
import {
  Button,
  Control,
  Group,
  Icon,
  Input,
  Paragraph,
  Span,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { Band } from '../blocks/marketing-kit';
import { useTrial } from './Trial';

/**
 * The closing call to action: an email field that opens the trial dialog
 * with it typed in, its button beside it from a tablet up and under it on a
 * phone.
 */
export function EmailCta() {
  const { openTrial } = useTrial();
  const [email, setEmail] = useState('');
  const start = (event: FormEvent) => {
    event.preventDefault();
    openTrial(email);
  };
  return (
    <Band aria-labelledby="cta-title">
      <CallToAction
        layout="centered"
        tone="deep"
        icon="rocket"
        titleId="cta-title"
        title="See your site clearly by Monday"
        text="Start a free 30-day trial. Add one line to your site and the dashboard fills in by itself."
        actions={
          <form onSubmit={start}>
            {/* The field and the button in a row from a tablet up, and the
                button under the field on a phone, so the field keeps the
                width for a whole address. */}
            <Group breakpoint="tablet" alignItems="stretch" gap="2">
              <Control iconLeftName="envelope" flexGrow="1">
                <Input
                  type="email"
                  placeholder="you@company.example"
                  aria-label="Work email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                />
              </Control>
              <Button type="submit" color="white">
                <span>Start free trial</span>
                <Icon name="arrow-right" />
              </Button>
            </Group>
          </form>
        }
        note={
          <Paragraph textSize="7" mt="3">
            <Span textColor="primary" colorShade="90">
              <Icon name="lock" size="small" /> No card needed. Cancel any time.
            </Span>
          </Paragraph>
        }
      />
    </Band>
  );
}

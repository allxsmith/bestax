import { useState, type FormEvent } from 'react';
import {
  Button,
  Field,
  Control,
  Icon,
  Input,
  Paragraph,
  Span,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { Band } from '../blocks/marketing-kit';
import { useTrial } from './Trial';

/** The closing call to action: an email field that opens the trial dialog with it typed in. */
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
            <Field hasAddons>
              <Control isExpanded iconLeftName="envelope">
                <Input
                  type="email"
                  placeholder="you@company.example"
                  aria-label="Work email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                />
              </Control>
              <Control>
                <Button type="submit" color="white">
                  <span>Start free trial</span>
                  <Icon name="arrow-right" />
                </Button>
              </Control>
            </Field>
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

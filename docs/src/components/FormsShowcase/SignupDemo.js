import { useState } from 'react';
import {
  Box,
  Column,
  Columns,
  ConfigProvider,
  Field,
  Paragraph,
  Radio,
  Input,
  Radios,
  Numberinput,
  Checkbox,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { z } from 'zod';
import ShadowPreview from '@site/src/components/ShadowPreview';

/*
 * The forms section's live form. A module of its own, which the section loads
 * with React.lazy once it comes near the viewport, so React Hook Form, zod and
 * the forms package stay out of the homepage's first load.
 */

const schema = z.object({
  email: z.email('Enter an email address, like ada@example.com'),
  plan: z.enum(['starter', 'team'], 'Pick a plan'),
  seats: z.number('Say how many seats').min(2, 'A workspace starts at 2 seats'),
  terms: z.boolean().refine(agreed => agreed, 'Accept the terms to go on'),
});

const PLAN_NAMES = { starter: 'Starter', team: 'Team' };

export default function SignupDemo() {
  const form = useForm({
    schema,
    defaultValues: { email: '', seats: 1, terms: false },
  });
  const [created, setCreated] = useState('');
  // Where anything the demo portals goes: inside the shadow root, so it keeps
  // the root's styles.
  const [portalTarget, setPortalTarget] = useState(null);

  return (
    <ShadowPreview>
      <ConfigProvider portalContainer={portalTarget ?? undefined}>
        <Box>
          <Form
            form={form}
            aria-label="Create a workspace"
            onInvalid={() => setCreated('')}
            onSubmit={({ email, plan, seats }) =>
              setCreated(
                `${PLAN_NAMES[plan]} workspace ready for ${email}, with ${seats} seats.`
              )
            }
          >
            <Input
              bind={form.field('email')}
              label="Work email"
              type="email"
              autoComplete="email"
            />
            <Columns>
              <Column>
                <Radios bind={form.field('plan')} label="Plan">
                  <Radio value="starter">Starter</Radio>
                  <Radio value="team">Team</Radio>
                </Radios>
              </Column>
              <Column>
                <Numberinput
                  bind={form.field('seats')}
                  label="Seats"
                  min={1}
                  max={50}
                />
              </Column>
            </Columns>
            <Field>
              <Checkbox bind={form.field('terms')}>I accept the terms</Checkbox>
            </Field>
            <FormSubmit color="primary">Create workspace</FormSubmit>
            <Paragraph mt="3" role="status">
              {created}
            </Paragraph>
          </Form>
        </Box>
      </ConfigProvider>
      <div ref={setPortalTarget} />
    </ShadowPreview>
  );
}

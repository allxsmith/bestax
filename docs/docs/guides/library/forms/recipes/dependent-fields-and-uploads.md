---
title: Dependent Fields and Uploads
sidebar_label: Dependent Fields and Uploads
sidebar_position: 4
description: Fields that show, hide and change their choices with other fields, and a file upload with checks on type and size, progress and an error from the server.
---

# Dependent Fields and Uploads

## Fields That Depend on Other Fields

A delivery form where one answer changes the rest: picking up from a store asks which store, and
delivery asks for an address, whose regions depend on the country.

- **What isn't showing isn't required.** The fields of both branches are in the schema as plain
  strings, and a `superRefine` asks for the ones the chosen method needs. Each issue's `path` puts
  the error on its field.
- **A choice that no longer fits is cleared.** Changing the country empties the region, since
  "Bavaria" isn't a region of Norway.
- **The branch fields are named in `rules.deps`** on the method, so switching method after a
  failed submit checks them again. The errors of the hidden branch go, and the fields that appear
  are already marked with what they need.

```tsx live
import { useWatch } from 'react-hook-form';
import { z } from 'zod';

function DeliveryForm() {
  const regions = {
    no: ['Oslo', 'Vestland', 'Trøndelag'],
    de: ['Bavaria', 'Berlin', 'Hamburg'],
  };
  const schema = z
    .object({
      method: z.enum(['pickup', 'delivery']),
      store: z.string(),
      street: z.string(),
      country: z.enum(['no', 'de']),
      region: z.string(),
    })
    .superRefine((values, context) => {
      const require = (
        path: 'store' | 'street' | 'region',
        message: string
      ) => {
        if (!values[path])
          context.addIssue({ code: 'custom', path: [path], message });
      };
      if (values.method === 'pickup') {
        require('store', 'Pick a store');
      } else {
        require('street', 'Enter the street and number');
        require('region', 'Pick a region');
      }
    });
  const form = useForm({
    schema,
    defaultValues: {
      method: 'pickup',
      store: '',
      street: '',
      country: 'no',
      region: '',
    },
  });
  const [method, country] = useWatch({
    control: form.control,
    name: ['method', 'country'],
  });
  const [placed, setPlaced] = useState('');

  return (
    <Form
      form={form}
      aria-label="Delivery"
      onSubmit={values =>
        setPlaced(
          values.method === 'pickup'
            ? `Ready to collect in ${values.store}.`
            : `On its way to ${values.street}, ${values.region}.`
        )
      }
    >
      <Radios
        bind={form.field('method', {
          rules: { deps: ['store', 'street', 'region'] },
        })}
        label="How do you want it?"
      >
        <Radio value="pickup">Pick up in store</Radio>
        <Radio value="delivery">Deliver it</Radio>
      </Radios>
      {method === 'pickup' ? (
        <Select bind={form.field('store')} label="Store">
          <option value="">Pick a store</option>
          <option value="Bergen">Bergen</option>
          <option value="Munich">Munich</option>
        </Select>
      ) : (
        <>
          <Input
            bind={form.field('street')}
            label="Street and number"
            autoComplete="address-line1"
          />
          <Columns>
            <Column sizeTablet="half">
              <Select
                bind={form.field('country')}
                label="Country"
                autoComplete="country"
                onChange={() => form.setValue('region', '')}
              >
                <option value="no">Norway</option>
                <option value="de">Germany</option>
              </Select>
            </Column>
            <Column sizeTablet="half">
              <Select
                bind={form.field('region')}
                label="Region"
                autoComplete="address-level1"
              >
                <option value="">Pick a region</option>
                {regions[country].map(region => (
                  <option key={region}>{region}</option>
                ))}
              </Select>
            </Column>
          </Columns>
        </>
      )}
      <FormSubmit color="primary">Place order</FormSubmit>
      <Paragraph mt="3" role="status">
        {placed}
      </Paragraph>
    </Form>
  );
}
```

- The form keeps the values of the branch that isn't showing, so switching back finds the address
  still there. `values` in `onSubmit` holds both branches, so build what you send from the fields
  the method uses.

## File Uploads

A form with a text field and a file. [`Dropzone`](../../../../api/form/dropzone.md#with-bestax-forms) holds
the file in the form as a `File[]`, takes a drop or a click, and lists what was picked with a
button to remove it.

- **The control checks each file as it arrives.** `accept` and `maxSize` turn a wrong file away
  at once and say why under the zone.
- **The schema checks the answer.** "Attach the receipt" is a rule about the field, so it waits
  for the submit like the others.
- **The request is a `FormData`,** built in `onSubmit` from the values. The files in the form are
  the browser's own `File` objects.
- **The server checks again,** and its answer goes back on the field. Type and size checks in the
  browser are a courtesy: anyone can get past them. On the server, cap the size, work out the type
  from the file's bytes and not from its name, store it under a name of your own, and don't serve
  it back from your app's origin as it came.

The upload here takes a moment and shows its progress. A file with `draft` in its name is turned
down by the server.

```tsx live
import { z } from 'zod';

function ExpenseForm() {
  const schema = z.object({
    title: z.string().min(1, 'Say what the expense was'),
    receipt: z.array(z.file()).min(1, 'Attach the receipt'),
  });
  const form = useForm({ schema, defaultValues: { title: '', receipt: [] } });
  const [progress, setProgress] = useState<number | null>(null);
  const [filed, setFiled] = useState('');

  // Stands in for an upload that reports its progress, as XMLHttpRequest does.
  const upload = (body: FormData, onProgress: (percent: number) => void) =>
    new Promise<{ ok: boolean; message?: string }>(resolve => {
      const file = body.get('receipt') as File;
      let percent = 0;
      const timer = setInterval(() => {
        percent += 20;
        onProgress(percent);
        if (percent < 100) return;
        clearInterval(timer);
        resolve(
          file.name.includes('draft')
            ? {
                ok: false,
                message: 'That looks like a draft. Send the final receipt.',
              }
            : { ok: true }
        );
      }, 250);
    });

  return (
    <Form
      form={form}
      aria-label="File an expense"
      onSubmit={async values => {
        setFiled('');
        const body = new FormData();
        body.append('title', values.title);
        body.append('receipt', values.receipt[0]);
        setProgress(0);
        const reply = await upload(body, setProgress);
        setProgress(null);
        if (!reply.ok) {
          form.setError(
            'receipt',
            { message: reply.message },
            { shouldFocus: true }
          );
          return;
        }
        setFiled(`Filed "${values.title}" with ${values.receipt[0].name}.`);
        form.reset();
      }}
    >
      <Input bind={form.field('title')} label="What was it?" />
      <Dropzone
        bind={form.field('receipt')}
        label="Receipt"
        accept="image/jpeg,image/png,.pdf"
        maxSize={2_000_000}
        hint="A photo or a PDF, up to 2 MB"
      />
      {progress !== null && (
        <Progress
          aria-label="Uploading the receipt"
          color="primary"
          value={progress}
          max={100}
          mt="4"
        />
      )}
      <FormSubmit color="primary" mt="4">
        File expense
      </FormSubmit>
      <Paragraph mt="3" role="status">
        {filed}
      </Paragraph>
    </Form>
  );
}
```

- `form.reset()` empties the zone along with the field, ready for the next expense.
- For several files, add `multiple` and `maxFiles`, append each file to the `FormData`, and let
  the schema count them: `z.array(z.file()).min(1).max(5)`.
- [`File`](../../../../api/form/file.md#with-bestax-forms) is the plain file button, for a form with no
  room for a zone. It holds a `File[]` the same way.

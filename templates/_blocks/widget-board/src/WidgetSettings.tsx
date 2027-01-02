/**
 * A tile's settings in a dialog: a control for each one its widget lists, and
 * its size. It's drawn from the list, so no widget holds a form of its own.
 */
import { useEffect, useId, useRef } from 'react';
import { z } from 'zod';
import {
  Button,
  Buttons,
  Field as FormRow,
  Input,
  Modal,
  Numberinput,
  Paragraph,
  SegmentedControl,
  Select,
  Switch,
} from '@allxsmith/bestax-bulma';
import { Form, FormField, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { sizeOf, type Tile } from './saved';
import {
  isGood,
  useOptions,
  valuesOf,
  type Field,
  type Option,
  type Widget,
  type WidgetSize,
} from './widget';
import { WidgetBoundary } from './WidgetBody';

export const SIZE_NAMES: Record<WidgetSize, string> = {
  small: 'Small',
  wide: 'Wide',
  tall: 'Tall',
  large: 'Large',
};

const schemaOf = (field: Field, options: readonly Option[]): z.ZodType => {
  switch (field.kind) {
    case 'choice':
      return z
        .string()
        .refine(
          value => isGood(field, options, value),
          'Pick one from the list'
        );
    case 'toggle':
      return z.boolean();
    case 'number': {
      const words = `Enter a number from ${field.min} to ${field.max}`;
      return z.number(words).min(field.min, words).max(field.max, words);
    }
    case 'text':
      return z
        .string()
        .trim()
        .max(field.maxLength, `Keep it to ${field.maxLength} characters`);
  }
};

interface WidgetSettingsProps {
  name: string;
  widget: Widget;
  tile: Tile;
  onSave: (to: Pick<Tile, 'size' | 'settings'>) => void;
  onClose: () => void;
}

function SettingsForm({
  name,
  widget,
  tile,
  onSave,
  onClose,
}: WidgetSettingsProps) {
  const sizeId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const options = useOptions(widget);
  const fields = Object.entries(widget.settings ?? {});
  const form = useForm({
    schema: z.object({
      size: z.enum(widget.sizes),
      settings: z.object(
        Object.fromEntries(
          fields.map(([key, field]) => [
            key,
            schemaOf(field, options[key] ?? []),
          ])
        )
        // A widget's own list decides the fields, so their types come at run time.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ) as unknown as z.ZodType<Record<string, any>, Record<string, any>>,
    }),
    defaultValues: {
      size: sizeOf(tile, widget),
      settings: valuesOf(widget, options, tile.settings),
    },
  });

  // A list that comes late may not have the pick, which the browser would hide
  // by showing its first. Every other field stays as it's being filled.
  useEffect(() => {
    for (const [key, field] of fields) {
      const first = options[key]?.[0];
      const at = `settings.${key}` as const;
      if (first && !isGood(field, options[key] ?? [], form.getValues(at)))
        form.setValue(at, valuesOf(widget, options, {})[key]);
    }
  });

  // A dialog opens on its close button. This one opens on what it's for, unless
  // that would bring up a phone's keyboard before anyone means to type.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const first = formRef.current?.querySelector<HTMLElement>(
        'select, input, [role="radio"][aria-checked="true"]'
      );
      const isTyped =
        first instanceof HTMLInputElement &&
        !['checkbox', 'radio'].includes(first.type);
      if (!isTyped || !window.matchMedia('(pointer: coarse)').matches)
        first?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <Modal
      active
      portal
      type="card"
      className="widget-dialog widget-settings"
      onClose={onClose}
      modalCardTitle={`${name} settings`}
    >
      <Form ref={formRef} form={form} onSubmit={onSave}>
        {fields.map(([key, field]) => {
          const at = `settings.${key}` as const;
          switch (field.kind) {
            case 'choice':
              return (
                <Select key={key} bind={form.field(at)} label={field.label}>
                  {options[key]?.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              );
            case 'toggle':
              return (
                <FormRow key={key}>
                  <Switch role="switch" bind={form.field(at)}>
                    {field.label}
                  </Switch>
                </FormRow>
              );
            case 'number':
              return (
                <Numberinput
                  key={key}
                  bind={form.field(at)}
                  label={field.label}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                />
              );
            case 'text':
              return (
                <Input
                  key={key}
                  bind={form.field(at)}
                  label={field.label}
                  maxLength={field.maxLength}
                />
              );
          }
        })}
        {widget.sizes.length > 1 && (
          <FormRow>
            <Paragraph id={sizeId} className="label">
              Size
            </Paragraph>
            <FormField
              name="size"
              control={form.control}
              render={({ field: { value, onChange, onBlur, ref } }) => (
                <SegmentedControl
                  ref={ref}
                  aria-labelledby={sizeId}
                  value={value}
                  onChange={onChange}
                  onBlur={onBlur}
                >
                  {widget.sizes.map(size => (
                    <SegmentedControl.Segment key={size} value={size}>
                      {SIZE_NAMES[size]}
                    </SegmentedControl.Segment>
                  ))}
                </SegmentedControl>
              )}
            />
          </FormRow>
        )}
        <Buttons mt="5" className="widget-settings-end">
          <FormSubmit color="primary">Save</FormSubmit>
          <Button type="button" onClick={onClose}>
            Cancel
          </Button>
        </Buttons>
      </Form>
    </Modal>
  );
}

export function WidgetSettings(props: WidgetSettingsProps) {
  return (
    <WidgetBoundary
      resetKey={props.tile.key}
      fallback={() => (
        <Modal
          active
          portal
          type="card"
          className="widget-dialog"
          onClose={props.onClose}
          modalCardTitle={`${props.name} settings`}
        >
          <Paragraph>
            These settings didn’t open, because the widget behind them stopped.
            You can still move it or remove it.
          </Paragraph>
        </Modal>
      )}
    >
      <SettingsForm {...props} />
    </WidgetBoundary>
  );
}

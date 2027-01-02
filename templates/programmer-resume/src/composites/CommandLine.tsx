import { useEffect, useRef } from 'react';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Input } from '@allxsmith/bestax-bulma';
import { Form, useForm } from '@allxsmith/bestax-forms';
import { commandOf, read, type Pick, type Said } from '../data/pick';

const schema = z.object({
  line: z.string().superRefine((line, context) => {
    const said = read(line);
    if (said.do === 'nothing')
      context.addIssue({ code: 'custom', message: said.why });
  }),
});

/**
 * The command that makes the page you're looking at, which you can type over.
 * The letters you see are the line behind the field, where the flags can have
 * a color. The field on top is a plain one with its own letters see-through.
 */
export function CommandLine({
  pick,
  onSaid,
}: {
  pick: Pick;
  onSaid: (said: Said) => void;
}) {
  const command = commandOf(pick);
  const form = useForm({ schema, defaultValues: { line: command } });
  const { reset } = form;
  useEffect(() => reset({ line: command }), [command, reset]);
  const { line = '' } = useWatch({ control: form.control });
  const inkRef = useRef<HTMLSpanElement>(null);
  return (
    <Form
      form={form}
      className="command-line"
      onSubmit={values => {
        onSaid(read(values.line));
        reset({ line: command });
      }}
    >
      <div className="command-box">
        <span className="command-sign" aria-hidden="true">
          $
        </span>
        <span ref={inkRef} className="command-ink" aria-hidden="true">
          {line
            .split(/(--?[a-z]+)/i)
            .map((part, index) =>
              index % 2 ? <i key={index}>{part}</i> : part
            )}
          <span className="command-cursor" />
        </span>
        <Input
          bind={form.field('line')}
          id="command"
          aria-label="Command"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          onScroll={event => {
            if (inkRef.current)
              inkRef.current.scrollLeft = event.currentTarget.scrollLeft;
          }}
          onKeyDown={event => {
            if (event.key !== 'Escape') return;
            reset({ line: command });
            event.currentTarget.blur();
          }}
        />
      </div>
    </Form>
  );
}

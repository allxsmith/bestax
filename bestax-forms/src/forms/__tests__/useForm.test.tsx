import { act, renderHook } from '@testing-library/react';
import { z } from 'zod';
import { useForm } from '../useForm';

const schema = z.object({
  email: z.email('Enter an email address'),
  age: z.coerce.number().min(18, 'Adults only'),
});

describe('useForm', () => {
  it('validates with the schema and maps each issue to its field', async () => {
    const { result } = renderHook(() =>
      useForm({ schema, defaultValues: { email: 'nope', age: '12' } })
    );
    let valid = true;
    await act(async () => {
      valid = await result.current.trigger();
    });
    expect(valid).toBe(false);
    expect(result.current.getFieldState('email').error?.message).toBe(
      'Enter an email address'
    );
    expect(result.current.getFieldState('age').error?.message).toBe(
      'Adults only'
    );
  });

  it("hands onSubmit the schema's output, after its coercion", async () => {
    const { result } = renderHook(() =>
      useForm({ schema, defaultValues: { email: 'a@b.co', age: '42' } })
    );
    const onValid = vi.fn();
    await act(async () => {
      await result.current.handleSubmit(onValid)();
    });
    expect(onValid.mock.calls[0][0]).toEqual({ email: 'a@b.co', age: 42 });
  });

  it('maps an issue with a nested path to the nested field', async () => {
    const nested = z.object({
      address: z.object({ city: z.string().min(1, 'City is required') }),
      tags: z.array(z.string().min(2, 'Too short')),
    });
    const { result } = renderHook(() =>
      useForm({
        schema: nested,
        defaultValues: { address: { city: '' }, tags: ['ok', 'x'] },
      })
    );
    await act(async () => {
      await result.current.trigger();
    });
    expect(result.current.getFieldState('address.city').error?.message).toBe(
      'City is required'
    );
    expect(result.current.getFieldState('tags.1').error?.message).toBe(
      'Too short'
    );
  });

  it("puts an issue with no path on the form's root error", async () => {
    const whole = z
      .object({ a: z.string(), b: z.string() })
      .refine(v => v.a === v.b, 'They must match');
    const { result } = renderHook(() => {
      const form = useForm({
        schema: whole,
        defaultValues: { a: '1', b: '2' },
      });
      // Subscribes to the errors, as a component reading them does.
      return { form, errors: form.formState.errors };
    });
    await act(async () => {
      await result.current.form.trigger();
    });
    expect(result.current.errors.root?.message).toBe('They must match');
  });

  it('keeps a form whose only issue has no path from submitting', async () => {
    const whole = z
      .object({ a: z.string(), b: z.string() })
      .refine(v => v.a === v.b, 'They must match');
    const onValid = vi.fn();
    const onInvalid = vi.fn();
    const { result } = renderHook(() =>
      useForm({ schema: whole, defaultValues: { a: '1', b: '2' } })
    );
    await act(async () => {
      await result.current.handleSubmit(onValid, onInvalid)();
    });
    expect(onValid).not.toHaveBeenCalled();
    expect(onInvalid).toHaveBeenCalledTimes(1);
    expect(onInvalid.mock.calls[0][0].root?.message).toBe('They must match');
  });

  it("lists every issue of a field under criteriaMode 'all'", async () => {
    const strict = z.object({
      password: z
        .string()
        .min(8, 'At least 8 characters')
        .regex(/\d/, 'Needs a digit'),
    });
    const { result } = renderHook(() =>
      useForm({
        schema: strict,
        criteriaMode: 'all',
        defaultValues: { password: 'abc' },
      })
    );
    await act(async () => {
      await result.current.trigger();
    });
    const error = result.current.getFieldState('password').error;
    expect(error?.message).toBe('At least 8 characters');
    expect(Object.values(error?.types ?? {})).toEqual([
      'At least 8 characters',
      'Needs a digit',
    ]);
  });

  it('takes any Standard Schema validator, not only zod', async () => {
    const byHand = {
      '~standard': {
        version: 1 as const,
        vendor: 'test',
        validate: (value: unknown) => {
          const name = (value as { name: string }).name;
          return name
            ? { value: { name: name.toUpperCase() } }
            : { issues: [{ message: 'Name it', path: ['name'] }] };
        },
        types: undefined as unknown as {
          input: { name: string };
          output: { name: string };
        },
      },
    };
    const { result } = renderHook(() =>
      useForm({ schema: byHand, defaultValues: { name: '' } })
    );
    await act(async () => {
      await result.current.trigger();
    });
    expect(result.current.getFieldState('name').error?.message).toBe('Name it');
    const onValid = vi.fn();
    await act(async () => {
      result.current.setValue('name', 'ada');
      await result.current.handleSubmit(onValid)();
    });
    expect(onValid.mock.calls[0][0]).toEqual({ name: 'ADA' });
  });

  it("is React Hook Form's hook without a schema", async () => {
    const resolver = vi.fn(async (values: { name: string }) => ({
      values,
      errors: {},
    }));
    const { result } = renderHook(() =>
      useForm<{ name: string }>({ resolver, defaultValues: { name: 'x' } })
    );
    const onValid = vi.fn();
    await act(async () => {
      await result.current.handleSubmit(onValid)();
    });
    expect(resolver).toHaveBeenCalled();
    expect(onValid.mock.calls[0][0]).toEqual({ name: 'x' });

    const bare = renderHook(() => useForm());
    expect(bare.result.current.getValues()).toEqual({});
  });

  it('keeps one resolver while the schema stays the same', () => {
    const { result, rerender } = renderHook(() =>
      useForm({ schema, defaultValues: { email: '', age: '' } })
    );
    const first = result.current.control._options.resolver;
    rerender();
    expect(first).toBeTypeOf('function');
    expect(result.current.control._options.resolver).toBe(first);
  });

  describe('with both a schema and a resolver', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    afterEach(() => warn.mockClear());
    afterAll(() => warn.mockRestore());

    const both = () => {
      const resolver = vi.fn();
      // The types refuse the pair, so a JavaScript caller is who gets here.
      const options = {
        schema,
        resolver,
        defaultValues: { email: 'nope', age: '30' },
      } as unknown as { schema: typeof schema };
      return { resolver, options };
    };

    it('uses the schema and warns in development', async () => {
      const { resolver, options } = both();
      const { result, rerender } = renderHook(() => useForm(options));
      await act(async () => {
        await result.current.trigger();
      });
      expect(resolver).not.toHaveBeenCalled();
      expect(result.current.getFieldState('email').error?.message).toBe(
        'Enter an email address'
      );
      rerender();
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toMatch(/both `schema` and `resolver`/);
    });

    it('stays quiet in production', () => {
      vi.stubEnv('NODE_ENV', 'production');
      try {
        renderHook(() => useForm(both().options));
        expect(warn).not.toHaveBeenCalled();
      } finally {
        vi.unstubAllEnvs();
      }
    });

    it('stays quiet, and renders, where there is no process to read', () => {
      // A page that imports the module from a CDN has no `process`.
      vi.stubGlobal('process', undefined);
      try {
        const { result } = renderHook(() => useForm(both().options));
        expect(result.current.control).toBeDefined();
        expect(warn).not.toHaveBeenCalled();
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });

  it('does not warn for a schema alone', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderHook(() =>
      useForm({ schema, defaultValues: { email: '', age: '' } })
    );
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

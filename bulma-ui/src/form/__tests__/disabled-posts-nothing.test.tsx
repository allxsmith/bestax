import type React from 'react';
import { render, screen } from '@testing-library/react';
import { Fieldset } from '../Fieldset';
import { Rate } from '../Rate';
import { Taginput } from '../Taginput';

// A disabled field posts nothing. These controls post through hidden inputs,
// which have to be disabled with the control for that to hold (#2921).
const controls: [
  string,
  (props: { disabled?: boolean }) => React.ReactElement,
  string[],
][] = [
  ['Rate', props => <Rate name="field" defaultValue={3} {...props} />, ['3']],
  [
    'Taginput',
    props => <Taginput name="field" defaultValue={['a', 'b']} {...props} />,
    ['a', 'b'],
  ],
];

const posted = () =>
  new FormData(screen.getByTestId<HTMLFormElement>('form')).getAll('field');

describe.each(controls)('%s in a form', (_name, renderControl, values) => {
  it('posts its value while enabled', () => {
    render(<form data-testid="form">{renderControl({})}</form>);
    expect(posted()).toEqual(values);
  });

  it('posts nothing while disabled', () => {
    render(<form data-testid="form">{renderControl({ disabled: true })}</form>);
    expect(posted()).toEqual([]);
  });

  // The browser already drops everything in a disabled fieldset, so this
  // one reads the attribute, which is what the Fieldset's context sets.
  it('disables its hidden inputs inside a disabled Fieldset', () => {
    const { container } = render(
      <form data-testid="form">
        <Fieldset legend="Group" disabled>
          {renderControl({})}
        </Fieldset>
      </form>
    );
    const hidden = container.querySelectorAll('input[type="hidden"]');
    expect(hidden).toHaveLength(values.length);
    hidden.forEach(input => expect(input).toHaveAttribute('disabled'));
    expect(posted()).toEqual([]);
  });

  it('posts again once it is enabled', () => {
    const { rerender } = render(
      <form data-testid="form">{renderControl({ disabled: true })}</form>
    );
    rerender(<form data-testid="form">{renderControl({})}</form>);
    expect(posted()).toEqual(values);
  });
});

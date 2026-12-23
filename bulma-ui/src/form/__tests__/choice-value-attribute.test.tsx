import type React from 'react';
import { render, screen } from '@testing-library/react';
import { Checkbox } from '../Checkbox';
import { CheckboxCard } from '../CheckboxCard';
import { Radio } from '../Radio';
import { RadioCard } from '../RadioCard';

// React 18 writes `value={undefined}` on an input as `value=""`, and React 19
// leaves the attribute out. With the empty attribute a checked box or radio
// posts '' where the browser would send 'on' (#3035). CI's React 18 leg is
// where the first two tests of each block fail without the fix.
type ChoiceProps = {
  name?: string;
  value?: string;
  defaultChecked?: boolean;
};

const choices: [string, string, (props: ChoiceProps) => React.ReactElement][] =
  [
    ['Checkbox', 'checkbox', props => <Checkbox {...props}>Pick</Checkbox>],
    [
      'CheckboxCard',
      'checkbox',
      props => <CheckboxCard title="Pick" {...props} />,
    ],
    ['Radio', 'radio', props => <Radio {...props}>Pick</Radio>],
    ['RadioCard', 'radio', props => <RadioCard title="Pick" {...props} />],
  ];

describe.each(choices)('%s value attribute', (_name, role, renderChoice) => {
  it('leaves the attribute out when no value is given', () => {
    render(renderChoice({}));
    expect(screen.getByRole(role)).not.toHaveAttribute('value');
  });

  it("posts 'on' when checked with no value", () => {
    render(
      <form data-testid="form">
        {renderChoice({ name: 'choice', defaultChecked: true })}
      </form>
    );
    const data = new FormData(screen.getByTestId<HTMLFormElement>('form'));
    expect(data.get('choice')).toBe('on');
  });

  it('writes an empty string the caller passes', () => {
    render(
      <form data-testid="form">
        {renderChoice({ name: 'choice', value: '', defaultChecked: true })}
      </form>
    );
    expect(screen.getByRole(role)).toHaveAttribute('value', '');
    const data = new FormData(screen.getByTestId<HTMLFormElement>('form'));
    expect(data.get('choice')).toBe('');
  });

  it('writes a value the caller passes', () => {
    render(renderChoice({ value: 'a' }));
    expect(screen.getByRole(role)).toHaveAttribute('value', 'a');
  });
});

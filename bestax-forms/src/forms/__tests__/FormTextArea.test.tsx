import { render, screen } from '@testing-library/react';
import { Form } from '../Form';
import { FormTextArea } from '../FormTextArea';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

describeBoundControl({
  title: 'FormTextArea',
  render: props => <FormTextArea name="field" {...props} />,
  empty: '',
  sample: 'One line',
  changed: 'One line\nand another',
  change: (user, control) => user.type(control, '{Enter}and another'),
  onChange: 'event',
  className: 'textarea',
});

describe('FormTextArea', () => {
  it("passes TextArea's own props through", () => {
    function Probe() {
      const form = useForm({ defaultValues: { bio: '' } });
      return (
        <Form form={form} onSubmit={() => {}}>
          <FormTextArea
            name="bio"
            label="Bio"
            rows={7}
            placeholder="A few words"
            hasFixedSize
            color="info"
          />
        </Form>
      );
    }
    render(<Probe />);
    const area = screen.getByLabelText('Bio');
    expect(area.tagName).toBe('TEXTAREA');
    expect(area).toHaveAttribute('rows', '7');
    expect(area).toHaveAttribute('placeholder', 'A few words');
    expect(area).toHaveClass('is-info', 'has-fixed-size');
  });
});

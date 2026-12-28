// Every component that keeps a ref of its own on the element it forwards a
// ref to merges the two through `useMergedRef` (`helpers/mergeRefs.ts`). This
// holds each of those components to what that promises a caller: an object
// ref set to the element and cleared on unmount, and a callback ref called
// with the element and, on unmount, either with null or, when it returned a
// cleanup, with nothing, the cleanup running in its place. That is the same
// on React 18 and 19, so nothing here branches on React.version.
import React from 'react';
import { render, screen } from '@testing-library/react';
import { Autocomplete } from '../form/Autocomplete';
import { Checkbox } from '../form/Checkbox';
import { CheckboxCard } from '../form/CheckboxCard';
import { ColorInput } from '../form/ColorInput';
import { ColorPicker } from '../form/ColorPicker';
import { Combobox } from '../form/Combobox';
import { DateInput } from '../form/DateInput';
import { DateRangeInput } from '../form/DateRangeInput';
import { MultiDateInput } from '../form/MultiDateInput';
import { DateTimeInput } from '../form/DateTimeInput';
import { Dropzone } from '../form/Dropzone';
import { Numberinput } from '../form/Numberinput';
import { PinInput } from '../form/PinInput';
import { Taginput } from '../form/Taginput';
import { TextAreaBase } from '../form/TextAreaBase';
import { TimeInput } from '../form/TimeInput';
import { TimeRangeInput } from '../form/TimeRangeInput';
import { DateTimeRangeInput } from '../form/DateTimeRangeInput';
import { Splitter } from '../layout/Splitter';
import { Command } from '../components/Command';
import { Lightbox } from '../components/Lightbox';
import { Navbar } from '../components/Navbar';
import { ScrollArea } from '../components/ScrollArea';
import { SegmentedControl } from '../components/SegmentedControl';
import { TableOfContents } from '../components/TableOfContents';
import { TreeView } from '../components/TreeView';

type AnyRef = React.Ref<never>;

interface Case {
  /** Renders the component with `ref` on the part under test. */
  el: (ref: AnyRef) => React.ReactElement;
  /** The element the ref should get. */
  target: () => Element;
}

const input =
  (selector = 'input') =>
  () =>
    document.querySelector(`${selector}:not([type="hidden"])`) as Element;
const one = (selector: string) => () =>
  document.querySelector(selector) as Element;

const ACTIONS = [{ id: 'open', label: 'Open file' }];
const PHOTOS = [{ src: '/harbour.jpg', alt: 'Harbour at dusk' }];

// Each takes the ref as `never`, which every component's ref accepts, so
// one table holds parts whose elements differ.
const CASES: Record<string, Case> = {
  Autocomplete: {
    el: ref => <Autocomplete data={['Apple']} ref={ref} />,
    target: input(),
  },
  Checkbox: {
    el: ref => <Checkbox ref={ref}>Ref</Checkbox>,
    target: input('input[type="checkbox"]'),
  },
  CheckboxCard: {
    el: ref => <CheckboxCard ref={ref} title="Ref" />,
    target: input(),
  },
  ColorInput: {
    el: ref => <ColorInput ref={ref} aria-label="Color" />,
    target: () => screen.getByRole('combobox', { name: 'Color' }),
  },
  'ColorPicker.Area': {
    el: ref => (
      <ColorPicker>
        <ColorPicker.Area ref={ref} />
      </ColorPicker>
    ),
    target: one('.color-area'),
  },
  'ColorPicker.HueSlider': {
    el: ref => (
      <ColorPicker>
        <ColorPicker.HueSlider ref={ref} />
      </ColorPicker>
    ),
    target: one('.color-slider.is-hue'),
  },
  'ColorPicker.AlphaSlider': {
    el: ref => (
      <ColorPicker>
        <ColorPicker.AlphaSlider ref={ref} />
      </ColorPicker>
    ),
    target: one('.color-slider.is-alpha'),
  },
  'ColorPicker.Swatches': {
    el: ref => (
      <ColorPicker swatches={['red']}>
        <ColorPicker.Swatches ref={ref} />
      </ColorPicker>
    ),
    target: () => screen.getByRole('radiogroup'),
  },
  Combobox: {
    el: ref => (
      <Combobox label="Country" ref={ref}>
        <Combobox.Input />
      </Combobox>
    ),
    target: one('.combobox'),
  },
  'Combobox.Input': {
    el: ref => (
      <Combobox label="Country">
        <Combobox.Input ref={ref} />
      </Combobox>
    ),
    target: () => screen.getByRole('combobox'),
  },
  Command: {
    el: ref => <Command actions={ACTIONS} ref={ref} />,
    target: one('.command'),
  },
  'Command.Input': {
    el: ref => (
      <Command>
        <Command.Input ref={ref} />
      </Command>
    ),
    target: () => screen.getByRole('combobox'),
  },
  'Command.Dialog': {
    el: ref => <Command.Dialog open actions={ACTIONS} ref={ref} />,
    target: () => screen.getByRole('dialog'),
  },
  DateInput: { el: ref => <DateInput ref={ref} />, target: input() },
  DateRangeInput: { el: ref => <DateRangeInput ref={ref} />, target: input() },
  MultiDateInput: { el: ref => <MultiDateInput ref={ref} />, target: input() },
  DateTimeInput: { el: ref => <DateTimeInput ref={ref} />, target: input() },
  DateTimeRangeInput: {
    el: ref => <DateTimeRangeInput ref={ref} />,
    target: input(),
  },
  Dropzone: {
    el: ref => <Dropzone ref={ref} />,
    target: input('input[type="file"]'),
  },
  Lightbox: {
    el: ref => <Lightbox items={PHOTOS} defaultOpen ref={ref} />,
    target: () => screen.getByRole('dialog'),
  },
  'Lightbox.Trigger': {
    el: ref => (
      <Lightbox items={PHOTOS}>
        <Lightbox.Trigger index={0} ref={ref}>
          View
        </Lightbox.Trigger>
      </Lightbox>
    ),
    target: () => screen.getByRole('button', { name: 'View' }),
  },
  'Navbar.Dropdown': {
    el: ref => (
      <Navbar.Dropdown ref={ref}>
        <Navbar.Item as="a">More</Navbar.Item>
        <Navbar.DropdownMenu>
          <Navbar.Item href="#a">A</Navbar.Item>
        </Navbar.DropdownMenu>
      </Navbar.Dropdown>
    ),
    target: one('.has-dropdown'),
  },
  Numberinput: {
    el: ref => <Numberinput defaultValue={5} ref={ref} />,
    target: input(),
  },
  PinInput: { el: ref => <PinInput label="Code" ref={ref} />, target: input() },
  ScrollArea: {
    el: ref => (
      <ScrollArea ref={ref}>
        <p>Notes</p>
      </ScrollArea>
    ),
    target: one('.scroll-area-viewport'),
  },
  'SegmentedControl.Segment': {
    el: ref => (
      <SegmentedControl aria-label="View">
        <SegmentedControl.Segment value="list" ref={ref}>
          List
        </SegmentedControl.Segment>
      </SegmentedControl>
    ),
    target: () => screen.getByRole('radio', { name: 'List' }),
  },
  Splitter: {
    el: ref => (
      <Splitter ref={ref}>
        <Splitter.Pane label="A">A</Splitter.Pane>
        <Splitter.Pane label="B">B</Splitter.Pane>
      </Splitter>
    ),
    target: one('.splitter'),
  },
  TableOfContents: {
    el: ref => (
      <TableOfContents
        items={[{ id: 'install', label: 'Install' }]}
        ref={ref}
      />
    ),
    target: () => screen.getByRole('navigation'),
  },
  Taginput: { el: ref => <Taginput ref={ref} />, target: input() },
  TextAreaBase: {
    el: ref => <TextAreaBase aria-label="Message" ref={ref} />,
    target: one('textarea'),
  },
  TimeInput: { el: ref => <TimeInput ref={ref} />, target: input() },
  TimeRangeInput: { el: ref => <TimeRangeInput ref={ref} />, target: input() },
  TreeView: {
    el: ref => (
      <TreeView aria-label="Files" ref={ref}>
        <TreeView.Item value="a" label="A" />
      </TreeView>
    ),
    target: () => screen.getByRole('tree'),
  },
  'TreeView.Item': {
    el: ref => (
      <TreeView aria-label="Files">
        <TreeView.Item value="a" label="A" ref={ref} />
      </TreeView>
    ),
    target: () => screen.getByRole('treeitem'),
  },
};

describe.each(Object.entries(CASES))('%s', (_name, { el, target }) => {
  it('sets an object ref to the element, and to null on unmount', () => {
    const ref = React.createRef<Element>();
    const { unmount } = render(el(ref as AnyRef));
    expect(ref.current).toBe(target());
    unmount();
    expect(ref.current).toBeNull();
  });

  it('calls a callback ref with the element, and with null on unmount', () => {
    const ref = vi.fn();
    const { unmount } = render(el(ref as AnyRef));
    expect(ref.mock.calls).toEqual([[target()]]);
    unmount();
    expect(ref).toHaveBeenLastCalledWith(null);
  });

  it('runs the cleanup a callback ref returns on unmount, in place of a call with null', () => {
    const cleanup = vi.fn();
    const ref = vi.fn(() => cleanup);
    const { unmount } = render(el(ref as AnyRef));
    const element = target();
    expect(cleanup).not.toHaveBeenCalled();
    unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(ref.mock.calls).toEqual([[element]]);
  });
});

// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-16489
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/columns/Column.tsx
// component=Column
// From specs/Column.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const size = instance.getEnum('size', {
  default: 'default',
  narrow: 'narrow',
  full: 'full',
  'four-fifths': 'four-fifths',
  'three-quarters': 'three-quarters',
  'two-thirds': 'two-thirds',
  'three-fifths': 'three-fifths',
  half: 'half',
  'two-fifths': 'two-fifths',
  'one-third': 'one-third',
  'one-quarter': 'one-quarter',
  'one-fifth': 'one-fifth',
  '1': '1',
  '2': '2',
  '3': '3',
  '4': '4',
  '5': '5',
  '6': '6',
  '7': '7',
  '8': '8',
  '9': '9',
  '10': '10',
  '11': '11',
  '12': '12',
});

export default {
  example: code(
    jsx(
      'Column',
      {
        size: instance.getEnum('size', {
          default: undefined,
          narrow: undefined,
          full: 'full',
          'four-fifths': 'four-fifths',
          'three-quarters': 'three-quarters',
          'two-thirds': 'two-thirds',
          'three-fifths': 'three-fifths',
          half: 'half',
          'two-fifths': 'two-fifths',
          'one-third': 'one-third',
          'one-quarter': 'one-quarter',
          'one-fifth': 'one-fifth',
          '1': '1',
          '2': '2',
          '3': '3',
          '4': '4',
          '5': '5',
          '6': '6',
          '7': '7',
          '8': '8',
          '9': '9',
          '10': '10',
          '11': '11',
          '12': '12',
        }),
        isNarrow: size === 'narrow',
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Column')],
  id: 'Columns/Column',
  metadata: { nestable: true },
};

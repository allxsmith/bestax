// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-71700
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/columns/Columns.tsx
// component=Columns
// From specs/Columns.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const isVCentered = instance.getBoolean('isVCentered');

export default {
  example: code(
    jsx(
      'Columns',
      {
        isVCentered,
        gap: instance.getEnum('gap', {
          default: undefined,
          '0': '0',
          '1': '1',
          '2': '2',
          '3': '3',
          '4': '4',
          '5': '5',
          '6': '6',
          '7': '7',
          '8': '8',
        }),
      },
      [
        instance.getEnum('split', {
          halves: jsx('', {}, [
            jsx('Columns.Column', {}, [slot(instance, 'column1')]),
            jsx('Columns.Column', {}, [slot(instance, 'column2')]),
          ]),
          thirds: jsx('', {}, [
            jsx('Columns.Column', {}, [slot(instance, 'column1')]),
            jsx('Columns.Column', {}, [slot(instance, 'column2')]),
            jsx('Columns.Column', {}, [slot(instance, 'column3')]),
          ]),
          quarters: jsx('', {}, [
            jsx('Columns.Column', {}, [slot(instance, 'column1')]),
            jsx('Columns.Column', {}, [slot(instance, 'column2')]),
            jsx('Columns.Column', {}, [slot(instance, 'column3')]),
            jsx('Columns.Column', {}, [slot(instance, 'column4')]),
          ]),
          'quarter-auto': jsx('', {}, [
            jsx('Columns.Column', { size: 'one-quarter' }, [
              slot(instance, 'column1'),
            ]),
            jsx('Columns.Column', {}, [slot(instance, 'column2')]),
          ]),
          'auto-quarter': jsx('', {}, [
            jsx('Columns.Column', {}, [slot(instance, 'column1')]),
            jsx('Columns.Column', { size: 'one-quarter' }, [
              slot(instance, 'column2'),
            ]),
          ]),
          'third-auto': jsx('', {}, [
            jsx('Columns.Column', { size: 'one-third' }, [
              slot(instance, 'column1'),
            ]),
            jsx('Columns.Column', {}, [slot(instance, 'column2')]),
          ]),
          'auto-third': jsx('', {}, [
            jsx('Columns.Column', {}, [slot(instance, 'column1')]),
            jsx('Columns.Column', { size: 'one-third' }, [
              slot(instance, 'column2'),
            ]),
          ]),
          'quarter-auto-quarter': jsx('', {}, [
            jsx('Columns.Column', { size: 'one-quarter' }, [
              slot(instance, 'column1'),
            ]),
            jsx('Columns.Column', {}, [slot(instance, 'column2')]),
            jsx('Columns.Column', { size: 'one-quarter' }, [
              slot(instance, 'column3'),
            ]),
          ]),
        }),
      ]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Columns')],
  id: 'Columns/Columns/Split',
  metadata: { nestable: true },
};

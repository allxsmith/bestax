// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-83569
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Pagination.tsx
// component=Pagination
// From specs/Pagination.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const rounded = instance.getBoolean('rounded');

export default {
  example: code(
    jsx(
      'Pagination',
      {
        size: instance.getEnum('size', {
          normal: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
        align: instance.getEnum('align', {
          left: undefined,
          centered: 'centered',
          right: 'right',
        }),
        rounded,
      },
      [
        jsx('Pagination.Previous', {}, ['Previous']),
        jsx('Pagination.Next', {}, ['Next']),
        jsx('Pagination.List', {}, [parts(instance, 'list')]),
      ]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Pagination')],
  id: 'Components/Pagination',
  metadata: { nestable: true },
};

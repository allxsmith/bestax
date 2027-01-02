// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-37129
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Breadcrumb.tsx
// component=Breadcrumb
// From specs/Breadcrumb.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'Breadcrumb',
      {
        separator: instance.getEnum('separator', {
          default: undefined,
          arrow: 'arrow',
          bullet: 'bullet',
          dot: 'dot',
          succeeds: 'succeeds',
        }),
        size: instance.getEnum('size', {
          normal: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
        alignment: instance.getEnum('alignment', {
          left: undefined,
          centered: 'centered',
          right: 'right',
        }),
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Breadcrumb')],
  id: 'Components/Breadcrumb',
  metadata: { nestable: true },
};

// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-93275
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Command.tsx
// component=Command
// From specs/Command.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=typed
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  typed: 'typed',
  loading: 'loading',
  noResults: 'noResults',
});
const empty = instance.getString('empty');

export default {
  example: code(
    jsx('Command', {}, [
      jsx('Command.Input', {
        iconLeftName: 'search',
        placeholder: 'Search or run a command',
        isLoading: state === 'loading',
      }),
      state === 'noResults'
        ? jsx('Command.Empty', {}, [empty])
        : jsx('Command.List', {}, [parts(instance, 'children')]),
    ])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Command')],
  id: 'Components/Command',
  metadata: { nestable: true },
};

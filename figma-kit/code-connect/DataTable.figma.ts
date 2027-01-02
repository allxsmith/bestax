// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=45-97951
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/DataTable.tsx
// component=DataTable
// From specs/DataTable.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const caption = instance.getString('caption');
const hasSearch = instance.getBoolean('hasSearch');
const hasToolbar = instance.getBoolean('hasToolbar');
const hasPagination = instance.getBoolean('hasPagination');
const isStriped = instance.getBoolean('isStriped');
const isNarrow = instance.getBoolean('isNarrow');
const state = instance.getEnum('state', {
  default: 'default',
  sorted: 'sorted',
  selected: 'selected',
  loading: 'loading',
  empty: 'empty',
  noResults: 'noResults',
});
const hasActions = instance.getBoolean('hasActions');

export default {
  example: code(
    jsx('DataTable', {
      caption,
      columns: raw('columns'),
      isFullwidth: true,
      hasSearch: hasToolbar && hasSearch,
      selectionMode: 'multiple',
      pageSize: hasPagination && 5,
      isStriped,
      isNarrow,
      data: raw('data'),
      loading: state === 'loading',
      defaultSort:
        state === 'sorted' &&
        raw("[{ id: 'amount', direction: 'descending' }]"),
      defaultSelected: state === 'selected' && raw("['INV-1041', 'INV-1039']"),
      toolbar: hasToolbar && hasActions && raw('toolbar'),
      empty: state === 'empty' && raw('empty'),
      noResults: state === 'noResults' && raw('noResults'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'DataTable')],
  id: 'Components/DataTable',
  metadata: { nestable: true },
};

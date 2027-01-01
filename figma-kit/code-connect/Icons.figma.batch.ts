// Every icon of the kit, from registry/icons.json by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const { name, variant } = figma.batch;

export default {
  example: code(jsx('Icon', { name, variant })),
  imports: from('@allxsmith/bestax-bulma', 'Icon'),
  id: 'Icons',
  // what a component that takes an icon by its name reads
  metadata: { nestable: true, props: { name, variant } },
};

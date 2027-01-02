// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-41499
// source=https://github.com/allxsmith/bestax/blob/main/bestax-ai/src/ai/FileCard.tsx
// component=FileCard
// From specs/FileCard.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=focused
import figma from 'figma';
import { code, from, glyph, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const name = instance.getString('name');
const preview = instance.getEnum('preview', {
  document: 'document',
  image: 'image',
  icon: 'icon',
});
const icon = glyph(instance, 'icon');
const onRemove = instance.getBoolean('onRemove');
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  uploading: 'uploading',
  error: 'error',
});
const error = instance.getString('error');

export default {
  example: code(
    jsx('FileCard', {
      file: {
        name: name,
        size: 2310000,
        mediaType: preview === 'image' && 'image/jpeg',
        url:
          preview === 'image'
            ? '/img/carousel/carousel-banner-1-1by1.jpg'
            : 'https://example.com/sky-survey',
      },
      icon: preview === 'icon' && jsx('Icon', icon),
      onRemove: onRemove && raw('handleRemove'),
      isUploading: state === 'uploading',
      progress: state === 'uploading' && 50,
      error: state === 'error' && error,
    })
  ),
  imports: [
    ...from('@allxsmith/bestax-ai', 'FileCard'),
    ...from('@allxsmith/bestax-bulma', preview === 'icon' && 'Icon'),
  ],
  id: 'AI/FileCard',
  metadata: { nestable: true },
};

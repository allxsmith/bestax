import { Gone } from '../composites/Gone';

export const NotFound = () => (
  <Gone
    title="There’s no page here"
    words="The address may have a letter wrong."
    back={{ to: '/', name: 'Back to the line' }}
  />
);

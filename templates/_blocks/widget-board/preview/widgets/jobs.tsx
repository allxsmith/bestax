import { ListItem, UnorderedList } from '@allxsmith/bestax-bulma';
import { defineWidget } from '../blocks/widget-board';

const JOBS = ['Thin the carrots', 'Mend the gate', 'Turn the compost'];

export const jobs = defineWidget({
  id: 'jobs',
  name: 'This week’s jobs',
  about: 'What needs doing on the plot.',
  icon: 'list-check',
  sizes: ['tall', 'large'],
  component: () => (
    <UnorderedList mt="2" mb="auto">
      {JOBS.map(job => (
        <ListItem key={job}>{job}</ListItem>
      ))}
    </UnorderedList>
  ),
});

import { useState } from 'react';
import {
  Container,
  Paragraph,
  Section,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { SearchBar, type SearchField } from './blocks/search-bar';

const DISTANCES = [
  { value: '5', label: 'Within 5 miles' },
  { value: '25', label: 'Within 25 miles' },
  { value: 'any', label: 'Any distance' },
];

// The block on its own: the card a hero holds, then the band over results,
// which folds to one line on a phone.
export default function App() {
  const [what, setWhat] = useState('designer');
  const [where, setWhere] = useState('Sablewater');
  const [within, setWithin] = useState('25');
  const [searched, setSearched] = useState('nothing yet');
  // What the last search ran with, which the folded band says.
  const [last, setLast] = useState({ what, where, within });
  const fields: SearchField[] = [
    {
      id: 'what',
      label: 'What',
      icon: 'magnifying-glass',
      placeholder: 'Job title, skill or company',
      value: what,
      onChange: setWhat,
      grow: 2,
    },
    {
      id: 'where',
      label: 'Where',
      icon: 'location-dot',
      placeholder: 'Town or "remote"',
      value: where,
      onChange: setWhere,
      suggestions: ['Sablewater', 'Brackenport', 'Fennick Hollow', 'Remote'],
    },
    {
      id: 'within',
      label: 'Distance',
      icon: 'route',
      value: within,
      onChange: setWithin,
      options: DISTANCES,
    },
  ];
  const search = (values: Record<string, string>) => {
    setLast({ what: values.what, where: values.where, within: values.within });
    setSearched(Object.values(values).join(', '));
  };
  return (
    <>
      <Section>
        <Container>
          <Title as="h1" textSize="4">
            Search bar
          </Title>
          <SearchBar
            variant="card"
            label="Search jobs"
            buttonLabel="Search jobs"
            fields={fields}
            onSearch={search}
            foot={
              <Tags mt="3">
                <Tag isRounded>Remote</Tag>
                <Tag isRounded>Design</Tag>
                <Tag isRounded>Part time</Tag>
              </Tags>
            }
          />
        </Container>
      </Section>
      <Section>
        <Container>
          <Title as="h2" textSize="5">
            A band over results
          </Title>
          <SearchBar
            label="Search jobs"
            fields={fields}
            onSearch={search}
            summary={[
              last.what || 'Any job',
              `${last.where || 'Anywhere'} · ${DISTANCES.find(d => d.value === last.within)?.label}`,
            ]}
          />
          <Paragraph role="status" mt="4">
            Searched for: {searched}
          </Paragraph>
        </Container>
      </Section>
    </>
  );
}

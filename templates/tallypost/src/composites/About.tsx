// Beside a conversation: who wrote, and what's happened to it so far.
import {
  DescriptionList,
  Paragraph,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import type { Conversation } from '../data/seed';
import { whenInFull } from '../dates';

export function About({ mail: { person } }: { mail: Conversation }) {
  const [first] = person.name.replace(/^Coach /, '').split(' ');
  return (
    <>
      <Title as="h2" textSize="6" mb="2">
        About {first}
      </Title>
      <DescriptionList orientation="horizontal" className="facts">
        {[['Email', person.email], ...person.facts].map(([term, detail]) => (
          <DescriptionList.Item key={term} label={term}>
            {detail}
          </DescriptionList.Item>
        ))}
      </DescriptionList>
    </>
  );
}

export function Happened({ mail: { happened } }: { mail: Conversation }) {
  return (
    <>
      <Title as="h2" textSize="6" mb="2">
        What’s happened
      </Title>
      <ul role="list">
        {[...happened].reverse().map(one => (
          <li key={one.id}>
            <Paragraph textSize="7" mb="2">
              {one.text} <Span className="quiet">{whenInFull(one.at)}</Span>
            </Paragraph>
          </li>
        ))}
      </ul>
    </>
  );
}

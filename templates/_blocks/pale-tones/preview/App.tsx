import {
  Block,
  Container,
  Icon,
  Notification,
  Section,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { PaleNotice, PaleTag, type PaleColor } from './blocks/pale-tones';

// The block on its own, for an invented bakery's order board: each color as a
// tag and a notice, and the grey one. The tests compare them with the plain
// components they stand in for, which the page draws at #plain.

const ORDERS: { color?: PaleColor; icon: string; tag: string; note: string }[] =
  [
    {
      color: 'primary',
      icon: 'star',
      tag: 'Regular',
      note: 'Ines has ordered every Friday since spring.',
    },
    {
      color: 'link',
      icon: 'truck',
      tag: 'Out for delivery',
      note: 'The van is two streets away.',
    },
    {
      color: 'info',
      icon: 'clock',
      tag: 'In the oven',
      note: 'Six rye loaves come out at half past nine.',
    },
    {
      color: 'success',
      icon: 'check',
      tag: 'Ready',
      note: 'The seeded sourdough is on the shelf.',
    },
    {
      color: 'warning',
      icon: 'triangle-exclamation',
      tag: 'Low on flour',
      note: 'One sack of spelt left until Tuesday.',
    },
    {
      color: 'danger',
      icon: 'xmark',
      tag: 'Cancelled',
      note: 'The wedding cake for Saturday is off.',
    },
    { icon: 'moon', tag: 'Closed', note: 'We bake again on Wednesday.' },
  ];

export default function App() {
  const plain = window.location.hash === '#plain';
  return (
    <Section>
      <Container breakpoint="desktop">
        <Title>Today at the bakery</Title>
        <Tags>
          {ORDERS.map(({ color, icon, tag }) => {
            const body = (
              <>
                <Icon name={icon} size="small" />
                <span>{tag}</span>
              </>
            );
            return plain ? (
              <Tag key={tag} color={color} isLight size="medium">
                {body}
              </Tag>
            ) : (
              <PaleTag key={tag} color={color} size="medium">
                {body}
              </PaleTag>
            );
          })}
        </Tags>
        {ORDERS.map(({ color, tag, note }) => (
          <Block key={tag}>
            {plain ? (
              <Notification color={color} isLight>
                <strong>{tag}.</strong> {note}
              </Notification>
            ) : (
              <PaleNotice color={color}>
                <strong>{tag}.</strong> {note}
              </PaleNotice>
            )}
          </Block>
        ))}
      </Container>
    </Section>
  );
}

import { Link, useNavigate, useParams } from 'react-router';
import {
  Block,
  Button,
  Buttons,
  Container,
  Paragraph,
  Section,
} from '@allxsmith/bestax-bulma';
import { repairs } from '../aftercare';
import { OrderProgress } from '../blocks/checkout';
import { DisplayTitle } from '../composites/DisplayTitle';
import { OrderMissing } from '../composites/OrderMissing';
import { PostLabel } from '../composites/PostLabel';
import { soft } from '../composites/soft';
import { FAULTS } from '../data/repairs';
import { dayWords, daysFrom } from '../data/store';
import { useKept } from '../list';

/** A repair that was booked: its label, and what happens next. */
export function RepairStatus() {
  const { id } = useParams();
  const navigate = useNavigate();
  const held = useKept(repairs);
  const made = held.find(each => each.id === id);
  if (!made) return <OrderMissing what="repair" />;
  const booked = new Date(made.bookedAt);
  const days = FAULTS.find(each => each.name === made.what)?.days ?? 21;
  return (
    <Section>
      <Container breakpoint="tablet" isMax>
        <Block textAlign="centered" mb="5">
          <DisplayTitle as="h1" textSize="1" mb="3">
            Repair {made.id} is booked
          </DisplayTitle>
          <Paragraph>
            {made.piece}. {made.what}: {made.text}
          </Paragraph>
        </Block>
        <PostLabel id={made.id} from={made.address} />
        <OrderProgress
          current={1}
          steps={[
            { label: 'Booked', when: dayWords(booked) },
            { label: 'Mail it to us', when: 'When you’re ready' },
            {
              label: made.look === 'show' ? 'Mended, on show' : 'Mended',
              when: 'We email you',
            },
            {
              label: 'Home again',
              when: `About ${dayWords(daysFrom(booked, days))}`,
            },
          ]}
        />
        <Buttons isCentered>
          <Button as={Link} to="/repairs">
            Back to repairs
          </Button>
          <Button
            {...soft('danger')}
            onClick={() => {
              repairs.set(held.filter(each => each.id !== made.id));
              void navigate('/repairs');
            }}
          >
            Cancel this repair
          </Button>
        </Buttons>
      </Container>
    </Section>
  );
}

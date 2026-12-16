import {
  Button,
  Container,
  Icon,
  Input,
  Section,
  Tag,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from './blocks/call-to-action';

// The block on its own: the split layout on primary, and the centered one
// on primary's dark shade, over a form.
export default function App() {
  return (
    <Section>
      <Container>
        <CallToAction
          eyebrow={
            <Tag isRounded color="white">
              <Icon name="gift" size="small" />
              <span>Members</span>
            </Tag>
          }
          title="Join the reading club for $5 a month"
          text="A book a month, chosen by the staff, with 10% off everything else."
          actions={
            <>
              <Button color="white" size="medium">
                <Icon name="book" />
                <span>Join the club</span>
              </Button>
              <Button color="white" isOutlined size="medium">
                <Icon name="circle-info" />
                <span>How it works</span>
              </Button>
            </>
          }
        />
        <br />
        <CallToAction
          layout="centered"
          tone="deep"
          icon="envelope-open-text"
          title="New books, every Monday"
          text="A short email of what came in last week."
          actions={
            <Input
              type="email"
              placeholder="you@example.com"
              aria-label="Email"
              iconLeftName="envelope"
            />
          }
        />
      </Container>
    </Section>
  );
}

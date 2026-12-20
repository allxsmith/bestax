import {
  Box,
  Button,
  Container,
  Icon,
  Input,
  Section,
  Tag,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from './blocks/call-to-action';

// `?with=art` shows the split layout with a picture beside the words, and
// an icon given too, which isn't shown, for the browser tests.
const withArt =
  new URLSearchParams(window.location.search).get('with') === 'art';

// The block on its own: the split layout on primary, and the centered one
// on primary's dark shade, over a form.
export default function App() {
  if (withArt) {
    return (
      <Section>
        <Container>
          <CallToAction
            icon="envelope-open-text"
            title="Join the reading club for $5 a month"
            text="A book a month, chosen by the staff, with 10% off everything else."
            art={
              <Box shadow="shadowless" p="5" mb="0" data-testid="art">
                <Icon name="book" size="large" textSize="1" />
              </Box>
            }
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
        </Container>
      </Section>
    );
  }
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

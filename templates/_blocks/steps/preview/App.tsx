import {
  Button,
  Container,
  Icon,
  Progress,
  Section,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from './blocks/pale-tones';
import { Steps } from './blocks/steps';

// The block on its own, as an invented community garden's plot sign-up.
export default function App() {
  return (
    <Section bgColor="scheme-main-bis" aria-labelledby="steps-title">
      <Container>
        <Title
          as="h2"
          id="steps-title"
          textSize="3"
          textAlign="centered"
          mb="6"
        >
          From the waiting list to your first harvest
        </Title>
        <Steps
          label="How to get a plot"
          steps={[
            {
              icon: 'file-pen',
              title: 'Apply',
              text: 'Tell us which size of plot you would like and when you can start.',
              picture: (
                <Tags>
                  <PaleTag color="primary">Half plot</PaleTag>
                  <Tag>Full plot</Tag>
                  <Tag>Raised bed</Tag>
                </Tags>
              ),
            },
            {
              icon: 'map-location-dot',
              title: 'Get your plot',
              text: 'We walk you round, hand over the key and show you the water.',
              picture: (
                <Progress value={70} max={100} color="primary" size="small" />
              ),
            },
            {
              icon: 'carrot',
              title: 'Grow',
              text: 'Plant what you like. The shed and the tools are there for everyone.',
              picture: (
                <Button size="small" color="primary">
                  <Icon name="calendar" />
                  <span>See the planting calendar</span>
                </Button>
              ),
            },
          ]}
        />
      </Container>
    </Section>
  );
}

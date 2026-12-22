import {
  Block,
  Button,
  Column,
  Columns,
  Container,
  Icon,
  Section,
} from '@allxsmith/bestax-bulma';
import { CampaignProgress } from './blocks/campaign-progress';

const give = (
  <Button color="primary">
    <Icon name="heart" />
    <span>Give</span>
  </Button>
);

// The block on its own, as an invented village library's drives.
export default function App() {
  return (
    <Section>
      <Container>
        <Block mb="5">
          <CampaignProgress
            layout="wide"
            level="h2"
            title="A roof for the reading room"
            text="Pledges close March 1"
            icon="house-chimney"
            verb="pledged"
            amount={6960}
            goal={24000}
            facts={[{ value: '212', label: 'neighbors' }]}
            action={give}
          />
        </Block>
        <Columns>
          <Column>
            <CampaignProgress
              asTag
              title="A book van for the four villages up the valley"
              icon="van-shuttle"
              color="success"
              amount={31980}
              goal={32000}
              facts={[
                { icon: 'users', value: '640', label: 'donors' },
                { icon: 'hourglass-half', value: '9', label: 'days left' },
              ]}
            />
          </Column>
          <Column>
            <CampaignProgress
              compact
              level="h2"
              title="Apple trees"
              text="For the yard behind the library"
              icon="tree"
              color="success"
              verb="planted"
              currency={null}
              amount={46}
              goal={40}
              action={give}
            />
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

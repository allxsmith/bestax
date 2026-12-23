import { Card, Divider, Paragraph, Span, Title } from '@allxsmith/bestax-bulma';
import { priceText, sizeText, type Home } from '../data/homes';
import { FrontArt } from './Art';
import { Facts } from './Facts';

/** The home a tour is of, beside its day, its time and who shows it. */
export function TourSummary({
  home,
  day,
  time,
  how,
  agent,
}: {
  home: Home;
  day?: string;
  time?: string;
  how: string;
  agent: string;
}) {
  return (
    <Card image={<FrontArt home={home} />}>
      <Title as="h2" textSize="4" mb="1">
        {priceText(home)}
      </Title>
      <Paragraph>
        {home.street}, {home.hood}
      </Paragraph>
      <Span textSize="7" textColor="grey">
        {sizeText(home)}
      </Span>
      <Divider my="3" />
      <Facts
        items={[
          ['Day', day ?? 'Not picked yet', 'calendar'],
          ['Time', time ?? 'Not picked yet', 'clock'],
          ['How', how, how === 'In person' ? 'person-walking' : 'video'],
          ['With', agent, 'user'],
        ]}
      />
    </Card>
  );
}

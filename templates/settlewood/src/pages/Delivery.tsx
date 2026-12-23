import {
  Block,
  Box,
  Card,
  Column,
  Columns,
  Flex,
  Paragraph,
  Span,
  Table,
  Title,
} from '@allxsmith/bestax-bulma';
import { Faq } from '../blocks/faq';
import { Band, IconTile, SectionHead } from '../blocks/marketing-kit';
import { SofaPicture } from '../composites/Pictures';
import { DELIVERY_QUESTIONS, REGIONS } from '../data';
import { weeksLine } from '../delivery';

const FIGURES = [
  { value: '3 to 6', label: 'weeks, order to door' },
  { value: 'Free', label: 'white glove' },
  { value: '100', label: 'nights to decide' },
];

const HOW = [
  {
    icon: 'hammer',
    title: 'We make it',
    text: 'Your frame is built and covered once you order.',
  },
  {
    icon: 'phone',
    title: 'We call you',
    text: 'A few days before, to confirm your day and time.',
  },
  {
    icon: 'truck',
    title: 'Two people bring it',
    text: 'To the room, unwrapped, legs on, packaging gone.',
  },
  {
    icon: 'moon',
    title: 'You live with it',
    text: 'For 100 nights. Not right? We collect it free.',
  },
];

export function Delivery() {
  return (
    <>
      <Band tone="muted">
        <Columns isVCentered gap="6">
          <Column>
            <Title as="h1" textSize="2" mb="3">
              Delivery, the trial and returns
            </Title>
            <Paragraph textSize="5" mb="5">
              We make your sofa to order, bring it to the room you want it in,
              and give you 100 nights to be sure.
            </Paragraph>
            <Columns isMobile gap="3">
              {FIGURES.map(({ value, label }) => (
                <Column key={label}>
                  <Box p="4" fullHeight textAlign="centered">
                    <Span display="block" textSize="4" textWeight="bold">
                      {value}
                    </Span>
                    <Span textSize="7">{label}</Span>
                  </Box>
                </Column>
              ))}
            </Columns>
          </Column>
          <Column>
            <Block className="picture">
              <SofaPicture
                config={{ size: 'loveseat', fabric: 'sage', legs: 'walnut' }}
                view="room"
              />
            </Block>
          </Column>
        </Columns>
      </Band>
      <Band aria-labelledby="how-title">
        <Title as="h2" id="how-title" textSize="3" mb="5">
          How delivery works
        </Title>
        <Columns isMultiline>
          {HOW.map(({ icon, title, text }, at) => (
            <Column key={title} sizeTablet="half" sizeDesktop="one-quarter">
              <Card fullHeight>
                <Card.Content>
                  <Flex justifyContent="space-between" alignItems="center">
                    <IconTile name={icon} />
                    <Span textColor="grey" textWeight="semibold">
                      {at + 1}
                    </Span>
                  </Flex>
                  <Title as="h3" textSize="5" mt="4" mb="2">
                    {title}
                  </Title>
                  <Paragraph>{text}</Paragraph>
                </Card.Content>
              </Card>
            </Column>
          ))}
        </Columns>
      </Band>
      <Band tone="muted" aria-labelledby="where-title">
        <Title as="h2" id="where-title" textSize="3" mb="5">
          Where we deliver
        </Title>
        <Table isFullwidth isNarrow isResponsive>
          <thead>
            <tr>
              <th scope="col">Region</th>
              <th scope="col">Made and delivered</th>
              <th scope="col">White glove</th>
            </tr>
          </thead>
          <tbody>
            {REGIONS.map(region => (
              <tr key={region.id}>
                <th scope="row">{region.label}</th>
                <td>{region.weeks ? weeksLine(region.weeks) : 'Ask us'}</td>
                <td>{region.weeks ? 'Free' : 'Quoted'}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Band>
      <Band id="questions">
        <Faq
          questions={DELIVERY_QUESTIONS}
          head={
            <SectionHead
              align="left"
              title="Questions"
              text="Doors, returns and changing your day."
            />
          }
        />
      </Band>
    </>
  );
}

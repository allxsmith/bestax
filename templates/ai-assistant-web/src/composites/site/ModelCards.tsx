import {
  Card,
  Cell,
  DescriptionList,
  Flex,
  Grid,
  Paragraph,
  Progress,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { IconTile } from '../../blocks/marketing-kit';
import { MODELS } from '../../chat/seed.ts';

/** A model's speed or depth out of five, as a bar a screen reader reads as words. */
function Meter({ label, value }: { label: string; value: number }) {
  return (
    <Progress
      color="primary"
      size="small"
      value={value}
      max={5}
      aria-label={`${label}: ${value} of 5`}
      style={{ width: '8rem' }}
    />
  );
}

/** The three models side by side, each with how fast it answers and how deep it thinks. */
export function ModelCards() {
  return (
    <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={5}>
      {MODELS.map(model => (
        <Cell key={model.id}>
          <Card fullHeight>
            <Card.Content>
              <Flex justifyContent="space-between" alignItems="center" mb="4">
                <IconTile name={model.icon} />
                <Tag
                  isRounded
                  color={model.plan ? 'warning' : undefined}
                  isLight
                >
                  {model.plan ? `${model.plan} and up` : 'Every plan'}
                </Tag>
              </Flex>
              <Title as="h3" textSize="5" mb="2">
                {model.name}
              </Title>
              <Paragraph mb="4">{model.line}.</Paragraph>
              <DescriptionList orientation="horizontal">
                <DescriptionList.Item
                  label="Speed"
                  value={<Meter label="Speed" value={model.speed} />}
                />
                <DescriptionList.Item
                  label="Depth"
                  value={<Meter label="Depth" value={model.depth} />}
                />
              </DescriptionList>
            </Card.Content>
          </Card>
        </Cell>
      ))}
    </Grid>
  );
}

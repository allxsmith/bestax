import {
  Card,
  Flex,
  Paragraph,
  Span,
  Strong,
  Table,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { IconTile } from '../blocks/marketing-kit';
import { WINES } from '../content';

/** The wines in a striped Table, each with its kind, by the glass and the bottle. */
export function WineList() {
  return (
    <Card>
      <Card.Content>
        <Flex alignItems="center" gap="3" mb="4">
          <IconTile name="wine-glass" />
          <div>
            <Title as="h3" textSize="4" textWeight="semibold" mb="0">
              Wine
            </Title>
            <Paragraph textColor="grey">
              From small growers within a day's drive
            </Paragraph>
          </div>
        </Flex>
        <Table isFullwidth isStriped isNarrow>
          <Table.Thead>
            <Table.Tr>
              <Table.Th scope="col">Wine</Table.Th>
              <Table.Th scope="col" textAlign="right">
                Glass
              </Table.Th>
              <Table.Th scope="col" textAlign="right">
                Bottle
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {WINES.map(([kind, name, glass, bottle]) => (
              <Table.Tr key={name}>
                <Table.Td>
                  <Tag
                    isRounded
                    mr="2"
                    backgroundColor={kind === 'Red' ? 'primary' : undefined}
                    backgroundColorShade={kind === 'Red' ? 'soft' : undefined}
                  >
                    <Span
                      textColor={kind === 'Red' ? 'primary' : undefined}
                      colorShade={kind === 'Red' ? 'on-scheme' : undefined}
                    >
                      {kind}
                    </Span>
                  </Tag>
                  {name}
                </Table.Td>
                <Table.Td textAlign="right">{glass}</Table.Td>
                <Table.Td textAlign="right">
                  <Strong>{bottle}</Strong>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Card.Content>
    </Card>
  );
}

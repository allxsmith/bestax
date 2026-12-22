import { useState } from 'react';
import {
  Block,
  Button,
  DescriptionList,
  Flex,
  Modal,
  Paragraph,
  SegmentedControl,
  Table,
  Tabs,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { AskUs } from '../blocks/faq';
import type { Piece } from '../data/products';
import type { SizeChart } from '../data/sizes';

// To a tenth, since a shoe's sizes are less than half an inch apart.
const inches = (cm: number) => (Math.round((cm / 2.54) * 10) / 10).toString();
const centimeters = (cm: number) => (Math.round(cm * 10) / 10).toString();

/** A piece's size chart, in inches or centimeters, and how to measure for it. */
export function SizeGuide({
  piece,
  chart,
  size,
  onClose,
}: {
  piece: Piece;
  chart: SizeChart;
  /** The size picked, whose row is marked. */
  size?: string;
  onClose: () => void;
}) {
  const [unit, setUnit] = useState('in');
  const write = unit === 'cm' ? centimeters : inches;
  return (
    <Modal
      type="card"
      active
      onClose={onClose}
      modalCardTitle={`Size guide: ${piece.name}`}
      modalCardFoot={
        <Button color="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <Tabs>
        <Tabs.List aria-label="Size guide">
          <Tabs.Tab index={0}>{chart.tab}</Tabs.Tab>
          <Tabs.Tab index={1}>How to measure</Tabs.Tab>
        </Tabs.List>
        <Tabs.Content>
          <Tabs.Content.Item index={0}>
            <Flex justifyContent="flex-end" mb="3">
              <SegmentedControl
                aria-label="Unit"
                size="small"
                color="primary"
                value={unit}
                onChange={setUnit}
              >
                <SegmentedControl.Segment value="in">
                  in
                </SegmentedControl.Segment>
                <SegmentedControl.Segment value="cm">
                  cm
                </SegmentedControl.Segment>
              </SegmentedControl>
            </Flex>
            <Table isFullwidth isResponsive>
              <Thead>
                <Tr>
                  <Th scope="col">Size</Th>
                  {chart.columns.map(column => (
                    <Th key={column} scope="col">
                      {column}
                    </Th>
                  ))}
                </Tr>
              </Thead>
              <Tbody>
                {chart.rows.map(row => (
                  <Tr key={row.size} isSelected={row.size === size}>
                    <Th scope="row">{row.size}</Th>
                    {row.cm.map((value, at) => (
                      <Td key={chart.columns[at]}>{write(value)}</Td>
                    ))}
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </Tabs.Content.Item>
          <Tabs.Content.Item index={1}>
            <DescriptionList>
              {chart.measure.map(({ title, text }) => (
                <DescriptionList.Item key={title} label={title} value={text} />
              ))}
            </DescriptionList>
          </Tabs.Content.Item>
        </Tabs.Content>
      </Tabs>
      <Block mt="4" mb="0">
        <AskUs icon="lightbulb" title="Which one?">
          <Paragraph>{chart.tip}</Paragraph>
        </AskUs>
      </Block>
    </Modal>
  );
}

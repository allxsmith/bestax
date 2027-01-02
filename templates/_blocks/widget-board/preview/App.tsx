import {
  Block,
  Column,
  Columns,
  Container,
  Flex,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  ArrangeBar,
  ArrangeButton,
  useWidgetBoard,
  WidgetBoard,
  WidgetPicker,
  WidgetPickerButton,
} from './blocks/widget-board';
import { start, widgets } from './widgets';

export default function App() {
  const board = useWidgetBoard({ widgets, start, saveAs: 'plot-board' });
  return (
    <>
      {board.isArranging && (
        <ArrangeBar board={board} name="the plot’s board" />
      )}
      <Section>
        <Container>
          <Flex
            justifyContent="space-between"
            alignItems="center"
            gap="4"
            mb="5"
          >
            <Title as="h1" textSize="3" mb="0">
              Plot 14
            </Title>
            {!board.isArranging && <ArrangeButton board={board} />}
          </Flex>
          <Columns isDesktop>
            <Column>
              <WidgetBoard
                board={board}
                label="The plot’s board"
                headingLevel={2}
              />
              {board.isArranging && (
                <Block mt="4" displayDesktop="none">
                  <WidgetPickerButton board={board} />
                </Block>
              )}
            </Column>
            {board.isArranging && (
              <Column size="one-third" displayTouch="none">
                <WidgetPicker board={board} />
              </Column>
            )}
          </Columns>
        </Container>
      </Section>
    </>
  );
}

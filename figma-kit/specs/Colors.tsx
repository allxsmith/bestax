import { Button, Buttons, Tag } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import {
  Box,
  c,
  col,
  line,
  List,
  P,
  Page,
  panel,
  row,
  Section,
  Strong,
} from '../specs/pages/page';
// The swatches below this frame are drawn by runtime/pages/colors.js, from the variables in the file.
const Kind = ({
  name,
  use,
  text,
}: {
  name: string;
  use: string;
  text: string;
}) => (
  <Box name="row" style={row(24, { padding: '12px 0', ...line })}>
    <Strong style={{ width: 200, flexShrink: 0 }}>{name}</Strong>
    <P name="use" style={{ width: 280, flexShrink: 0 }}>
      {use}
    </P>
    <P style={{ flex: 1 }}>{text}</P>
  </Box>
);
export default kit({
  name: 'Colors',
  group: 'Foundations',
  page: 'Colors',
  sets: [],
  screens: [
    {
      name: 'Colors',
      width: 1440,
      dark: false,
      render: () => (
        <Page
          group="Foundations"
          title="Colors"
          summary="Every color is a variable, copied from the library exactly as it ships. The swatches below are bound to those variables, so they always show the current value. Component and template colors have no swatches here."
        >
          <Section title="The collections">
            <Box name="collections" style={col(0)}>
              <Kind
                name="Semantic"
                use="Use these in your designs"
                text="Named for what they do: text, border, surface, and the colors a component takes. They change with light and dark."
              />
              <Kind
                name="Component colors"
                use="Leave these to the components"
                text="Colors that only one part of one component has, such as the hover color of a button. They are in Semantic too, in the group named component."
              />
              <Kind
                name="Primitives"
                use="For reference"
                text="The full range of shades that Semantic points to. They have one value, do not change with the mode and stay out of the color picker."
              />
              <Kind
                name="Template colors"
                use="Leave these to the templates"
                text="Colors that one template page brings with it, in a collection of their own. They change with light and dark."
              />
              <Kind
                name="Brand"
                use="Only for the bestax logo"
                text="The four blues of the logo. They are not primary, and components don't use them."
              />
            </Box>
          </Section>
          <Section title="Choosing a color">
            <Box name="columns" style={row(48, { alignItems: 'flex-start' })}>
              <Box name="rules" style={{ flex: 1, minWidth: 0 }}>
                <List
                  items={[
                    'Start with text, border, surface and scheme. Most of a screen needs nothing else.',
                    'Use primary for the main action, link for things that go somewhere, and success, warning, danger and info for what those words say.',
                    'On a fill, use the color with invert in its name for the text. On primary/base that is primary/invert.',
                    'For colored text on the page, use on-scheme, such as danger/on-scheme. It changes with the mode so it stays readable.',
                  ]}
                />
              </Box>
              <Box
                name="example"
                style={{ ...panel, ...col(24), flex: 1, minWidth: 0 }}
              >
                <Buttons m="0">
                  <Button color="primary">Save changes</Button>
                  <Button color="link">Read more</Button>
                  <Button color="danger">Delete</Button>
                </Buttons>
                <Box name="tags" style={row(8)}>
                  <Tag color="success">Paid</Tag>
                  <Tag color="warning">Due</Tag>
                  <Tag color="danger">Late</Tag>
                  <Tag color="info">Draft</Tag>
                </Box>
                <P style={{ color: c('danger-on-scheme') }}>
                  This payment is late.
                </P>
              </Box>
            </Box>
          </Section>
        </Page>
      ),
    },
  ],
});

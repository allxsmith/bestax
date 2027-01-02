import { Button, Buttons, Icon, Input } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import {
  Box,
  c,
  col,
  Link,
  List,
  P,
  Page,
  panel,
  row,
  Strong,
} from '../specs/pages/page';
// Sits above the icon components on the Icons page. runtime/pages/icons.js lays the page out.
export default kit({
  name: 'Icons',
  group: 'Foundations',
  page: 'Icons',
  sets: [],
  screens: [
    {
      name: 'Icons',
      width: 1652,
      dark: false,
      render: () => (
        <Page
          pad={80}
          group="Foundations"
          title="Icons"
          summary="The icons from Font Awesome Free that fit every component with an icon. Each is a component named Icon, then its style, then its Font Awesome name: Icon/solid/house."
        >
          <Box name="columns" style={row(64, { alignItems: 'flex-start' })}>
            <Box name="how to swap" style={col(16, { flex: 1, minWidth: 0 })}>
              <P
                name="heading"
                style={{
                  fontSize: 24,
                  fontWeight: 600,
                  lineHeight: 1.125,
                  color: c('text-strong'),
                }}
              >
                Swap an icon
              </P>
              <List
                items={[
                  'Select a component that has an icon, such as Button or Input.',
                  'If the icon is hidden, turn on hasIconLeft or hasIconRight in the right sidebar.',
                  'Open iconLeft or iconRight and search for another name, such as download. On the Icon component the property is called name.',
                  'The new icon keeps the size and color of the one it replaces.',
                ]}
              />
            </Box>
            <Box
              name="example"
              style={{ ...panel, ...col(24), flex: 1, minWidth: 0 }}
            >
              <Buttons m="0">
                <Button color="primary">
                  <Icon name="download" />
                  <span>Download</span>
                </Button>
                <Button color="primary">
                  <Icon name="print" />
                  <span>Print</span>
                </Button>
                <Button>
                  <span>Next</span>
                  <Icon name="arrow-right" />
                </Button>
              </Buttons>
              <Box name="field">
                <Input
                  aria-label="Search"
                  iconLeftName="magnifying-glass"
                  placeholder="Search projects"
                />
              </Box>
              <Box name="icons" style={row(16)}>
                {['house', 'bell', 'calendar', 'heart', 'gear', 'trash'].map(
                  n => (
                    <Icon key={n} name={n} />
                  )
                )}
              </Box>
            </Box>
          </Box>
          <Box name="credit" style={col(8)}>
            <Strong name="heading">Credit</Strong>
            <P>
              Icons by Font Awesome, CC BY 4.0. Keep this credit if you share or
              republish the icons.
            </P>
            <Link to="https://fontawesome.com/license/free" />
          </Box>
        </Page>
      ),
    },
  ],
});

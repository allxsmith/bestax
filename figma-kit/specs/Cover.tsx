import {
  Button,
  Buttons,
  Card,
  CardHeaderIcon,
  Checkbox,
  Icon,
  Input,
  Select,
  Table,
  Tabs,
  Tag,
} from '@allxsmith/bestax-bulma';
import { LineChart } from '@allxsmith/bestax-charts';
import { kit } from 'kit';
import lib from '../../bulma-ui/package.json';
import icons from '../registry/icons.json';
import pages from '../registry/pages.json';
import logo from '../../docs/static/img/logo.svg';
import { Box, c, col, Link, P, row, source, svg } from '../specs/pages/page';
const T = Table as any;
const between = (a: string, b: string) =>
  pages
    .slice(pages.indexOf(a), pages.indexOf(b))
    .filter(p => !p.startsWith('---')).length;
const parts = between('--- ELEMENTS ---', '--- PATTERNS ---'),
  templates = between('--- TEMPLATES ---', '--- DEPRECATED ---');
// the data of the kit's own chart, so that the chart here is an instance of it
const visitors = [
  ['Jan', 1860, 1120],
  ['Feb', 2350, 1400],
  ['Mar', 2210, 1630],
  ['Apr', 2740, 1900],
  ['May', 2600, 2180],
  ['Jun', 3120, 2450],
].map(([month, desktop, mobile]) => ({ month, desktop, mobile }));
const Fact = ({ n, label }: { n: string; label: string }) => (
  <Box name={label} style={col(4)}>
    <P
      name="number"
      style={{
        fontSize: 40,
        fontWeight: 600,
        lineHeight: 1.125,
        color: c('text-strong'),
      }}
    >
      {n}
    </P>
    <P name="label" style={{ fontSize: 20, lineHeight: 1.5 }}>
      {label}
    </P>
  </Box>
);
const panel = {
  padding: 24,
  borderRadius: 12,
  background: c('scheme-main'),
  boxShadow: c('shadow'),
};
export default kit({
  name: 'Cover',
  group: 'Kit',
  page: 'Cover',
  sets: [],
  screens: [
    {
      name: 'Cover',
      width: 1600,
      height: 960,
      dark: false,
      settle: 1500,
      render: () => (
        <Box
          name="cover"
          style={row(0, {
            width: 1600,
            height: 960,
            overflow: 'hidden',
            background: c('scheme-main'),
            color: c('text'),
          })}
        >
          <Box
            name="title side"
            style={col(0, {
              width: 760,
              height: 960,
              padding: 96,
              justifyContent: 'space-between',
            })}
          >
            <Box
              name="logo"
              style={{
                ...svg(
                  source(logo).replace(
                    'width="400" height="400"',
                    'viewBox="35 10 330 380" width="132" height="152"'
                  ),
                  132,
                  152
                ),
              }}
            />
            <Box name="name" style={col(24)}>
              {/* the stem of the b starts 7 px inside its box at this size */}
              <Box
                name="title box"
                style={{ position: 'relative', height: 128 }}
              >
                <P
                  name="title"
                  style={{
                    position: 'absolute',
                    left: -7,
                    top: 0,
                    whiteSpace: 'nowrap',
                    fontSize: 128,
                    fontWeight: 700,
                    lineHeight: 1,
                    color: c('text-strong'),
                  }}
                >
                  bestax
                </P>
              </Box>
              <P name="edition" style={{ fontSize: 40, lineHeight: 1.25 }}>
                Design system for React
              </P>
            </Box>
            <Box name="facts" style={row(48)}>
              <Fact n={String(parts)} label="components" />
              <Fact n={String(templates)} label="templates" />
              <Fact n={String(Object.keys(icons).length)} label="icons" />
              <Fact n={lib.version} label="bestax-bulma" />
            </Box>
            <Box name="links" style={row(32)}>
              <Link
                to="https://bestax.io"
                style={{ fontSize: 24, lineHeight: 1.5 }}
              />
              <Link
                to="https://github.com/allxsmith/bestax"
                style={{ fontSize: 24, lineHeight: 1.5 }}
              />
            </Box>
          </Box>
          <Box
            name="component side"
            style={{
              position: 'relative',
              overflow: 'hidden',
              ...svg(
                '<svg xmlns="http://www.w3.org/2000/svg" width="840" height="960"><rect width="840" height="960" fill="#08519c"/></svg>',
                840,
                960
              ),
            }}
          >
            <Box
              name="column 1"
              style={col(32, {
                position: 'absolute',
                left: 48,
                top: -32,
                width: 360,
              })}
            >
              <Box name="panel" style={{ ...panel, paddingTop: 48 }}>
                <Buttons>
                  <Button color="primary">Save changes</Button>
                  <Button>Cancel</Button>
                </Buttons>
              </Box>
              <Card
                m="0"
                header="Visits"
                headerIcon={
                  <CardHeaderIcon>
                    <Icon name="angle-down" />
                  </CardHeaderIcon>
                }
                footer={['Report', 'Share']}
              >
                <p>
                  Most people came from the web this month. Mobile grew for the
                  fifth month in a row.
                </p>
              </Card>
              <Box name="panel" style={{ ...panel, ...col(16) }}>
                <Box name="field">
                  <Input
                    aria-label="Email"
                    iconLeftName="envelope"
                    defaultValue="maria@example.com"
                  />
                </Box>
                <Box name="role" style={row(0)}>
                  <Select aria-label="Role" defaultValue="Editor">
                    <option>Editor</option>
                  </Select>
                </Box>
                <Checkbox defaultChecked>Email me updates</Checkbox>
              </Box>
              <Box
                name="panel"
                style={{ ...panel, ...row(8, { flexWrap: 'wrap' }) }}
              >
                <Tag color="success" isSoft>
                  Active
                </Tag>
                <Tag color="warning" isSoft>
                  Pending
                </Tag>
                <Tag color="danger" isSoft>
                  Failed
                </Tag>
                <Tag color="info" isSoft>
                  Draft
                </Tag>
              </Box>
              <Box name="panel" style={panel}>
                <Buttons>
                  <Button color="link">
                    <Icon name="download" />
                    <span>Download</span>
                  </Button>
                  <Button isOutlined color="danger">
                    <Icon name="trash" />
                    <span>Delete</span>
                  </Button>
                </Buttons>
              </Box>
              <Card m="0" header="Apollo" footer={['Open', 'Share']}>
                <p>
                  Six people are working on this project. The next milestone is
                  on Friday.
                </p>
              </Card>
            </Box>
            <Box
              name="column 2"
              style={col(32, {
                position: 'absolute',
                left: 440,
                top: 72,
                width: 560,
              })}
            >
              <Box name="panel" style={panel}>
                <Box name="chart" style={{ width: 400 }}>
                  <LineChart
                    label="Visitors by month"
                    showLabel
                    data={visitors}
                    dataKey="month"
                    height={260}
                    hasLegend
                    series={
                      [
                        { name: 'desktop', label: 'Desktop' },
                        { name: 'mobile', label: 'Mobile' },
                      ] as any
                    }
                  />
                </Box>
              </Box>
              {/* the columns are as wide as in the kit's Table, whose header row is fixed; the spans keep the last row without its line, as in the browser */}
              <Box name="panel" style={panel}>
                <Tabs>
                  <Tabs.List>
                    <Tabs.Tab index={0} icon="users">
                      People
                    </Tabs.Tab>
                    <Tabs.Tab index={1}>Teams</Tabs.Tab>
                    <Tabs.Tab index={2}>Invites</Tabs.Tab>
                  </Tabs.List>
                </Tabs>
                <Table isFullwidth>
                  <T.Thead>
                    <T.Tr>
                      <T.Th style={{ width: 211 }}>Name</T.Th>
                      <T.Th style={{ width: 174 }}>Role</T.Th>
                      <T.Th isAligned="right">Logins</T.Th>
                    </T.Tr>
                  </T.Thead>
                  <T.Tbody>
                    {[
                      ['Ana Ruiz', 'Owner', '128'],
                      ['Ben Cole', 'Editor', '64'],
                      ['Chi Wen', 'Viewer', '7'],
                    ].map(r => (
                      <T.Tr key={r[0]}>
                        <T.Td>
                          <span>{r[0]}</span>
                        </T.Td>
                        <T.Td>
                          <Tag color="info" isLight>
                            {r[1]}
                          </Tag>
                        </T.Td>
                        <T.Td isAligned="right">
                          <span>{r[2]}</span>
                        </T.Td>
                      </T.Tr>
                    ))}
                  </T.Tbody>
                </Table>
              </Box>
              <Box name="panel" style={panel}>
                <Tabs toggle>
                  <Tabs.List>
                    <Tabs.Tab index={0}>Day</Tabs.Tab>
                    <Tabs.Tab index={1}>Week</Tabs.Tab>
                    <Tabs.Tab index={2}>Month</Tabs.Tab>
                  </Tabs.List>
                </Tabs>
              </Box>
              <Box name="panel" style={{ ...panel, ...col(16) }}>
                <Box name="field">
                  <Input
                    aria-label="Search"
                    iconLeftName="magnifying-glass"
                    placeholder="Search projects"
                  />
                </Box>
                <Checkbox defaultChecked>Show finished projects</Checkbox>
              </Box>
            </Box>
          </Box>
        </Box>
      ),
    },
  ],
});

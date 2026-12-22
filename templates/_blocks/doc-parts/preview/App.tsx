import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import {
  Block,
  Code,
  CodeBlock,
  Column,
  Columns,
  Container,
  Icon,
  Link,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  Callout,
  CodeTabs,
  DocHeading,
  DocTable,
  Feedback,
  FieldList,
  OnThisPage,
  PageNav,
} from './blocks/doc-parts';

// The block on its own: a page from the docs of an invented tide-reading
// library, with each part once.
function Page() {
  return (
    <Section>
      <Container>
        <Columns isDesktop gap="6">
          <Column sizeDesktop="8">
            <Title as="h1">Read a tide table</Title>
            <Paragraph>
              Ask a station for its highs and lows, and it answers in the
              harbor’s own time.
            </Paragraph>
            <DocHeading id="ask">Ask a station</DocHeading>
            <CodeTabs
              showLineNumbers
              samples={[
                {
                  label: 'Node',
                  language: 'ts',
                  code: 'const quay = await tides.station("sallow-quay");\nconst today = await quay.table({ days: 1 });',
                  highlightLines: [2],
                },
                {
                  label: 'Python',
                  language: 'python',
                  code: 'quay = tides.station("sallow-quay")\ntoday = quay.table(days=1)',
                },
              ]}
            />
            <Callout kind="tip">
              Keep the station. Asking it again costs nothing until midnight.
            </Callout>
            <Callout kind="warning">
              A table is a forecast. Never steer by <Code>today</Code> alone.
              <CodeBlock
                language="ts"
                code="const now = await quay.level({ at: new Date(), datum: 'chart', surge: true });"
                mt="3"
              />
            </Callout>
            <DocHeading id="options">Options</DocHeading>
            <FieldList
              fields={[
                {
                  name: 'days',
                  type: 'number',
                  required: true,
                  text: 'How many days to read, from today.',
                },
                {
                  name: 'datum',
                  type: "'chart' | 'mean' | 'highest' | 'lowest' | 'ordnance' | 'local'",
                  text: 'What a height is measured from. Chart datum unless you say.',
                },
              ]}
            />
            <DocHeading id="heights">What a height means</DocHeading>
            <DocTable
              label="Datums"
              columns={['Datum', 'Measured from', 'Use it for']}
              rows={[
                [
                  <Code key="chart">chart</Code>,
                  'The lowest tide of all',
                  'Boats',
                ],
                [<Code key="mean">mean</Code>, 'The middle of the sea', 'Maps'],
              ]}
            />
            <Feedback />
            <PageNav
              previous={{ to: '/install', label: 'Install' }}
              next={{ to: '/surge', label: 'Storm surge' }}
            />
          </Column>
          <Column visibilityTouch="hidden">
            <OnThisPage
              items={[
                { id: 'ask', label: 'Ask a station' },
                { id: 'options', label: 'Options' },
                { id: 'heights', label: 'What a height means' },
              ]}
            >
              <Block mb="0">
                <Link href="#ask">
                  <Icon name="pen" size="small" /> Edit this page
                </Link>
              </Block>
            </OnThisPage>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

const router = createMemoryRouter([{ path: '*', Component: Page }]);

export default function App() {
  return <RouterProvider router={router} />;
}

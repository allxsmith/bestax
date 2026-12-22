import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Button,
  Column,
  Columns,
  Divider,
  Emphasis,
  Flex,
  Icon,
  IconButton,
  IconText,
  Paragraph,
  Span,
  Stack,
  Strong,
  Table,
  Tag,
  Tags,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { BarChart, RadarChart } from '@allxsmith/bestax-charts';
import { Band, SectionHead, SoftTag } from '../../blocks/marketing-kit';
import { CallToAction } from '../../blocks/call-to-action';
import { ChartNote, ChartPanel } from '../../blocks/chart-panel';
import { ThinkingMark } from '../../composites/ThinkingMark.tsx';
import { CheckList } from '../../composites/site/CheckList.tsx';
import { ModelCards } from '../../composites/site/ModelCards.tsx';
import { PageHead } from '../../composites/site/PageHead.tsx';
import { useKeepFocus } from '../../composites/useKeepFocus.ts';
import { MODELS } from '../../chat/seed.ts';
import {
  MEMORIES,
  ROWS,
  SIGN_UP,
  THINK_TIMES,
  type FeatureRow,
} from '../../site/content.ts';

const SERIES = [
  { name: 'ripple', label: 'Ripple', color: 'info' },
  { name: 'current', label: 'Current', color: 'primary' },
  { name: 'headwater', label: 'Headwater', color: 'warning' },
] as const;

/** Each model's scores out of five, one row a measure, for the radar. */
const SHAPE = [
  { measure: 'Speed', key: 'speed' as const },
  { measure: 'Depth', key: 'depth' as const },
].map(({ measure, key }) => ({
  measure,
  ...Object.fromEntries(MODELS.map(model => [model.id, model[key]])),
}));

/** Messages each model allows every 5 hours on Plus, the third spoke. */
const RADAR = [
  ...SHAPE,
  {
    measure: 'Room on Plus',
    ...Object.fromEntries(
      MODELS.map(model => [model.id, Math.round((model.cap / 300) * 50) / 10])
    ),
  },
];

/** A reply to two files: the thinking folded, a line, then a table. */
function FilesArt() {
  return (
    <>
      <Tags mb="3">
        <Tag>
          <Icon name="file-csv" size="small" textColor="success" />
          <span>spending-2026.csv</span>
        </Tag>
        <Tag>
          <Icon
            name="file-image"
            size="small"
            textColor="primary"
            colorShade="on-scheme"
          />
          <span>receipt.jpg</span>
        </Tag>
      </Tags>
      <Box mb="0">
        <Flex alignItems="center" gap="2" mb="2">
          <ThinkingMark size={16} />
          <Span textSize="7" textColor="grey">
            Thought for 14 seconds
          </Span>
        </Flex>
        <Paragraph mb="3">
          November cost $929, down $49 on October, mostly from eating out.
        </Paragraph>
        <Table isFullwidth isNarrow mb="0">
          <Thead>
            <Tr>
              <Th>Category</Th>
              <Th isAligned="right">Oct</Th>
              <Th isAligned="right">Nov</Th>
            </Tr>
          </Thead>
          <Tbody>
            <Tr>
              <Td>Groceries</Td>
              <Td isAligned="right">$412</Td>
              <Td isAligned="right">$468</Td>
            </Tr>
            <Tr>
              <Td>Eating out</Td>
              <Td isAligned="right">$186</Td>
              <Td isAligned="right">$121</Td>
            </Tr>
          </Tbody>
        </Table>
      </Box>
    </>
  );
}

/** The memory list, which forgets a note when its bin is pressed. */
function MemoryArt() {
  const [notes, setNotes] = useState(MEMORIES);
  const keepFocus = useKeepFocus();
  const forget = (note: string) => {
    const at = notes.indexOf(note);
    // The next one down, else the one above, else the button that undoes it.
    const near = notes[at + 1] ?? notes[at - 1];
    keepFocus(
      ...(near ? [`[data-forget="${CSS.escape(near)}"]`] : []),
      '#put-back'
    );
    setNotes(notes.filter(kept => kept !== note));
  };
  return (
    <Box mb="0" p="2">
      <Stack as="ul" gap="0">
        {notes.map(note => (
          <li key={note}>
            <Flex alignItems="center" gap="3" p="2">
              <Icon
                name="bookmark"
                textColor="primary"
                colorShade="on-scheme"
              />
              <Span style={{ flex: 1 }}>{note}</Span>
              <IconButton
                icon="trash-can"
                aria-label={`Forget: ${note}`}
                size="small"
                color="ghost"
                data-forget={note}
                onClick={() => forget(note)}
              />
            </Flex>
          </li>
        ))}
      </Stack>
      {notes.length < MEMORIES.length && (
        <>
          <Divider my="2" />
          <Flex alignItems="center" justifyContent="space-between" p="2">
            <Emphasis textColor="grey">
              {notes.length === 0 ? 'Nothing remembered.' : 'Forgotten.'}
            </Emphasis>
            <Button
              id="put-back"
              size="small"
              onClick={() => {
                setNotes(MEMORIES);
                keepFocus('[data-forget]');
              }}
            >
              Put them back
            </Button>
          </Flex>
        </>
      )}
    </Box>
  );
}

function ProjectArt() {
  return (
    <Box mb="0">
      <IconText
        mb="3"
        iconProps={{ name: 'folder-open', textColor: 'success' }}
        display="inline-flex"
        flexWrap="nowrap"
      >
        <Strong>Garden plans</Strong>
      </IconText>
      <Box hasShadow={false} bgColor="scheme-main-bis" p="3" mb="3">
        Answer for a small north-facing garden in a cool, wet climate. Suggest
        plants that are safe for cats.
      </Box>
      <Paragraph textSize="7" textColor="grey">
        4 chats · 2 files
      </Paragraph>
    </Box>
  );
}

/** The message box while it listens: the words so far, and the bars. */
function VoiceArt() {
  return (
    <Box mb="0">
      <Paragraph mb="4">
        Remind me what we agreed with the landlord about the{' '}
        <Emphasis textColor="grey">boiler</Emphasis>
      </Paragraph>
      <Flex alignItems="center" justifyContent="space-between">
        <SoftTag icon="microphone" isRounded>
          Listening
        </SoftTag>
        <Flex gap="2">
          <Tag isRounded>Stop</Tag>
          <Tag isRounded color="primary">
            <Icon name="arrow-up" size="small" />
            <span>Send</span>
          </Tag>
        </Flex>
      </Flex>
    </Box>
  );
}

const ART: Record<FeatureRow['id'], ReactNode> = {
  files: <FilesArt />,
  memory: <MemoryArt />,
  projects: <ProjectArt />,
  voice: <VoiceArt />,
};

export function Features() {
  return (
    <>
      <PageHead
        icon="wand-magic-sparkles"
        eyebrow="What it does"
        title="Write, research, calculate and build"
        text="Skimstone reads what you give it, thinks it through where you can see, and hands back something you can use."
      />

      <Band>
        <Stack gap="6">
          {ROWS.map((row, k) => (
            <Columns
              key={row.id}
              isVCentered
              gap="6"
              style={k % 2 ? { flexDirection: 'row-reverse' } : undefined}
            >
              <Column>
                <SoftTag icon={row.icon} isRounded>
                  {row.eyebrow}
                </SoftTag>
                <Title as="h2" textSize="3" mt="3">
                  {row.title}
                </Title>
                <Paragraph textSize="5" mb="5">
                  {row.text}
                </Paragraph>
                <CheckList points={row.points} />
              </Column>
              <Column>
                <Box hasShadow={false} bgColor="scheme-main-bis" p="5" mb="0">
                  {ART[row.id]}
                </Box>
              </Column>
            </Columns>
          ))}
        </Stack>
      </Band>

      <Band id="models" tone="muted" aria-labelledby="models-title">
        <SectionHead
          id="models-title"
          icon="layer-group"
          eyebrow="Models"
          title="Three models, three paces"
          text="Ripple answers first, Headwater thinks longest, and Current sits between them. Switch in any chat."
        />
        <ModelCards />
        <Columns mt="5">
          <Column>
            <ChartPanel
              icon="chart-simple"
              title="How the models compare"
              note="Out of 5"
              level="h3"
            >
              <RadarChart
                label="Speed, depth and room on Plus for each model, out of 5"
                data={RADAR}
                dataKey="measure"
                series={[...SERIES]}
                angleAxisLabel="Measure"
                hasLegend
                height={320}
              />
              <ChartNote>
                Room is how many messages Plus allows every 5 hours, where 5 is
                Ripple’s 300.
              </ChartNote>
            </ChartPanel>
          </Column>
          <Column>
            <ChartPanel
              icon="stopwatch"
              title="How long each one thinks"
              note="Seconds, median"
              level="h3"
            >
              <BarChart
                label="Median seconds of thinking, by model and kind of question"
                data={THINK_TIMES}
                dataKey="task"
                series={[...SERIES]}
                unit=" s"
                yAxisLabel="Seconds"
                hasLegend
                height={320}
              />
              <ChartNote>
                Invented figures for a template, like everything else here.
              </ChartNote>
            </ChartPanel>
          </Column>
        </Columns>
      </Band>

      <CallToAction
        icon="comments"
        titleId="try-title"
        title="Try it on something real"
        text="Bring a file you have been putting off. Free needs no card."
        actions={
          <Button as={Link} to={SIGN_UP} color="white" size="medium">
            <Icon name="arrow-right" />
            <span>Try Skimstone free</span>
          </Button>
        }
      />
    </>
  );
}

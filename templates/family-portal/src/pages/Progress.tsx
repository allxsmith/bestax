import { useState } from 'react';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  DescriptionList,
  Flex,
  Icon,
  Paragraph,
  Span,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { LineChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { saveFile } from '../blocks/file-save';
import { SectionBox } from '../blocks/section-box';
import {
  KIDS,
  MARKS,
  REPORTS,
  type Kid,
  type Mark,
  type Report,
} from '../data/seed';
import { PageHeader } from '../composites/PageHeader';
import { ChildSwitch, MarkTag, SubjectTile } from '../composites/Parts';
import { useNarrow } from '../composites/useNarrow';
import { useKid } from '../composites/usePortal';
import { WriteMessage } from '../composites/WriteMessage';

/** The term's report as a text file, a line for each standard. */
const reportText = (kid: Kid) =>
  [
    `${KIDS[kid].full}, ${KIDS[kid].grade}, term 1`,
    ...REPORTS[kid].subjects.flatMap(s => [
      '',
      `${s.subject}: ${s.overall}`,
      ...s.standards.map(([text, before]) => `  ${text}: ${before}`),
      `  ${s.comment}`,
    ]),
    '',
  ].join('\n');

function SubjectReport({
  report: r,
  teacher,
}: {
  report: Report;
  teacher: string;
}) {
  const narrow = useNarrow();
  return (
    <Box role="region" aria-label={r.subject} p="0" mb="5">
      <Flex alignItems="center" flexWrap="wrap" gap="2" px="5" py="4">
        <SubjectTile subject={r.subject} />
        <Block mb="0" flexGrow="1">
          <Title as="h2" textSize="6" mb="1">
            {r.subject}
          </Title>
          <Paragraph textSize="7">{teacher}</Paragraph>
        </Block>
        <Block mb="0" textAlign="right">
          <Paragraph textSize="7" mb="1">
            Term 1
          </Paragraph>
          <MarkTag mark={r.overall} />
        </Block>
      </Flex>
      <Table
        isFullwidth
        mb="0"
        aria-label={`${r.subject}, standard by standard`}
      >
        <Thead>
          <Tr>
            <Th scope="col">Standard</Th>
            {!narrow && <Th scope="col">Term 1</Th>}
            <Th scope="col">Term 2</Th>
          </Tr>
        </Thead>
        <Tbody>
          {r.standards.map(([text, before, now]) => (
            <Tr key={text}>
              <Th scope="row" textWeight="normal">
                {text}
                {narrow && <Paragraph textSize="7">Term 1: {before}</Paragraph>}
              </Th>
              {!narrow && (
                <Td>
                  <MarkTag mark={before} />
                </Td>
              )}
              <Td>
                <MarkTag mark={now} />
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
      <Paragraph px="5" py="4">
        “{r.comment}”
      </Paragraph>
    </Box>
  );
}

export function Progress() {
  const [kid, setKid] = useKid();
  const [writing, setWriting] = useState(false);
  const child = KIDS[kid];
  const report = REPORTS[kid];
  const words = report.fluency;
  const gained = words.at(-1)!.words - words[0].words;
  return (
    <>
      <PageHeader
        title="Progress"
        description={`How ${child.name} is doing against each ${child.grade.toLowerCase()} standard, term by term.`}
        actions={
          <>
            <ChildSwitch kid={kid} onChange={setKid} />
            <Button
              onClick={() =>
                saveFile(
                  `${kid}-term-1-report.txt`,
                  reportText(kid),
                  'text/plain'
                )
              }
            >
              <Icon name="download" />
              <Span>Term 1 report</Span>
            </Button>
          </>
        }
      />
      <Flex alignItems="center" flexWrap="wrap" gap="1" mb="5">
        <Span mr="2">Marks run from Beginning up to Exceeds:</Span>
        {(Object.keys(MARKS) as Mark[]).reverse().map(mark => (
          <MarkTag key={mark} mark={mark} />
        ))}
      </Flex>
      <Columns isDesktop>
        <Column sizeDesktop="two-thirds">
          {report.subjects.map(r => (
            <SubjectReport key={r.subject} report={r} teacher={child.teacher} />
          ))}
        </Column>
        <Column>
          <ChartPanel
            icon="book-open-reader"
            title="Reading aloud"
            note="Words in a minute, checked each month"
            mb="5"
          >
            <LineChart
              label={`Words ${child.name} reads aloud in a minute`}
              data={words}
              dataKey="month"
              series={[
                { name: 'words', label: 'Words a minute', color: 'link' },
              ]}
              referenceLines={[
                { y: report.goal, label: 'Spring goal', color: 'success' },
              ]}
              yAxisProps={{ domain: [words[0].words - 10, report.goal + 10] }}
              height={200}
            />
            <Paragraph mt="3">
              Up {gained} words a minute since September.
            </Paragraph>
          </ChartPanel>
          <SectionBox
            icon="calendar-check"
            title="Attendance"
            note="This school year"
            mb="5"
          >
            <DescriptionList>
              <DescriptionList.Item
                label="Days in school"
                value={`${report.days.in} of ${report.days.of}`}
              />
              <DescriptionList.Item
                label="Excused"
                value={report.days.excused}
              />
              <DescriptionList.Item label="Late" value={report.days.late} />
            </DescriptionList>
          </SectionBox>
          <SectionBox icon="seedling" title="Learning habits" mb="5">
            <DescriptionList>
              {report.habits.map(([text, mark]) => (
                <DescriptionList.Item
                  key={text}
                  label={text}
                  value={<MarkTag mark={mark} />}
                />
              ))}
            </DescriptionList>
          </SectionBox>
          <SectionBox
            icon="handshake"
            title={`Talk with ${child.teacher}`}
            note="Conferences are February 9 to 11"
          >
            <Button onClick={() => setWriting(true)}>
              <Icon name="paper-plane" />
              <Span>Ask for a time</Span>
            </Button>
          </SectionBox>
        </Column>
      </Columns>
      <WriteMessage
        open={writing}
        onClose={() => setWriting(false)}
        to={child.teacher}
      />
    </>
  );
}

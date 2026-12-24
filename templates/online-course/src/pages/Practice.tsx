import { Link as RouterLink } from 'react-router';
import {
  Box,
  Button,
  Card,
  EmptyState,
  Flex,
  Grid,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { ChartPanel } from '../blocks/chart-panel';
import { IconTile, SoftTag } from '../blocks/marketing-kit';
import { Page } from '../composites/Page';
import { SightsChart } from '../composites/SightsChart';
import { useStudent } from '../course';
import { practiceSets } from '../practice';
import { solvedIn } from '../progress';

/** Every practice set, and how the student's sights are coming along. */
export function Practice() {
  const student = useStudent();
  const { off } = student;
  return (
    <Page
      title="Practice"
      text="Real numbers to work, and a mark for every step."
    >
      <Grid
        isFixed
        fixedCols={1}
        fixedColsTablet={2}
        fixedColsDesktop={3}
        gap="4"
      >
        {practiceSets().map(set => {
          const solved = solvedIn(student, set).length;
          const all = solved === set.sights.length;
          return (
            <Card key={set.slug} fullHeight className="noon-set">
              <Flex gap="3" alignItems="flex-start" mb="4">
                <IconTile name={set.icon} />
                <div className="noon-words">
                  <Paragraph textSize="7">{set.part}</Paragraph>
                  <Title as="h2" textSize="5" mb="1">
                    {set.title}
                  </Title>
                  <Paragraph textSize="7">
                    {solved && !all ? `${solved} of ${set.count}` : set.count}
                  </Paragraph>
                </div>
              </Flex>
              <Paragraph mb="4">{set.line}</Paragraph>
              <Flex mt="auto" alignItems="center" gap="3">
                <Button
                  as={RouterLink}
                  to={`/practice/${set.slug}`}
                  color="primary"
                  isOutlined={all}
                  aria-label={`${all ? 'Do it again' : solved ? 'Continue' : 'Start'}: ${set.title}`}
                >
                  {all ? 'Do it again' : solved ? 'Continue' : 'Start'}
                </Button>
                {all && (
                  <SoftTag color="success" icon="check">
                    Done
                  </SoftTag>
                )}
              </Flex>
            </Card>
          );
        })}
      </Grid>
      {off.length ? (
        <ChartPanel
          mt="5"
          title={
            off.length > 1 && off[off.length - 1] < off[0]
              ? 'Your sights are getting closer'
              : 'How close your sights are'
          }
          figure={`${off[off.length - 1]} miles`}
          figureLabel="off, on your last one"
        >
          <SightsChart off={off} />
        </ChartPanel>
      ) : (
        <Box mt="5">
          <EmptyState
            icon="chart-line"
            title="No sights yet"
            description="Work your first one and we’ll draw how far off each was, so you can watch it come down."
          >
            <Button as={RouterLink} to="/practice/this-week" color="primary">
              Start this week’s sight
            </Button>
          </EmptyState>
        </Box>
      )}
    </Page>
  );
}

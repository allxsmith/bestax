import {
  Box,
  Cell,
  Column,
  Columns,
  Container,
  Flex,
  Grid,
  Icon,
  IconText,
  Link,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart, PieChart } from '@allxsmith/bestax-charts';
import { ChartNote, ChartPanel } from '../blocks/chart-panel';
import { IconTile } from '../blocks/marketing-kit';
import { TeamGrid } from '../blocks/team-grid';
import { ProjectCta } from '../composites/ProjectCta';
import { StudioScene } from '../composites/StudioScene';
import {
  Eyebrow,
  HeadRow,
  Lead,
  PageTitle,
  SectionTitle,
} from '../composites/Type';
import {
  HOURS_BY_KIND,
  LAUNCHES_BY_YEAR,
  ROLES,
  STUDIO,
  STUDIO_FIGURES,
  TEAM,
  VALUES,
} from '../content';

/** The studio in two charts of invented figures: its launches by year, and where its hours go. */
function StudioInNumbers() {
  return (
    <Section>
      <Container py="5">
        <HeadRow eyebrow="The studio in numbers" title="Steady, on purpose" />
        <Columns isDesktop>
          <Column size="7">
            <ChartPanel
              title="Launches a year"
              icon="rocket"
              level="h3"
              figure="142"
              figureLabel="launches since 2016"
              fullHeight
            >
              <BarChart
                label="Launches the studio shipped each year"
                description="The studio shipped 4 launches in 2016 and has grown a little most years since, to 19 in 2025 and 17 so far in 2026."
                data={LAUNCHES_BY_YEAR}
                dataKey="year"
                series={[
                  { name: 'launches', label: 'Launches', color: 'primary' },
                ]}
                height={260}
              />
              <ChartNote>Invented figures, for this template.</ChartNote>
            </ChartPanel>
          </Column>
          <Column>
            <ChartPanel
              title="Where our hours went in 2026"
              icon="clock"
              level="h3"
              fullHeight
            >
              <PieChart
                label="Share of the studio’s hours in 2026, by kind of work"
                description="Brand identity took 34 percent of the studio’s hours, product design 31, websites 22 and motion and content 13."
                data={HOURS_BY_KIND}
                isDonut
                hasLegend
                unit="%"
                height={260}
              />
              <ChartNote>Invented figures, for this template.</ChartNote>
            </ChartPanel>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

export function Studio() {
  return (
    <>
      <Section>
        <Container>
          <Columns isVCentered isDesktop gap="6">
            <Column size="7">
              <Eyebrow>The studio</Eyebrow>
              <PageTitle>Small on purpose. Curious by habit.</PageTitle>
            </Column>
            <Column>
              <Lead>
                Mira Okafor started Owlpine in a spare room in 2015 with one
                client and a borrowed plotter. Today we’re 24 people in an old
                print works on Foundry Lane, and we still answer our own phones.
              </Lead>
            </Column>
          </Columns>
        </Container>
      </Section>
      <Section pt="0">
        <Container>
          <StudioScene />
          <Grid
            role="list"
            isFixed
            fixedCols={2}
            fixedColsDesktop={4}
            gap={3}
            mt="5"
          >
            {STUDIO_FIGURES.map(([figure, label]) => (
              <Cell key={label} role="listitem">
                <Title as="p" textSize="2" mb="1">
                  {figure}
                </Title>
                <Paragraph>{label}</Paragraph>
              </Cell>
            ))}
          </Grid>
        </Container>
      </Section>
      <Section bgColor="scheme-main-bis">
        <Container py="5">
          <HeadRow
            eyebrow="What we believe"
            title="Three things we won’t trade"
          />
          <Grid isFixed fixedCols={1} fixedColsDesktop={3} gap={3}>
            {VALUES.map(value => (
              <Cell key={value.title}>
                <Box fullHeight mb="0">
                  <IconTile name={value.icon} />
                  <Title as="h3" textSize="4" mt="5" mb="2">
                    {value.title}
                  </Title>
                  <Paragraph>{value.text}</Paragraph>
                </Box>
              </Cell>
            ))}
          </Grid>
        </Container>
      </Section>
      <Section>
        <Container py="5">
          <HeadRow eyebrow="The team" title="The people you’ll work with" />
          <TeamGrid
            people={TEAM.map(person => ({
              name: person.name,
              role: person.role,
              avatar: { color: person.color, shade: 'soft' },
            }))}
          />
        </Container>
      </Section>
      <StudioInNumbers />
      <Section bgColor="scheme-main-bis">
        <Container py="5">
          <Columns isDesktop gap="6">
            <Column size="4">
              <Eyebrow>Careers</Eyebrow>
              <SectionTitle>Come work with us</SectionTitle>
              <Lead mt="4">
                Four-day weeks in August, a learning budget, and a studio dog
                called Pixel.
              </Lead>
            </Column>
            <Column>
              {ROLES.map(role => (
                <Box key={role.role} mb="3">
                  <Flex alignItems="center" gap="4">
                    <Flex flexDirection="column" gap="1" flexGrow="1">
                      <Title as="h3" textSize="5" mb="0">
                        {role.role}
                      </Title>
                      <Flex flexWrap="wrap" columnGap="4" textSize="7">
                        <IconText
                          iconProps={{ name: 'layer-group', textColor: 'grey' }}
                        >
                          {role.team}
                        </IconText>
                        <IconText
                          iconProps={{
                            name: 'location-dot',
                            textColor: 'grey',
                          }}
                        >
                          {role.place}
                        </IconText>
                      </Flex>
                    </Flex>
                    <Link
                      href={`mailto:${STUDIO.email}?subject=${encodeURIComponent(role.role)}`}
                      textWeight="semibold"
                      textColor="primary"
                      colorShade="on-scheme"
                      aria-label={`Apply by email: ${role.role}`}
                    >
                      Apply <Icon name="arrow-right" />
                    </Link>
                  </Flex>
                </Box>
              ))}
            </Column>
          </Columns>
        </Container>
      </Section>
      <ProjectCta />
    </>
  );
}
